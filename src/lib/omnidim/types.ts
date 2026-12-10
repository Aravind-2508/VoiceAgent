export type DataMode = "mock" | "live";

export type PostCallIncludeOption =
  | "summary"
  | "extracted_variables"
  | "fullConversation"
  | "sentiment";

export type TriggerCallStatus =
  | "completed"
  | "voicemail_detected"
  | "failed"
  | "no-answer"
  | "busy"
  | "canceled";

export const POST_CALL_INCLUDE_OPTIONS: {
  value: PostCallIncludeOption;
  label: string;
  description: string;
}[] = [
  {
    value: "summary",
    label: "summary",
    description: "Concise AI summary of the call",
  },
  {
    value: "extracted_variables",
    label: "extracted_variables",
    description: "Structured variables extracted via prompts",
  },
  {
    value: "fullConversation",
    label: "fullConversation",
    description: "Complete speaker-attributed transcript",
  },
  {
    value: "sentiment",
    label: "sentiment",
    description: "Detected caller sentiment analysis",
  },
];

export const TRIGGER_CALL_STATUS_OPTIONS: {
  value: TriggerCallStatus;
  label: string;
}[] = [
  { value: "completed", label: "completed" },
  { value: "voicemail_detected", label: "voicemail_detected" },
  { value: "failed", label: "failed" },
  { value: "no-answer", label: "no-answer" },
  { value: "busy", label: "busy" },
  { value: "canceled", label: "canceled" },
];

export const DEFAULT_TRIGGER_CALL_STATUSES: TriggerCallStatus[] = [
  "completed",
  "voicemail_detected",
];

export const COMMON_LANGUAGES: string[] = [
  "English",
  "Spanish",
  "French",
  "German",
  "Hindi",
  "Portuguese",
  "Italian",
  "Japanese",
  "Korean",
  "Mandarin",
  "Arabic",
  "Dutch",
];

export interface AgentOption {
  id: number;
  name: string;
  language?: string;
  description?: string;
}

export interface PhoneNumberOption {
  id: number;
  phone_number: string;
  label?: string;
  country?: string;
  provider?: string;
  active_bot_id?: number | null;
  active_bot_name?: string | null;
}

export interface KeyValueRow {
  id: string;
  key: string;
  value: string;
}

export interface ExtractedVariableRow {
  id: string;
  key: string;
  prompt: string;
}

export interface EmailActionFormState {
  override: boolean;
  enabled: boolean;
  recipients: string[];
  recipientDraft: string;
  include: PostCallIncludeOption[];
  extracted_variables: ExtractedVariableRow[];
  trigger_call_statuses: TriggerCallStatus[];
}

export interface WebhookActionFormState {
  override: boolean;
  enabled: boolean;
  url: string;
  include: PostCallIncludeOption[];
  extracted_variables: ExtractedVariableRow[];
  trigger_call_statuses: TriggerCallStatus[];
}

export type LanguageSerializationFormat = "array" | "pipe";

export interface DispatchFormState {
  agent_id: number | null;
  to_number: string;
  from_number_id: number | null;
  call_context: KeyValueRow[];
  metadata: KeyValueRow[];
  languages: string[];
  languageFormat: LanguageSerializationFormat;
  emailAction: EmailActionFormState;
  webhookAction: WebhookActionFormState;
}

export interface ExtractedVariablePayload {
  key: string;
  prompt: string;
}

export interface PostCallEmailPayload {
  enabled: boolean;
  recipients?: string[];
  include?: PostCallIncludeOption[];
  extracted_variables?: ExtractedVariablePayload[];
  trigger_call_statuses?: TriggerCallStatus[];
}

export interface PostCallWebhookPayload {
  enabled: boolean;
  url?: string;
  include?: PostCallIncludeOption[];
  extracted_variables?: ExtractedVariablePayload[];
  trigger_call_statuses?: TriggerCallStatus[];
}

export interface DispatchCallPayload {
  agent_id: number;
  to_number: string;
  from_number_id?: number;
  call_context?: Record<string, string>;
  metadata?: Record<string, string>;
  __languages?: string[] | string;
  __post_call_actions?: {
    email?: PostCallEmailPayload;
    webhook?: PostCallWebhookPayload;
  };
}

export interface DispatchCallSuccessResponse {
  status: string;
  requestId: string;
  custom_variables_count: number;
  languages_applied: string[];
  languages_ignored: string[];
  post_call_actions_applied: string[];
  post_call_actions_ignored: string[];
  [key: string]: unknown;
}

export interface DispatchApiError {
  message: string;
  statusCode: number;
  details?: unknown;
}

export interface DispatchHistoryItem {
  id: string;
  timestamp: string;
  mode: DataMode;
  agentName: string;
  agentId: number;
  toNumber: string;
  fromNumberLabel?: string;
  requestPayload: DispatchCallPayload;
  outcome: "success" | "error";
  response?: DispatchCallSuccessResponse;
  error?: DispatchApiError;
}

export type MockScenario = "success" | "partial_ignored" | "api_error";
