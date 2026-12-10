"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

export interface ComboboxItem<T> {
  id: number;
  primaryText: string;
  secondaryText?: string;
  badgeText?: string;
  searchText: string;
  raw: T;
}

interface SearchableComboboxProps<T> {
  id: string;
  label: string;
  required?: boolean;
  placeholder: string;
  searchPlaceholder?: string;
  items: ComboboxItem<T>[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  loading?: boolean;
  loadError?: string | null;
  onRetryLoad?: () => void;
  error?: string;
  helpText?: string;
  allowClear?: boolean;
  emptyMessage?: string;
  allowManualIdFallback?: boolean;
}

export function SearchableCombobox<T>({
  id,
  label,
  required = false,
  placeholder,
  searchPlaceholder = "Search by name or ID...",
  items,
  selectedId,
  onSelect,
  loading = false,
  loadError = null,
  onRetryLoad,
  error,
  helpText,
  allowClear = false,
  emptyMessage = "No matching options found.",
  allowManualIdFallback = true,
}: SearchableComboboxProps<T>) {
  const listboxId = useId();
  const errorId = useId();
  const helpId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualMode, setManualMode] = useState(false);
  const [manualValue, setManualValue] = useState(
    selectedId !== null ? String(selectedId) : ""
  );

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.searchText.toLowerCase().includes(q) ||
        String(item.id).includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (selectedId !== null) {
      setManualValue(String(selectedId));
    } else if (!manualMode) {
      setManualValue("");
    }
  }, [selectedId, manualMode]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open]);

  function closeAndFocusTrigger() {
    setOpen(false);
    setQuery("");
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function handleSelectItem(item: ComboboxItem<T>) {
    onSelect(item.id);
    setManualMode(false);
    closeAndFocusTrigger();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      closeAndFocusTrigger();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
      );
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length
      );
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) {
        handleSelectItem(target);
      }
    }
  }

  const describedBy = [
    error ? errorId : null,
    helpText ? helpId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-semibold tracking-tight text-slate-800"
        >
          {label}
          {required && (
            <span className="ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>

        {allowManualIdFallback && (
          <button
            type="button"
            onClick={() => {
              setManualMode((prev) => !prev);
              setOpen(false);
            }}
            className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {manualMode ? "Use list" : "Enter ID manually"}
          </button>
        )}
      </div>

      {manualMode ? (
        <div className="flex items-center gap-1.5">
          <input
            id={id}
            type="number"
            min={1}
            step={1}
            value={manualValue}
            onChange={(e) => {
              const v = e.target.value;
              setManualValue(v);
              const parsed = Number.parseInt(v, 10);
              onSelect(Number.isInteger(parsed) && parsed > 0 ? parsed : null);
            }}
            placeholder="e.g. 158910"
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy || undefined}
            className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              error
                ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
            }`}
          />
          {allowClear && selectedId !== null && (
            <button
              type="button"
              onClick={() => {
                setManualValue("");
                onSelect(null);
              }}
              aria-label={`Clear ${label}`}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          <button
            ref={triggerRef}
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-haspopup="listbox"
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy || undefined}
            onClick={() => setOpen((prev) => !prev)}
            onKeyDown={handleKeyDown}
            className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              error
                ? "border-rose-300 focus:border-rose-500"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="min-w-0 flex-1">
              {loading ? (
                <span className="inline-flex items-center gap-2 text-slate-500">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Loading options…</span>
                </span>
              ) : selectedItem ? (
                <div className="flex items-center gap-2 truncate">
                  <span className="truncate font-medium text-slate-900">
                    {selectedItem.primaryText}
                  </span>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                    #{selectedItem.id}
                  </span>
                </div>
              ) : selectedId !== null ? (
                <span className="font-mono text-slate-900">
                  ID #{selectedId}
                </span>
              ) : (
                <span className="truncate text-slate-400">{placeholder}</span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {allowClear && selectedId !== null && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Clear ${label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      onSelect(null);
                    }
                  }}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </div>
          </button>

          {open && (
            <div
              className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
              onKeyDown={handleKeyDown}
            >
              <div className="border-b border-slate-100 p-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={`Filter ${label}`}
                    aria-controls={listboxId}
                    aria-activedescendant={
                      filteredItems[activeIndex]
                        ? `${listboxId}-opt-${filteredItems[activeIndex].id}`
                        : undefined
                    }
                    className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {loadError ? (
                <div className="space-y-2 p-3 text-xs text-rose-700">
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p>{loadError}</p>
                  </div>
                  {onRetryLoad && (
                    <button
                      type="button"
                      onClick={onRetryLoad}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Retry
                    </button>
                  )}
                </div>
              ) : loading ? (
                <div className="flex items-center justify-center gap-2 p-4 text-xs text-slate-500">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Fetching from OmniDimension…</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  {emptyMessage}
                </div>
              ) : (
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label={label}
                  className="thin-scrollbar max-h-56 overflow-y-auto p-1"
                >
                  {filteredItems.map((item, idx) => {
                    const isSelected = item.id === selectedId;
                    const isActive = idx === activeIndex;
                    return (
                      <li
                        key={item.id}
                        id={`${listboxId}-opt-${item.id}`}
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectItem(item)}
                        className={`flex cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          isActive
                            ? "bg-indigo-50 text-indigo-950"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-slate-900">
                              {item.primaryText}
                            </span>
                            {item.badgeText && (
                              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {item.badgeText}
                              </span>
                            )}
                          </div>
                          {item.secondaryText && (
                            <p className="truncate text-[11px] text-slate-500">
                              {item.secondaryText}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                          <span className="font-mono text-[11px] text-slate-400">
                            #{item.id}
                          </span>
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 text-indigo-600"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-xs text-rose-600">
          {error}
        </p>
      )}
      {helpText && !error && (
        <p id={helpId} className="text-[11px] text-slate-500">
          {helpText}
        </p>
      )}
    </div>
  );
}
