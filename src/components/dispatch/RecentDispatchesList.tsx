"use client";

import { CheckCircle2, Clock, Trash2, XCircle } from "lucide-react";
import type { DispatchHistoryItem } from "@/lib/omnidim/types";
import { CopyButton } from "./CopyButton";

interface RecentDispatchesListProps {
  items: DispatchHistoryItem[];
  selectedId: string | null;
  onSelect: (item: DispatchHistoryItem) => void;
  onClear: () => void;
}

export function RecentDispatchesList({
  items,
  selectedId,
  onSelect,
  onClear,
}: RecentDispatchesListProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <h2 className="text-xs font-semibold text-slate-900">
            Recent Dispatch Results
          </h2>
          <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
            {items.length}
          </span>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-200/60 hover:text-slate-800"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <p className="text-xs font-medium text-slate-600">
            No calls dispatched in this session yet
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Completed and failed dispatch attempts will appear here for quick
            inspection.
          </p>
        </div>
      ) : (
        <ul className="thin-scrollbar max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {items.map((item) => {
            const isSelected = item.id === selectedId;
            const requestId = item.response?.requestId ?? "";
            return (
              <li
                key={item.id}
                className={`transition-colors ${
                  isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2 p-3">
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.outcome === "success" ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="h-3.5 w-3.5 shrink-0 text-rose-600"
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {item.toNumber}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.mode === "mock"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {item.mode}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[11px] text-slate-600">
                      {item.agentName}{" "}
                      <span className="font-mono text-slate-400">
                        (#{item.agentId})
                      </span>
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-slate-400">
                      <span>
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                      {requestId && (
                        <span className="truncate">ID: {requestId}</span>
                      )}
                      {item.outcome === "error" && item.error && (
                        <span className="text-rose-600">
                          HTTP {item.error.statusCode}
                        </span>
                      )}
                    </div>
                  </button>

                  {requestId && (
                    <CopyButton
                      value={requestId}
                      label="ID"
                      ariaLabel={`Copy request ID ${requestId}`}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
