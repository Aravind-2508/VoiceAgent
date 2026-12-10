import {
  COMMON_LANGUAGES,
  type AgentOption,
  type DispatchApiError,
  type DispatchCallPayload,
  type DispatchCallSuccessResponse,
  type MockScenario,
  type PhoneNumberOption,
} from "../omnidim/types";
import { isValidEmail, isValidHttpUrl } from "../omnidim/validation";

/**
 * Isolated mock catalog and dispatch simulator used strictly in Mock Mode
 * for UI development without placing live phone calls or requiring an API key.
 */
export const MOCK_AGENTS: AgentOption[] = [
  {
    id: 158910,
    name: "Appointment Confirmation Concierge",
    language: "English",
    description: "Confirms bookings, captures reschedules, and logs intent.",
  },
  {
    id: 158924,
    name: "Inbound & Outbound Support Triage",
    language: "English",
    description: "Handles Tier-1 diagnostics and escalates urgent tickets.",
  },
  {
    id: 158941,
    name: "Enterprise Renewal Specialist",
    language: "English",
    description: "Conducts pre-renewal check-ins and collects NPS feedback.",
  },
  {
    id: 158955,
    name: "Billing & Payment Reminder Assistant",
    language: "Spanish",
    description: "Sends friendly invoice reminders and offers payment links.",
  },
  {
    id: 158968,
    name: "Multilingual Onboarding Guide",
    language: "French",
    description: "Walks new accounts through initial setup milestones.",
  },
  {
    id: 158990,
    name: "Healthcare Intake Coordinator",
    language: "English",
    description: "Collects pre-visit screening details before consultations.",
  },
];

export const MOCK_PHONE_NUMBERS: PhoneNumberOption[] = [
  {
    id: 4012,
    phone_number: "+14158901234",
    label: "US West — Primary Outbound",
    country: "US",
    provider: "Twilio",
    active_bot_id: 158910,
    active_bot_name: "Appointment Confirmation Concierge",
  },
  {
    id: 4019,
    phone_number: "+12125550199",
    label: "US East — Enterprise Sales",
    country: "US",
    provider: "Twilio",
    active_bot_id: 158941,
    active_bot_name: "Enterprise Renewal Specialist",
  },
  {
    id: 4035,
    phone_number: "+442079460958",
    label: "UK London — Support Desk",
    country: "GB",
    provider: "SIP",
    active_bot_id: 158924,
    active_bot_name: "Inbound & Outbound Support Triage",
  },
  {
    id: 4048,
    phone_number: "+918045681234",
    label: "India Bengaluru — Operations",
    country: "IN",
    provider: "Exotel",
    active_bot_id: 158955,
    active_bot_name: "Billing & Payment Reminder Assistant",
  },
];

function parseRequestedLanguages(
  languages?: string[] | string
): string[] {
  if (!languages) return [];
  if (Array.isArray(languages)) {
    return languages.map((l) => l.trim()).filter(Boolean);
  }
  return languages
    .split("|")
    .map((l) => l.trim())
    .filter(Boolean);
}

const KNOWN_LANGUAGE_SET = new Set(
  COMMON_LANGUAGES.map((lang) => lang.toLowerCase())
);

export async function simulateMockDispatch(
  payload: DispatchCallPayload,
  scenario: MockScenario = "success"
): Promise<
  | { ok: true; data: DispatchCallSuccessResponse }
  | { ok: false; error: DispatchApiError }
> {
  await new Promise((resolve) => setTimeout(resolve, 480));

  if (scenario === "api_error") {
    return {
      ok: false,
      error: {
        statusCode: 422,
        message:
          "Mock error: Agent outbound telephony quota exceeded or caller ID unverified.",
        details: {
          error: "dispatch_rejected",
          message:
            "Mock error: Agent outbound telephony quota exceeded or caller ID unverified.",
          agent_id: payload.agent_id,
          to_number: payload.to_number,
        },
      },
    };
  }

  const requestedLangs = parseRequestedLanguages(payload.__languages);
  const languagesApplied: string[] = [];
  const languagesIgnored: string[] = [];

  for (const lang of requestedLangs) {
    if (
      scenario === "partial_ignored" &&
      requestedLangs.length > 1 &&
      lang === requestedLangs[requestedLangs.length - 1]
    ) {
      languagesIgnored.push(lang);
    } else if (KNOWN_LANGUAGE_SET.has(lang.toLowerCase())) {
      languagesApplied.push(lang);
    } else {
      languagesIgnored.push(lang);
    }
  }

  if (scenario === "partial_ignored" && requestedLangs.length === 0) {
    languagesIgnored.push("Klingon");
  }

  const postCallApplied: string[] = [];
  const postCallIgnored: string[] = [];

  const emailCfg = payload.__post_call_actions?.email;
  if (emailCfg) {
    const validRecipients =
      !emailCfg.enabled ||
      (Array.isArray(emailCfg.recipients) &&
        emailCfg.recipients.length > 0 &&
        emailCfg.recipients.every(isValidEmail));

    if (scenario === "partial_ignored" || !validRecipients) {
      postCallIgnored.push("email");
    } else {
      postCallApplied.push("email");
    }
  }

  const webhookCfg = payload.__post_call_actions?.webhook;
  if (webhookCfg) {
    const validWebhook =
      !webhookCfg.enabled ||
      (typeof webhookCfg.url === "string" && isValidHttpUrl(webhookCfg.url));

    if (validWebhook) {
      postCallApplied.push("webhook");
    } else {
      postCallIgnored.push("webhook");
    }
  }

  if (scenario === "partial_ignored" && !emailCfg && !webhookCfg) {
    postCallIgnored.push("email");
  }

  const customVariablesCount = Object.keys(payload.call_context ?? {}).length;
  const randomSuffix = Math.random().toString(36).slice(2, 10);

  return {
    ok: true,
    data: {
      status: "dispatched",
      requestId: `req_mock_${Date.now().toString(36)}_${randomSuffix}`,
      custom_variables_count: customVariablesCount,
      languages_applied: languagesApplied,
      languages_ignored: languagesIgnored,
      post_call_actions_applied: postCallApplied,
      post_call_actions_ignored: postCallIgnored,
    },
  };
}
