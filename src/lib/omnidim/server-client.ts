import type {
  AgentOption,
  DispatchCallPayload,
  DispatchCallSuccessResponse,
  PhoneNumberOption,
} from "./types";
import { validateToNumber } from "./validation";

const DEFAULT_BASE_URL = "https://omnidim.io/api/v1";

function getBaseUrl(): string {
  const configured = process.env.OMNIDIM_API_BASE_URL?.trim();
  return configured ? configured.replace(/\/+$/, "") : DEFAULT_BASE_URL;
}

const PLACEHOLDER_KEYS = new Set([
  "paste_your_omnidimension_api_key_here",
  "your_omnidimension_api_key_here",
  "<omnidim_api_key>",
]);

function getApiKey(): string | null {
  const key = process.env.OMNIDIM_API_KEY?.trim();
  if (!key || key.length === 0) return null;
  if (PLACEHOLDER_KEYS.has(key.toLowerCase())) return null;
  return key;
}

export function getServerConfigStatus(): { configured: boolean } {
  return {
    configured: getApiKey() !== null,
  };
}

export class OmnidimServerError extends Error {
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(message: string, statusCode: number, details?: unknown) {
    super(message);
    this.name = "OmnidimServerError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

async function parseResponseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { raw: text };
  }
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
    if (typeof record.detail === "string" && record.detail.trim()) {
      return record.detail;
    }
  }
  return fallback;
}

function requireApiKey(): string {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new OmnidimServerError(
      "OMNIDIM_API_KEY is not configured on the server. Paste your key in .env to use Production API mode, or switch to Mock Mode for UI development.",
      503
    );
  }
  return apiKey;
}

function normalizeAgentsResponse(body: unknown): AgentOption[] {
  const candidates = extractArrayFromEnvelope(body, [
    "agents",
    "bots",
    "data",
    "results",
    "items",
  ]);

  const parsed: AgentOption[] = [];
  for (const item of candidates) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const rawId = record.id ?? record.agent_id ?? record.bot_id;
    const id = typeof rawId === "number" ? rawId : Number(rawId);
    if (!Number.isInteger(id) || id <= 0) continue;

    const name =
      (typeof record.name === "string" && record.name.trim()) ||
      (typeof record.bot_name === "string" && record.bot_name.trim()) ||
      (typeof record.agent_name === "string" && record.agent_name.trim()) ||
      `Agent #${id}`;

    const language =
      typeof record.language === "string"
        ? record.language
        : typeof record.default_language === "string"
          ? record.default_language
          : undefined;

    const description =
      typeof record.description === "string"
        ? record.description
        : typeof record.welcome_message === "string"
          ? record.welcome_message
          : undefined;

    parsed.push({ id, name, language, description });
  }

  return parsed;
}

function normalizePhoneNumbersResponse(body: unknown): PhoneNumberOption[] {
  const candidates = extractArrayFromEnvelope(body, [
    "phone_numbers",
    "phoneNumbers",
    "numbers",
    "data",
    "results",
    "items",
  ]);

  const parsed: PhoneNumberOption[] = [];
  for (const item of candidates) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const rawId = record.id ?? record.phone_number_id ?? record.number_id;
    const id = typeof rawId === "number" ? rawId : Number(rawId);
    if (!Number.isInteger(id) || id <= 0) continue;

    const phoneNumber =
      (typeof record.phone_number === "string" && record.phone_number.trim()) ||
      (typeof record.number === "string" && record.number.trim()) ||
      (typeof record.did === "string" && record.did.trim()) ||
      `#${id}`;

    const label =
      typeof record.label === "string"
        ? record.label
        : typeof record.friendly_name === "string"
          ? record.friendly_name
          : typeof record.name === "string"
            ? record.name
            : undefined;

    const country =
      typeof record.country === "string"
        ? record.country
        : typeof record.country_code === "string"
          ? record.country_code
          : undefined;

    const provider =
      typeof record.provider === "string"
        ? record.provider
        : typeof record.source === "string"
          ? record.source
          : undefined;

    const activeBotIdRaw = record.active_bot_id;
    const activeBotId =
      typeof activeBotIdRaw === "number"
        ? activeBotIdRaw
        : typeof activeBotIdRaw === "string" && activeBotIdRaw.trim()
          ? Number(activeBotIdRaw)
          : null;

    const activeBotName =
      typeof record.active_bot_name === "string"
        ? record.active_bot_name
        : null;

    parsed.push({
      id,
      phone_number: phoneNumber,
      label,
      country,
      provider,
      active_bot_id: Number.isFinite(activeBotId) ? activeBotId : null,
      active_bot_name: activeBotName,
    });
  }

  return parsed;
}

function extractArrayFromEnvelope(body: unknown, keys: string[]): unknown[] {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== "object") return [];
  const record = body as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (Array.isArray(val)) return val;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const nested = extractArrayFromEnvelope(val, keys);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

