import type {
  DispatchCallPayload,
  DispatchFormState,
  ExtractedVariablePayload,
  ExtractedVariableRow,
  KeyValueRow,
  PostCallEmailPayload,
  PostCallWebhookPayload,
} from "./types";
import { normalizePhoneNumberInput } from "./validation";

function rowsToRecord(rows: KeyValueRow[]): Record<string, string> | undefined {
  const result: Record<string, string> = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (!key) continue;
    result[key] = row.value;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function normalizeExtractedVariables(
  rows: ExtractedVariableRow[]
): ExtractedVariablePayload[] | undefined {
  const cleaned = rows
    .map((row) => ({
      key: row.key.trim(),
      prompt: row.prompt.trim(),
    }))
    .filter((row) => row.key.length > 0 && row.prompt.length > 0);

  return cleaned.length > 0 ? cleaned : undefined;
}

export function buildDispatchPayload(
  form: DispatchFormState
): DispatchCallPayload {
  const payload: DispatchCallPayload = {
    agent_id: form.agent_id ?? 0,
    to_number: normalizePhoneNumberInput(form.to_number),
  };

  if (
    form.from_number_id !== null &&
    Number.isInteger(form.from_number_id) &&
    form.from_number_id > 0
  ) {
    payload.from_number_id = form.from_number_id;
  }

  const callContext = rowsToRecord(form.call_context);
  if (callContext) {
    payload.call_context = callContext;
  }

  const metadata = rowsToRecord(form.metadata);
  if (metadata) {
    payload.metadata = metadata;
  }

  const cleanedLanguages = form.languages
    .map((lang) => lang.trim())
    .filter(Boolean);
  if (cleanedLanguages.length > 0) {
    payload.__languages =
      form.languageFormat === "pipe"
        ? cleanedLanguages.join("|")
        : cleanedLanguages;
  }

  const postCallActions: NonNullable<
    DispatchCallPayload["__post_call_actions"]
  > = {};

  if (form.emailAction.override) {
    const draft = form.emailAction.recipientDraft.trim();
    const recipients = Array.from(
      new Set([
        ...form.emailAction.recipients.map((r) => r.trim()).filter(Boolean),
        ...(draft ? [draft] : []),
      ])
    );

    const emailPayload: PostCallEmailPayload = {
      enabled: form.emailAction.enabled,
    };

    if (form.emailAction.enabled) {
      if (recipients.length > 0) {
        emailPayload.recipients = recipients;
      }
      if (form.emailAction.include.length > 0) {
        emailPayload.include = [...form.emailAction.include];
      }
      const vars = normalizeExtractedVariables(
        form.emailAction.extracted_variables
      );
      if (vars) {
        emailPayload.extracted_variables = vars;
      }
      if (form.emailAction.trigger_call_statuses.length > 0) {
        emailPayload.trigger_call_statuses = [
          ...form.emailAction.trigger_call_statuses,
        ];
      }
    }

    postCallActions.email = emailPayload;
  }

  if (form.webhookAction.override) {
    const webhookPayload: PostCallWebhookPayload = {
      enabled: form.webhookAction.enabled,
    };

    if (form.webhookAction.enabled) {
      const url = form.webhookAction.url.trim();
      if (url) {
        webhookPayload.url = url;
      }
      if (form.webhookAction.include.length > 0) {
        webhookPayload.include = [...form.webhookAction.include];
      }
      const vars = normalizeExtractedVariables(
        form.webhookAction.extracted_variables
      );
      if (vars) {
        webhookPayload.extracted_variables = vars;
      }
      if (form.webhookAction.trigger_call_statuses.length > 0) {
        webhookPayload.trigger_call_statuses = [
          ...form.webhookAction.trigger_call_statuses,
        ];
      }
    }

    postCallActions.webhook = webhookPayload;
  }

  if (Object.keys(postCallActions).length > 0) {
    payload.__post_call_actions = postCallActions;
  }

  return payload;
}
