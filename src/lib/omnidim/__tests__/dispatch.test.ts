import { describe, expect, it } from "vitest";
import { simulateMockDispatch } from "@/lib/mock/omnidim-mock";
import { buildDispatchPayload } from "@/lib/omnidim/payload";
import { validateDispatchPayloadServer } from "@/lib/omnidim/server-client";
import type { DispatchFormState } from "@/lib/omnidim/types";
import {
  hasValidationErrors,
  normalizePhoneNumberInput,
  validateDispatchForm,
  validateToNumber,
} from "@/lib/omnidim/validation";

function makeBaseForm(): DispatchFormState {
  return {
    agent_id: 158910,
    to_number: "+14155552671",
    from_number_id: null,
    call_context: [],
    metadata: [],
    languages: [],
    languageFormat: "array",
    emailAction: {
      override: false,
      enabled: true,
      recipients: [],
      recipientDraft: "",
      include: ["summary", "extracted_variables"],
      extracted_variables: [],
      trigger_call_statuses: ["completed", "voicemail_detected"],
    },
    webhookAction: {
      override: false,
      enabled: true,
      url: "",
      include: ["summary", "extracted_variables", "sentiment"],
      extracted_variables: [],
      trigger_call_statuses: ["completed", "voicemail_detected"],
    },
  };
}

describe("phone number normalization and validation", () => {
  it("normalizes spaces, hyphens, and parentheses while keeping leading +", () => {
    expect(normalizePhoneNumberInput(" +1 (415) 555-2671 ")).toBe(
      "+14155552671"
    );
    expect(normalizePhoneNumberInput("14155552671")).toBe("14155552671");
  });

  it("rejects numbers missing leading + or invalid E.164 lengths", () => {
    expect(validateToNumber("")).toBeDefined();
    expect(validateToNumber("14155552671")).toContain("start with '+'");
    expect(validateToNumber("+0155552671")).toBeDefined();
    expect(validateToNumber("+12345")).toBeDefined();
    expect(validateToNumber("+14155552671")).toBeUndefined();
    expect(validateToNumber("+919876543210")).toBeUndefined();
  });
});

describe("form validation and payload builder", () => {
  it("validates required agent_id and to_number", () => {
    const form = makeBaseForm();
    form.agent_id = null;
    form.to_number = "4155552671";
    const errors = validateDispatchForm(form);
    expect(hasValidationErrors(errors)).toBe(true);
    expect(errors.agent_id).toBeDefined();
    expect(errors.to_number).toBeDefined();
  });

  it("detects duplicate keys and missing keys in call_context and metadata", () => {
    const form = makeBaseForm();
    form.call_context = [
      { id: "1", key: "tier", value: "gold" },
      { id: "2", key: "tier", value: "platinum" },
    ];
    form.metadata = [{ id: "3", key: "", value: "orphan" }];

    const errors = validateDispatchForm(form);
    expect(errors.call_context?.["2"]).toContain("Duplicate");
    expect(errors.metadata?.["3"]).toContain("key is required");
  });

  it("validates email recipients and webhook URL when overrides are enabled", () => {
    const form = makeBaseForm();
    form.emailAction.override = true;
    form.emailAction.enabled = true;
    form.emailAction.recipients = ["not-an-email"];
    form.webhookAction.override = true;
    form.webhookAction.enabled = true;
    form.webhookAction.url = "ftp://invalid.example.com";

    const errors = validateDispatchForm(form);
    expect(errors.email_recipients).toContain("Invalid email");
    expect(errors.webhook_url).toContain("http:// or https://");
  });

  it("builds a clean payload omitting unset optional fields", () => {
    const form = makeBaseForm();
    const payload = buildDispatchPayload(form);
    expect(payload).toEqual({
      agent_id: 158910,
      to_number: "+14155552671",
    });
  });

  it("serializes languages as array or pipe-separated string and includes post-call overrides", () => {
    const form = makeBaseForm();
    form.from_number_id = 4012;
    form.call_context = [{ id: "c1", key: "name", value: "Maya" }];
    form.metadata = [{ id: "m1", key: "source", value: "dashboard" }];
    form.languages = ["English", "Spanish"];
    form.languageFormat = "pipe";
    form.emailAction.override = true;
    form.emailAction.enabled = true;
    form.emailAction.recipients = ["ops@example.com"];
    form.emailAction.include = ["summary", "fullConversation", "sentiment"];
    form.emailAction.extracted_variables = [
      { id: "e1", key: "intent", prompt: "Primary caller intent" },
    ];
    form.emailAction.trigger_call_statuses = ["completed", "failed"];

    const payload = buildDispatchPayload(form);
    expect(payload).toEqual({
      agent_id: 158910,
      to_number: "+14155552671",
      from_number_id: 4012,
      call_context: { name: "Maya" },
      metadata: { source: "dashboard" },
      __languages: "English|Spanish",
      __post_call_actions: {
        email: {
          enabled: true,
          recipients: ["ops@example.com"],
          include: ["summary", "fullConversation", "sentiment"],
          extracted_variables: [
            { key: "intent", prompt: "Primary caller intent" },
          ],
          trigger_call_statuses: ["completed", "failed"],
        },
      },
    });
  });
});

describe("server payload validation & mock dispatch simulator", () => {
  it("validates payload on the server without throwing for valid inputs", () => {
    const valid = validateDispatchPayloadServer({
      agent_id: 158910,
      to_number: "+14155552671",
      __languages: ["English"],
    });
    expect(valid.agent_id).toBe(158910);
    expect(valid.to_number).toBe("+14155552671");
  });

  it("rejects invalid server payloads", () => {
    expect(() =>
      validateDispatchPayloadServer({ agent_id: 0, to_number: "+14155552671" })
    ).toThrow();
    expect(() =>
      validateDispatchPayloadServer({ agent_id: 158910, to_number: "1415555" })
    ).toThrow();
  });

  it("simulates mock dispatch responses cleanly", async () => {
    const res = await simulateMockDispatch(
      {
        agent_id: 158910,
        to_number: "+14155552671",
        call_context: { a: "1", b: "2" },
        __languages: ["English", "UnknownLang"],
        __post_call_actions: {
          email: {
            enabled: true,
            recipients: ["ops@example.com"],
          },
        },
      },
      "success"
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.status).toBe("dispatched");
      expect(res.data.requestId).toMatch(/^req_mock_/);
      expect(res.data.custom_variables_count).toBe(2);
      expect(res.data.languages_applied).toEqual(["English"]);
      expect(res.data.languages_ignored).toEqual(["UnknownLang"]);
      expect(res.data.post_call_actions_applied).toEqual(["email"]);
      expect(res.data.post_call_actions_ignored).toEqual([]);
    }
  });
});
