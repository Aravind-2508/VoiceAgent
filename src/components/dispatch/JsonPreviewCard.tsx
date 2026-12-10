"use client";

import { useState } from "react";
import { Code2 } from "lucide-react";
import type {
  DispatchApiError,
  DispatchCallPayload,
  DispatchCallSuccessResponse,
} from "@/lib/omnidim/types";
import { CopyButton } from "./CopyButton";

interface JsonPreviewCardProps {
  requestPayload: DispatchCallPayload;
  response: DispatchCallSuccessResponse | null;
  error: DispatchApiError | null;
  activeTab?: "request" | "response";
  onTabChange?: (tab: "request" | "response") => void;
}

export function JsonPreviewCard({
  requestPayload,
  response,
  error,
  activeTab,
  onTabChange,
}: JsonPreviewCardProps) {
  const [internalTab, setInternalTab] = useState<"request" | "response">(
    "request"
  );
  const tab = activeTab ?? internalTab;
  const setTab = onTabChange ?? setInternalTab;

  const requestJson = JSON.stringify(requestPayload, null, 2);
  const responseObj = response ?? error?.details ?? error ?? null;
  const responseJson = responseObj ? JSON.stringify(responseObj, null, 2) : "";

  const activeJson = tab === "request" ? requestJson : responseJson;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
        <div className="flex items-center gap-2">
          <Code2
            className="h-4 w-4 shrink-0 text-slate-500"
            aria-hidden="true"
          />
          <div
            role="tablist"
            aria-label="JSON payload and response preview"
            className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "request"}
              onClick={() => setTab("request")}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                tab === "request"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Request JSON
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "response"}
              onClick={() => setTab("response")}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                tab === "response"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Response JSON</span>
              {response && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              )}
              {!response && error && (
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              )}
            </button>
          </div>
        </div>

        <CopyButton
          value={activeJson}
          label={tab === "request" ? "Copy Request" : "Copy Response"}
          ariaLabel={
            tab === "request"
              ? "Copy request JSON to clipboard"
              : "Copy response JSON to clipboard"
          }
        />
      </div>

      <div className="bg-slate-950 p-3 text-slate-100">
        {tab === "request" ? (
          <>
            <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5 font-mono text-[10px] text-slate-400">
              <span>POST https://omnidim.io/api/v1/calls/dispatch</span>
              <span>application/json</span>
            </div>
            <pre className="thin-scrollbar max-h-72 overflow-auto font-mono text-[11px] leading-relaxed text-slate-100">
              <code>{requestJson}</code>
            </pre>
          </>
        ) : responseJson ? (
          <pre className="thin-scrollbar max-h-72 overflow-auto font-mono text-[11px] leading-relaxed text-slate-100">
            <code>{responseJson}</code>
          </pre>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            No dispatch response yet. Submit the form to inspect the JSON
            response here.
          </div>
        )}
      </div>
    </div>
  );
}
