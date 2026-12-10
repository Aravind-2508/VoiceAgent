"use client";

import { useState } from "react";
import { ChevronDown, Mail, Plus, Trash2, Webhook, X } from "lucide-react";
import {
  POST_CALL_INCLUDE_OPTIONS,
  TRIGGER_CALL_STATUS_OPTIONS,
  type EmailActionFormState,
  type ExtractedVariableRow,
  type PostCallIncludeOption,
  type TriggerCallStatus,
  type WebhookActionFormState,
} from "@/lib/omnidim/types";
import { isValidEmail } from "@/lib/omnidim/validation";

interface PostCallActionsSectionProps {
  emailAction: EmailActionFormState;
  webhookAction: WebhookActionFormState;
  onChangeEmail: (next: EmailActionFormState) => void;
  onChangeWebhook: (next: WebhookActionFormState) => void;
  emailRecipientsError?: string;
  emailExtractedErrors?: Record<string, string>;
  webhookUrlError?: string;
  webhookExtractedErrors?: Record<string, string>;
}

function createEmptyExtractedVariable(): ExtractedVariableRow {
  return {
    id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    key: "",
    prompt: "",
  };
}

interface ExtractedVariablesEditorProps {
  prefix: string;
  rows: ExtractedVariableRow[];
  onChange: (rows: ExtractedVariableRow[]) => void;
  errors?: Record<string, string>;
}

