"use client";

import { Plus, Trash2 } from "lucide-react";
import type { KeyValueRow } from "@/lib/omnidim/types";

interface KeyValueEditorProps {
  title: string;
  description: string;
  rows: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  emptyLabel: string;
  errors?: Record<string, string>;
}

export function createEmptyKeyValueRow(): KeyValueRow {
  return {
    id: `kv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    key: "",
    value: "",
  };
}

export function KeyValueEditor({
  title,
  description,
  rows,
  onChange,
  keyPlaceholder = "key",
  valuePlaceholder = "value",
  emptyLabel,
  errors,
}: KeyValueEditorProps) {
  function handleAddRow() {
    onChange([...rows, createEmptyKeyValueRow()]);
  }

  function handleUpdateRow(id: string, field: "key" | "value", value: string) {
    onChange(
      rows.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function handleRemoveRow(id: string) {
    onChange(rows.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold tracking-tight text-slate-800">
            {title}
          </h3>
          <p className="text-[11px] leading-relaxed text-slate-500">
            {description}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddRow}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2.5 text-center text-xs text-slate-500">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => {
            const rowError = errors?.[row.id];
            return (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) =>
                        handleUpdateRow(row.id, "key", e.target.value)
                      }
                      placeholder={keyPlaceholder}
                      aria-label={`${title} row ${index + 1} key`}
                      aria-invalid={Boolean(rowError)}
                      className={`w-full rounded-md border bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        rowError
                          ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                          : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) =>
                        handleUpdateRow(row.id, "value", e.target.value)
                      }
                      placeholder={valuePlaceholder}
                      aria-label={`${title} row ${index + 1} value`}
                      className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(row.id)}
                    aria-label={`Remove ${title} row ${index + 1}`}
                    className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {rowError && (
                  <p role="alert" className="text-[11px] text-rose-600">
                    {rowError}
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
