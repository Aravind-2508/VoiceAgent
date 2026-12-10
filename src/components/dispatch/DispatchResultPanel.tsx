"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PhoneOutgoing,
  XCircle,
} from "lucide-react";
import type {
  DataMode,
  DispatchApiError,
  DispatchCallSuccessResponse,
} from "@/lib/omnidim/types";
import { CopyButton } from "./CopyButton";

interface DispatchResultPanelProps {
  requestState: "idle" | "loading" | "success" | "error";
  mode: DataMode;
  response: DispatchCallSuccessResponse | null;
  error: DispatchApiError | null;
}

function TokenList({
  items,
  tone,
  emptyText,
}: {
  items: string[];
  tone: "emerald" | "amber" | "slate";
  emptyText: string;
}) {
  if (items.length === 0) {
    return <span className="text-xs text-slate-400">{emptyText}</span>;
  }

  const badgeClass =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-slate-100 text-slate-700";

  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item}
          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium ${badgeClass}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function DispatchResultPanel({
  requestState,
  mode,
  response,
  error,
}: DispatchResultPanelProps) {
  if (requestState === "idle") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <PhoneOutgoing className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-slate-900">
              Dispatch Status
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Ready to dispatch. Fill in the required fields and submit to
              inspect the live request status, request ID, and applied overrides.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (requestState === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 shadow-2xs"
      >
        <div className="flex items-center gap-3">
          <Loader2
            className="h-5 w-5 shrink-0 animate-spin text-indigo-600"
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold text-indigo-950">
              {mode === "mock"
                ? "Simulating OmniDimension dispatch…"
                : "Dispatching call to OmniDimension…"}
            </p>
            <p className="text-[11px] text-indigo-700">
              POST /api/v1/calls/dispatch
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (requestState === "error" && error) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 shadow-2xs"
      >
        <div className="flex items-start gap-2.5">
          <XCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-rose-950">
                Dispatch Failed
              </h2>
              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-800">
                HTTP {error.statusCode}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-rose-800">
              {error.message}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (requestState === "success" && response) {
    const hasIgnored =
      response.languages_ignored.length > 0 ||
      response.post_call_actions_ignored.length > 0;

    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-2xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-slate-900">
                  Call Dispatched
                </h2>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                  {response.status}
                </span>
                {mode === "mock" && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    MOCK
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Request ID + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              requestId
            </span>
            <p className="truncate font-mono text-xs font-medium text-slate-900">
              {response.requestId || "—"}
            </p>
          </div>
          <CopyButton
            value={response.requestId}
            label="Copy ID"
            ariaLabel="Copy request ID to clipboard"
          />
        </div>

        {hasIgnored && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            <AlertTriangle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              Some requested languages or post-call actions were ignored by the
              API. Review the breakdown below.
            </span>
          </div>
        )}

        <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="font-mono text-[11px] text-slate-500">
              custom_variables_count
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {response.custom_variables_count}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="font-mono text-[11px] text-slate-500">status</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-emerald-700">
              {response.status}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="mb-1.5 font-mono text-[11px] text-slate-500">
              languages_applied
            </dt>
            <dd>
              <TokenList
                items={response.languages_applied}
                tone="emerald"
                emptyText="None"
              />
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="mb-1.5 font-mono text-[11px] text-slate-500">
              languages_ignored
            </dt>
            <dd>
              <TokenList
                items={response.languages_ignored}
                tone="amber"
                emptyText="None"
              />
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="mb-1.5 font-mono text-[11px] text-slate-500">
              post_call_actions_applied
            </dt>
            <dd>
              <TokenList
                items={response.post_call_actions_applied}
                tone="emerald"
                emptyText="None"
              />
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="mb-1.5 font-mono text-[11px] text-slate-500">
              post_call_actions_ignored
            </dt>
            <dd>
              <TokenList
                items={response.post_call_actions_ignored}
                tone="amber"
                emptyText="None"
              />
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  return null;
}
