import type {
  DispatchFormState,
  ExtractedVariableRow,
  KeyValueRow,
} from "./types";

export interface ValidationErrors {
  agent_id?: string;
  to_number?: string;
  call_context?: Record<string, string>;
  metadata?: Record<string, string>;
  email_recipients?: string;
  email_extracted_variables?: Record<string, string>;
  webhook_url?: string;
  webhook_extracted_variables?: Record<string, string>;
}

/**
 * Normalizes user-typed phone formatting characters (spaces, parentheses, hyphens)
 * while preserving the leading '+' and digits.
 */
export function normalizePhoneNumberInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const hasLeadingPlus = trimmed.startsWith("+");
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}

/**
 * Validates E.164 phone numbers required by OmniDimension:
 * must begin with '+' followed by country code (non-zero first digit) and 7-15 total digits.
 */
export function validateToNumber(raw: string): string | undefined {
  const normalized = normalizePhoneNumberInput(raw);
  if (!normalized) {
    return "Destination number is required.";
  }
  if (!normalized.startsWith("+")) {
    return "Number must start with '+' and a country code (e.g. +14155552671).";
  }
  if (!/^\+[1-9]\d{6,14}$/.test(normalized)) {
    return "Enter a valid E.164 phone number (+ followed by 7 to 15 digits, country code cannot start with 0).";
  }
  return undefined;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function validateKeyValueRows(
  rows: KeyValueRow[],
  label: string
): Record<string, string> | undefined {
  const errors: Record<string, string> = {};
  const seenKeys = new Map<string, string>();

  for (const row of rows) {
    const k = row.key.trim();
    const v = row.value.trim();

    if (!k && v) {
      errors[row.id] = `${label} key is required when value is provided.`;
      continue;
    }

    if (k) {
      const existingId = seenKeys.get(k);
      if (existingId) {
        errors[row.id] = `Duplicate ${label} key "${k}".`;
      } else {
        seenKeys.set(k, row.id);
      }
    }
  }

  return Object.keys(errors).length > 0 ? errors : undefined;
}

function validateExtractedVariables(
  rows: ExtractedVariableRow[]
): Record<string, string> | undefined {
  const errors: Record<string, string> = {};
  const seenKeys = new Set<string>();

  for (const row of rows) {
    const k = row.key.trim();
    const p = row.prompt.trim();

    if (!k && !p) continue;
    if (!k) {
      errors[row.id] = "Variable key is required.";
      continue;
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(k)) {
      errors[row.id] =
        "Key can only contain letters, numbers, underscores, dots, or hyphens.";
      continue;
    }
    if (seenKeys.has(k)) {
      errors[row.id] = `Duplicate variable key "${k}".`;
      continue;
    }
    seenKeys.add(k);

    if (!p) {
      errors[row.id] = "Extraction prompt is required.";
    }
  }

  return Object.keys(errors).length > 0 ? errors : undefined;
}

export function validateDispatchForm(form: DispatchFormState): ValidationErrors {
  const errors: ValidationErrors = {};

  if (
    form.agent_id === null ||
    !Number.isInteger(form.agent_id) ||
    form.agent_id <= 0
  ) {
    errors.agent_id = "Select a valid AI voice agent.";
  }

  const phoneError = validateToNumber(form.to_number);
  if (phoneError) {
    errors.to_number = phoneError;
  }

  const contextErrors = validateKeyValueRows(form.call_context, "call_context");
  if (contextErrors) {
    errors.call_context = contextErrors;
  }

  const metadataErrors = validateKeyValueRows(form.metadata, "metadata");
  if (metadataErrors) {
    errors.metadata = metadataErrors;
  }

  if (form.emailAction.override && form.emailAction.enabled) {
    const draft = form.emailAction.recipientDraft.trim();
    const totalRecipients = [
      ...form.emailAction.recipients,
      ...(draft ? [draft] : []),
    ];

    if (totalRecipients.length === 0) {
      errors.email_recipients =
        "Add at least one recipient email when email action is enabled.";
    } else {
      const invalid = totalRecipients.find((r) => !isValidEmail(r));
      if (invalid) {
        errors.email_recipients = `Invalid email address: "${invalid}".`;
      }
    }

    const emailVarErrors = validateExtractedVariables(
      form.emailAction.extracted_variables
    );
    if (emailVarErrors) {
      errors.email_extracted_variables = emailVarErrors;
    }
  }

  if (form.webhookAction.override && form.webhookAction.enabled) {
    const url = form.webhookAction.url.trim();
    if (!url) {
      errors.webhook_url =
        "Webhook URL is required when webhook action is enabled.";
    } else if (!isValidHttpUrl(url)) {
      errors.webhook_url =
        "Enter a valid http:// or https:// webhook endpoint URL.";
    }

    const webhookVarErrors = validateExtractedVariables(
      form.webhookAction.extracted_variables
    );
    if (webhookVarErrors) {
      errors.webhook_extracted_variables = webhookVarErrors;
    }
  }

  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Object.values(errors).some((val) => {
    if (!val) return false;
    if (typeof val === "string") return val.length > 0;
    return Object.keys(val).length > 0;
  });
}

export function countValidationErrors(errors: ValidationErrors): number {
  let count = 0;
  if (errors.agent_id) count += 1;
  if (errors.to_number) count += 1;
  if (errors.email_recipients) count += 1;
  if (errors.webhook_url) count += 1;
  if (errors.call_context) count += Object.keys(errors.call_context).length;
  if (errors.metadata) count += Object.keys(errors.metadata).length;
  if (errors.email_extracted_variables) {
    count += Object.keys(errors.email_extracted_variables).length;
  }
  if (errors.webhook_extracted_variables) {
    count += Object.keys(errors.webhook_extracted_variables).length;
  }
  return count;
}