export async function fetchOmnidimAgents(): Promise<AgentOption[]> {
  const apiKey = requireApiKey();
  const res = await fetch(`${getBaseUrl()}/agents`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const body = await parseResponseBody(res);
  if (!res.ok) {
    throw new OmnidimServerError(
      extractErrorMessage(body, `Failed to load agents (HTTP ${res.status}).`),
      res.status,
      body
    );
  }

  return normalizeAgentsResponse(body);
}

export async function fetchOmnidimPhoneNumbers(): Promise<PhoneNumberOption[]> {
  const apiKey = requireApiKey();
  const res = await fetch(
    `${getBaseUrl()}/phone_number/list?pageno=1&pagesize=100`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  const body = await parseResponseBody(res);
  if (!res.ok) {
    throw new OmnidimServerError(
      extractErrorMessage(
        body,
        `Failed to load phone numbers (HTTP ${res.status}).`
      ),
      res.status,
      body
    );
  }

  return normalizePhoneNumbersResponse(body);
}

export function validateDispatchPayloadServer(
  input: unknown
): DispatchCallPayload {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new OmnidimServerError("Request body must be a JSON object.", 400);
  }

  const raw = input as Record<string, unknown>;

  if (
    typeof raw.agent_id !== "number" ||
    !Number.isInteger(raw.agent_id) ||
    raw.agent_id <= 0
  ) {
    throw new OmnidimServerError(
      "agent_id must be a positive integer.",
      400
    );
  }

  if (typeof raw.to_number !== "string") {
    throw new OmnidimServerError("to_number must be a string.", 400);
  }

  const phoneError = validateToNumber(raw.to_number);
  if (phoneError) {
    throw new OmnidimServerError(phoneError, 400);
  }

  const payload: DispatchCallPayload = {
    agent_id: raw.agent_id,
    to_number: raw.to_number.trim(),
  };

  if (raw.from_number_id !== undefined) {
    if (
      typeof raw.from_number_id !== "number" ||
      !Number.isInteger(raw.from_number_id) ||
      raw.from_number_id <= 0
    ) {
      throw new OmnidimServerError(
        "from_number_id must be a positive integer when provided.",
        400
      );
    }
    payload.from_number_id = raw.from_number_id;
  }

  if (raw.call_context !== undefined) {
    if (
      !raw.call_context ||
      typeof raw.call_context !== "object" ||
      Array.isArray(raw.call_context)
    ) {
      throw new OmnidimServerError(
        "call_context must be a key-value object.",
        400
      );
    }
    payload.call_context = raw.call_context as Record<string, string>;
  }

  if (raw.metadata !== undefined) {
    if (
      !raw.metadata ||
      typeof raw.metadata !== "object" ||
      Array.isArray(raw.metadata)
    ) {
      throw new OmnidimServerError(
        "metadata must be a key-value object.",
        400
      );
    }
    payload.metadata = raw.metadata as Record<string, string>;
  }

  if (raw.__languages !== undefined) {
    if (
      typeof raw.__languages !== "string" &&
      (!Array.isArray(raw.__languages) ||
        raw.__languages.some((l) => typeof l !== "string"))
    ) {
      throw new OmnidimServerError(
        "__languages must be an array of language names or a pipe-separated string.",
        400
      );
    }
    payload.__languages = raw.__languages as string[] | string;
  }

  if (raw.__post_call_actions !== undefined) {
    if (
      !raw.__post_call_actions ||
      typeof raw.__post_call_actions !== "object" ||
      Array.isArray(raw.__post_call_actions)
    ) {
      throw new OmnidimServerError(
        "__post_call_actions must be an object.",
        400
      );
    }
    payload.__post_call_actions =
      raw.__post_call_actions as DispatchCallPayload["__post_call_actions"];
  }

  return payload;
}

export async function dispatchOmnidimCall(
  payload: DispatchCallPayload
): Promise<DispatchCallSuccessResponse> {
  const apiKey = requireApiKey();
  const res = await fetch(`${getBaseUrl()}/calls/dispatch`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const body = await parseResponseBody(res);
  if (!res.ok) {
    throw new OmnidimServerError(
      extractErrorMessage(
        body,
        `OmniDimension API rejected dispatch (HTTP ${res.status}).`
      ),
      res.status,
      body
    );
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  return {
    ...record,
    status: typeof record.status === "string" ? record.status : "dispatched",
    requestId:
      typeof record.requestId === "string"
        ? record.requestId
        : typeof record.request_id === "string"
          ? record.request_id
          : "",
    custom_variables_count:
      typeof record.custom_variables_count === "number"
        ? record.custom_variables_count
        : 0,
    languages_applied: Array.isArray(record.languages_applied)
      ? (record.languages_applied as string[])
      : [],
    languages_ignored: Array.isArray(record.languages_ignored)
      ? (record.languages_ignored as string[])
      : [],
    post_call_actions_applied: Array.isArray(record.post_call_actions_applied)
      ? (record.post_call_actions_applied as string[])
      : [],
    post_call_actions_ignored: Array.isArray(record.post_call_actions_ignored)
      ? (record.post_call_actions_ignored as string[])
      : [],
  };
}
