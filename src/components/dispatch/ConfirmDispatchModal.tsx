"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, PhoneCall, X } from "lucide-react";
import type { DataMode, DispatchCallPayload } from "@/lib/omnidim/types";

interface ConfirmDispatchModalProps {
  open: boolean;
  mode: DataMode;
  agentName: string;
  fromNumberLabel?: string;
  payload: DispatchCallPayload;
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDispatchModal({
  open,
  mode,
  agentName,
  fromNumberLabel,
  payload,
  submitting,
  onConfirm,
  onCancel,
}: ConfirmDispatchModalProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => confirmBtnRef.current?.focus());

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onCancel();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const contextCount = Object.keys(payload.call_context ?? {}).length;
  const metadataCount = Object.keys(payload.metadata ?? {}).length;
  const languagesDisplay = Array.isArray(payload.__languages)
    ? payload.__languages.join(", ")
    : payload.__languages ?? "Agent default";

  const activeOverrides: string[] = [];
  if (payload.__post_call_actions?.email) {
    activeOverrides.push(
      `email (${payload.__post_call_actions.email.enabled ? "enabled" : "disabled"})`
    );
  }
  if (payload.__post_call_actions?.webhook) {
    activeOverrides.push(
      `webhook (${payload.__post_call_actions.webhook.enabled ? "enabled" : "disabled"})`
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dispatch-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                mode === "live"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              {mode === "live" ? (
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="confirm-dispatch-title"
                className="text-sm font-semibold text-slate-900"
              >
                {mode === "live"
                  ? "Confirm Real Outbound Call"
                  : "Confirm Mock Dispatch"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {mode === "live"
                  ? "This will immediately place a live phone call via OmniDimension."
                  : "Mock Mode is active — no real phone call will be placed."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-3.5 text-xs">
          {mode === "live" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
              Verify the destination number and agent before proceeding. Live
              calls consume telephony minutes and contact the recipient.
            </div>
          )}

          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Agent</dt>
              <dd className="text-right font-medium text-slate-900">
                {agentName}{" "}
                <span className="font-mono text-slate-500">
                  (#{payload.agent_id})
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Destination (to_number)</dt>
              <dd className="font-mono font-semibold text-slate-900">
                {payload.to_number}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Caller ID (from_number_id)</dt>
              <dd className="text-right font-mono text-slate-800">
                {payload.from_number_id
                  ? fromNumberLabel || `#${payload.from_number_id}`
                  : "Agent default"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Context / Metadata</dt>
              <dd className="font-mono text-slate-800">
                {contextCount} context · {metadataCount} metadata
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Languages</dt>
              <dd className="max-w-[200px] truncate text-right text-slate-800">
                {languagesDisplay}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-slate-500">Post-call overrides</dt>
              <dd className="text-right font-mono text-slate-800">
                {activeOverrides.length > 0
                  ? activeOverrides.join(", ")
                  : "None"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 ${
              mode === "live"
                ? "bg-indigo-600 hover:bg-indigo-700 focus-visible:outline-indigo-600"
                : "bg-slate-900 hover:bg-slate-800 focus-visible:outline-slate-900"
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {submitting
                ? "Dispatching…"
                : mode === "live"
                  ? "Place Real Call"
                  : "Run Mock Dispatch"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
