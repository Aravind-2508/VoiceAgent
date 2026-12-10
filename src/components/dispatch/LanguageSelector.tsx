"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  COMMON_LANGUAGES,
  type LanguageSerializationFormat,
} from "@/lib/omnidim/types";

interface LanguageSelectorProps {
  languages: string[];
  format: LanguageSerializationFormat;
  onChangeLanguages: (languages: string[]) => void;
  onChangeFormat: (format: LanguageSerializationFormat) => void;
}

export function LanguageSelector({
  languages,
  format,
  onChangeLanguages,
  onChangeFormat,
}: LanguageSelectorProps) {
  const [customDraft, setCustomDraft] = useState("");

  function toggleLanguage(lang: string) {
    const exists = languages.some(
      (item) => item.toLowerCase() === lang.toLowerCase()
    );
    if (exists) {
      onChangeLanguages(
        languages.filter((item) => item.toLowerCase() !== lang.toLowerCase())
      );
    } else {
      onChangeLanguages([...languages, lang]);
    }
  }

  function addCustomLanguage() {
    const cleaned = customDraft.trim();
    if (!cleaned) return;
    const exists = languages.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (!exists) {
      onChangeLanguages([...languages, cleaned]);
    }
    setCustomDraft("");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold tracking-tight text-slate-800">
            Per-Call Languages{" "}
            <span className="font-mono font-normal text-slate-500">
              (__languages)
            </span>
          </h3>
          <p className="text-[11px] text-slate-500">
            Select one or more languages for this call, or add a custom name.
          </p>
        </div>

        <div
          role="group"
          aria-label="Language payload serialization format"
          className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => onChangeFormat("array")}
            aria-pressed={format === "array"}
            className={`rounded px-2 py-0.5 font-medium transition-colors ${
              format === "array"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Array
          </button>
          <button
            type="button"
            onClick={() => onChangeFormat("pipe")}
            aria-pressed={format === "pipe"}
            className={`rounded px-2 py-0.5 font-medium transition-colors ${
              format === "pipe"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Pipe string
          </button>
        </div>
      </div>

      {languages.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Selected languages">
          {languages.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800"
            >
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => toggleLanguage(lang)}
                aria-label={`Remove language ${lang}`}
                className="rounded-full p-0.5 text-indigo-600 hover:bg-indigo-100 hover:text-indigo-900"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {COMMON_LANGUAGES.map((lang) => {
          const selected = languages.some(
            (item) => item.toLowerCase() === lang.toLowerCase()
          );
          return (
            <button
              key={lang}
              type="button"
              onClick={() => toggleLanguage(lang)}
              aria-pressed={selected}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                selected
                  ? "border-indigo-500 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {lang}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={customDraft}
          onChange={(e) => setCustomDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomLanguage();
            }
          }}
          placeholder="Add custom language (e.g. Tamil, Telugu)…"
          aria-label="Custom language name"
          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <button
          type="button"
          onClick={addCustomLanguage}
          disabled={!customDraft.trim()}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </button>
      </div>
    </div>
  );
}