function ExtractedVariablesEditor({
  prefix,
  rows,
  onChange,
  errors,
}: ExtractedVariablesEditorProps) {
  function handleAdd() {
    onChange([...rows, createEmptyExtractedVariable()]);
  }

  function handleUpdate(id: string, field: "key" | "prompt", val: string) {
    onChange(rows.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  }

  function handleRemove(id: string) {
    onChange(rows.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">
          Extracted Variables{" "}
          <span className="font-mono text-[11px] font-normal text-slate-400">
            (extracted_variables)
          </span>
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          Add variable
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[11px] text-slate-500">
          No extracted variables defined for this action.
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, idx) => {
            const err = errors?.[row.id];
            return (
              <div
                key={row.id}
                className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={row.key}
                    onChange={(e) => handleUpdate(row.id, "key", e.target.value)}
                    placeholder="variable_key (e.g. appointment_date)"
                    aria-label={`${prefix} extracted variable ${idx + 1} key`}
                    aria-invalid={Boolean(err)}
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(row.id)}
                    aria-label={`Remove ${prefix} extracted variable ${idx + 1}`}
                    className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={row.prompt}
                  onChange={(e) =>
                    handleUpdate(row.id, "prompt", e.target.value)
                  }
                  placeholder="Extraction prompt (e.g. Extract the agreed date in YYYY-MM-DD format.)"
                  aria-label={`${prefix} extracted variable ${idx + 1} prompt`}
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
                {err && (
                  <p role="alert" className="text-[11px] text-rose-600">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface IncludeAndTriggerFieldsProps {
  prefix: string;
  include: PostCallIncludeOption[];
  triggerStatuses: TriggerCallStatus[];
  onChangeInclude: (next: PostCallIncludeOption[]) => void;
  onChangeTriggers: (next: TriggerCallStatus[]) => void;
}

function IncludeAndTriggerFields({
  prefix,
  include,
  triggerStatuses,
  onChangeInclude,
  onChangeTriggers,
}: IncludeAndTriggerFieldsProps) {
  function toggleInclude(option: PostCallIncludeOption) {
    if (include.includes(option)) {
      onChangeInclude(include.filter((item) => item !== option));
    } else {
      onChangeInclude([...include, option]);
    }
  }

  function toggleStatus(status: TriggerCallStatus) {
    if (triggerStatuses.includes(status)) {
      onChangeTriggers(triggerStatuses.filter((item) => item !== status));
    } else {
      onChangeTriggers([...triggerStatuses, status]);
    }
  }

  return (
    <div className="space-y-3">
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium text-slate-700">
          Include in payload{" "}
          <span className="font-mono text-[11px] font-normal text-slate-400">
            (include)
          </span>
        </legend>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {POST_CALL_INCLUDE_OPTIONS.map((opt) => {
            const checked = include.includes(opt.value);
            const inputId = `${prefix}-include-${opt.value}`;
            return (
              <label
                key={opt.value}
                htmlFor={inputId}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                  checked
                    ? "border-indigo-200 bg-indigo-50/70 text-indigo-950"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleInclude(opt.value)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="min-w-0">
                  <div className="font-mono text-[11px] font-semibold">
                    {opt.label}
                  </div>
                  <div className="text-[10px] leading-snug text-slate-500">
                    {opt.description}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium text-slate-700">
          Trigger Call Statuses{" "}
          <span className="font-mono text-[11px] font-normal text-slate-400">
            (trigger_call_statuses)
          </span>
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {TRIGGER_CALL_STATUS_OPTIONS.map((opt) => {
            const active = triggerStatuses.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStatus(opt.value)}
                className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                  active
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function PostCallActionsSection({
  emailAction,
  webhookAction,
  onChangeEmail,
  onChangeWebhook,
  emailRecipientsError,
  emailExtractedErrors,
  webhookUrlError,
  webhookExtractedErrors,
}: PostCallActionsSectionProps) {
  const [emailExpanded, setEmailExpanded] = useState(false);
  const [webhookExpanded, setWebhookExpanded] = useState(false);

  function commitRecipientDraft() {
    const raw = emailAction.recipientDraft.trim();
    if (!raw) return;
    const candidates = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = Array.from(
      new Set([...emailAction.recipients, ...candidates])
    );
    onChangeEmail({
      ...emailAction,
      recipients: merged,
      recipientDraft: "",
    });
  }

  function removeRecipient(email: string) {
    onChangeEmail({
      ...emailAction,
      recipients: emailAction.recipients.filter((r) => r !== email),
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-xs font-semibold tracking-tight text-slate-800">
          Post-Call Actions{" "}
          <span className="font-mono font-normal text-slate-500">
            (__post_call_actions)
          </span>
        </h3>
        <p className="text-[11px] text-slate-500">
          Optionally override the agent&apos;s default email or webhook
          notifications for this call only.
        </p>
      </div>

      {/* Email Action Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 bg-slate-50/70 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setEmailExpanded((prev) => !prev)}
            aria-expanded={emailExpanded}
            className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Mail
              className="h-4 w-4 shrink-0 text-indigo-600"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-900">
                  Email Override
                </span>
                {emailAction.override && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                      emailAction.enabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {emailAction.enabled ? "enabled" : "disabled"}
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-500">
                {emailAction.override
                  ? emailAction.enabled
                    ? `${emailAction.recipients.length} recipient(s)`
                    : "Explicitly disabled for this call"
                  : "Using agent default email settings"}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                emailExpanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
            <input
              type="checkbox"
              checked={emailAction.override}
              onChange={(e) => {
                const checked = e.target.checked;
                onChangeEmail({ ...emailAction, override: checked });
                if (checked) setEmailExpanded(true);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Override</span>
          </label>
        </div>

        {(emailExpanded || emailRecipientsError || emailExtractedErrors) && (
          <div className="space-y-3 border-t border-slate-100 p-3">
            {!emailAction.override ? (
              <p className="text-xs text-slate-500">
                Enable <strong>Override</strong> above to include{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                  __post_call_actions.email
                </code>{" "}
                in this dispatch payload.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2">
                  <div>
                    <span className="block text-xs font-medium text-slate-800">
                      Email Enabled{" "}
                      <span className="font-mono text-[11px] font-normal text-slate-400">
                        (enabled)
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Toggle off to suppress agent email for this call
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={emailAction.enabled}
                    aria-label="Enable email post-call action"
                    onClick={() =>
                      onChangeEmail({
                        ...emailAction,
                        enabled: !emailAction.enabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                      emailAction.enabled ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        emailAction.enabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {emailAction.enabled && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="email-recipient-input"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Recipients{" "}
                        <span className="font-mono text-[11px] font-normal text-slate-400">
                          (recipients)
                        </span>
                      </label>

                      {emailAction.recipients.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {emailAction.recipients.map((email) => {
                            const valid = isValidEmail(email);
                            return (
                              <span
                                key={email}
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                  valid
                                    ? "border-slate-200 bg-slate-100 text-slate-800"
                                    : "border-rose-200 bg-rose-50 text-rose-700"
                                }`}
                              >
                                <span className="max-w-[200px] truncate">
                                  {email}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removeRecipient(email)}
                                  aria-label={`Remove recipient ${email}`}
                                  className="rounded-full p-0.5 hover:bg-slate-200"
                                >
                                  <X className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <input
                          id="email-recipient-input"
                          type="email"
                          value={emailAction.recipientDraft}
                          onChange={(e) =>
                            onChangeEmail({
                              ...emailAction,
                              recipientDraft: e.target.value,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === ",") {
                              e.preventDefault();
                              commitRecipientDraft();
                            }
                          }}
                          placeholder="ops@company.com (press Enter)"
                          aria-invalid={Boolean(emailRecipientsError)}
                          className={`w-full rounded-md border bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                            emailRecipientsError
                              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={commitRecipientDraft}
                          disabled={!emailAction.recipientDraft.trim()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add
                        </button>
                      </div>
                      {emailRecipientsError && (
                        <p role="alert" className="text-[11px] text-rose-600">
                          {emailRecipientsError}
                        </p>
                      )}
                    </div>

                    <IncludeAndTriggerFields
                      prefix="email"
                      include={emailAction.include}
                      triggerStatuses={emailAction.trigger_call_statuses}
                      onChangeInclude={(include) =>
                        onChangeEmail({ ...emailAction, include })
                      }
                      onChangeTriggers={(trigger_call_statuses) =>
                        onChangeEmail({ ...emailAction, trigger_call_statuses })
                      }
                    />

                    <ExtractedVariablesEditor
                      prefix="Email"
                      rows={emailAction.extracted_variables}
                      onChange={(extracted_variables) =>
                        onChangeEmail({ ...emailAction, extracted_variables })
                      }
                      errors={emailExtractedErrors}
                    />
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Webhook Action Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 bg-slate-50/70 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setWebhookExpanded((prev) => !prev)}
            aria-expanded={webhookExpanded}
            className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Webhook
              className="h-4 w-4 shrink-0 text-indigo-600"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-900">
                  Webhook Override
                </span>
                {webhookAction.override && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                      webhookAction.enabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {webhookAction.enabled ? "enabled" : "disabled"}
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-500">
                {webhookAction.override
                  ? webhookAction.enabled
                    ? webhookAction.url.trim() || "Webhook URL not set"
                    : "Explicitly disabled for this call"
                  : "Using agent default webhook settings"}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                webhookExpanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
            <input
              type="checkbox"
              checked={webhookAction.override}
              onChange={(e) => {
                const checked = e.target.checked;
                onChangeWebhook({ ...webhookAction, override: checked });
                if (checked) setWebhookExpanded(true);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Override</span>
          </label>
        </div>

        {(webhookExpanded || webhookUrlError || webhookExtractedErrors) && (
          <div className="space-y-3 border-t border-slate-100 p-3">
            {!webhookAction.override ? (
              <p className="text-xs text-slate-500">
                Enable <strong>Override</strong> above to include{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                  __post_call_actions.webhook
                </code>{" "}
                in this dispatch payload.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2">
                  <div>
                    <span className="block text-xs font-medium text-slate-800">
                      Webhook Enabled{" "}
                      <span className="font-mono text-[11px] font-normal text-slate-400">
                        (enabled)
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Toggle off to suppress agent webhook for this call
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={webhookAction.enabled}
                    aria-label="Enable webhook post-call action"
                    onClick={() =>
                      onChangeWebhook({
                        ...webhookAction,
                        enabled: !webhookAction.enabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                      webhookAction.enabled ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        webhookAction.enabled
                          ? "translate-x-4"
                          : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {webhookAction.enabled && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="webhook-url-input"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Endpoint URL{" "}
                        <span className="font-mono text-[11px] font-normal text-slate-400">
                          (url)
                        </span>
                      </label>
                      <input
                        id="webhook-url-input"
                        type="url"
                        value={webhookAction.url}
                        onChange={(e) =>
                          onChangeWebhook({
                            ...webhookAction,
                            url: e.target.value,
                          })
                        }
                        placeholder="https://hooks.example.com/omnidim/post-call"
                        aria-invalid={Boolean(webhookUrlError)}
                        className={`w-full rounded-md border bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          webhookUrlError
                            ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                            : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                        }`}
                      />
                      {webhookUrlError && (
                        <p role="alert" className="text-[11px] text-rose-600">
                          {webhookUrlError}
                        </p>
                      )}
                    </div>

                    <IncludeAndTriggerFields
                      prefix="webhook"
                      include={webhookAction.include}
                      triggerStatuses={webhookAction.trigger_call_statuses}
                      onChangeInclude={(include) =>
                        onChangeWebhook({ ...webhookAction, include })
                      }
                      onChangeTriggers={(trigger_call_statuses) =>
                        onChangeWebhook({
                          ...webhookAction,
                          trigger_call_statuses,
                        })
                      }
                    />

                    <ExtractedVariablesEditor
                      prefix="Webhook"
                      rows={webhookAction.extracted_variables}
                      onChange={(extracted_variables) =>
                        onChangeWebhook({
                          ...webhookAction,
                          extracted_variables,
                        })
                      }
                      errors={webhookExtractedErrors}
                    />
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
