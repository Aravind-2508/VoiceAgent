"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  FlaskConical,
  LayoutPanelLeft,
  Maximize2,
  PhoneCall,
  PhoneOutgoing,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  MOCK_AGENTS,
  MOCK_PHONE_NUMBERS,
  simulateMockDispatch,
} from "@/lib/mock/omnidim-mock";
import { buildDispatchPayload } from "@/lib/omnidim/payload";
import {
  DEFAULT_TRIGGER_CALL_STATUSES,
  type AgentOption,
  type DataMode,
  type DispatchApiError,
  type DispatchCallSuccessResponse,
  type DispatchFormState,
  type DispatchHistoryItem,
  type MockScenario,
  type PhoneNumberOption,
} from "@/lib/omnidim/types";
import {
  countValidationErrors,
  hasValidationErrors,
  normalizePhoneNumberInput,
  validateDispatchForm,
  validateToNumber,
  type ValidationErrors,
} from "@/lib/omnidim/validation";
import { ConfirmDispatchModal } from "./ConfirmDispatchModal";
import { DispatchResultPanel } from "./DispatchResultPanel";
import { JsonPreviewCard } from "./JsonPreviewCard";
import { KeyValueEditor } from "./KeyValueEditor";
import { LanguageSelector } from "./LanguageSelector";
import { PostCallActionsSection } from "./PostCallActionsSection";
import { RecentDispatchesList } from "./RecentDispatchesList";
import { SearchableCombobox, type ComboboxItem } from "./SearchableCombobox";

const HISTORY_STORAGE_KEY = "omnidim_dispatch_history_v1";

function createInitialFormState(): DispatchFormState {
  return {
    agent_id: null,
    to_number: "",
    from_number_id: null,
    call_context: [],
    metadata: [],
    languages: [],
    languageFormat: "array",
    emailAction: {
      override: false,
      enabled: true,
      recipients: [],
      recipientDraft: "",
      include: ["summary", "extracted_variables"],
      extracted_variables: [],
      trigger_call_statuses: [...DEFAULT_TRIGGER_CALL_STATUSES],
    },
    webhookAction: {
      override: false,
      enabled: true,
      url: "",
      include: ["summary", "extracted_variables", "sentiment"],
      extracted_variables: [],
      trigger_call_statuses: [...DEFAULT_TRIGGER_CALL_STATUSES],
    },
  };
}

function createSampleFormState(): DispatchFormState {
  return {
    agent_id: 158910,
    to_number: "+14155552671",
    from_number_id: 4012,
    call_context: [
      { id: "ctx_1", key: "customer_name", value: "Maya Lin" },
      { id: "ctx_2", key: "appointment_slot", value: "2026-12-14 10:30 AM" },
    ],
    metadata: [
      { id: "meta_1", key: "crm_ticket_id", value: "TKT-98412" },
      { id: "meta_2", key: "campaign", value: "q4_confirmations" },
    ],
    languages: ["English", "Spanish"],
    languageFormat: "array",
    emailAction: {
      override: true,
      enabled: true,
      recipients: ["ops-alerts@example.com"],
      recipientDraft: "",
      include: ["summary", "extracted_variables", "sentiment"],
      extracted_variables: [
        {
          id: "ev_email_1",
          key: "confirmed",
          prompt: "Return true if the customer confirmed the appointment.",
        },
      ],
      trigger_call_statuses: ["completed", "voicemail_detected"],
    },
    webhookAction: {
      override: true,
      enabled: true,
      url: "https://hooks.example.com/omnidim/calls",
      include: [
        "summary",
        "extracted_variables",
        "fullConversation",
        "sentiment",
      ],
      extracted_variables: [
        {
          id: "ev_hook_1",
          key: "reschedule_date",
          prompt: "ISO date YYYY-MM-DD if rescheduled, otherwise null.",
        },
      ],
      trigger_call_statuses: ["completed", "voicemail_detected", "no-answer"],
    },
  };
}

export function DispatchDashboard() {
  const [mode, setMode] = useState<DataMode>("mock");
  const [serverKeyConfigured, setServerKeyConfigured] = useState<boolean | null>(
    null
  );
  const [mockScenario, setMockScenario] = useState<MockScenario>("success");
  const [sidePanelPreview, setSidePanelPreview] = useState(false);
  const [compactTab, setCompactTab] = useState<"form" | "json" | "history">(
    "form"
  );

  const [form, setForm] = useState<DispatchFormState>(createInitialFormState);
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [touchedToNumber, setTouchedToNumber] = useState(false);

  // Agents & Phone numbers state
  const [liveAgents, setLiveAgents] = useState<AgentOption[]>([]);
  const [livePhones, setLivePhones] = useState<PhoneNumberOption[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [agentsError, setAgentsError] = useState<string | null>(null);
  const [phonesError, setPhonesError] = useState<string | null>(null);

  // Dispatch execution state
  const [requestState, setRequestState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [latestResponse, setLatestResponse] =
    useState<DispatchCallSuccessResponse | null>(null);
  const [latestError, setLatestError] = useState<DispatchApiError | null>(null);
  const [jsonTab, setJsonTab] = useState<"request" | "response">("request");
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Recent dispatch history
  const [history, setHistory] = useState<DispatchHistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(
    null
  );

  // Load persisted recent history
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DispatchHistoryItem[];
        if (Array.isArray(parsed)) {
          setHistory(parsed.slice(0, 20));
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(history.slice(0, 20))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [history]);

  // Check whether server has OMNIDIM_API_KEY configured (returns boolean only)
  useEffect(() => {
    let active = true;
    fetch("/api/omnidim/status")
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        if (!active) return;
        const isConfigured = Boolean(data?.configured);
        setServerKeyConfigured(isConfigured);
        if (isConfigured) {
          setMode("live");
        }
      })
      .catch(() => {
        if (active) setServerKeyConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadLiveCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setAgentsError(null);
    setPhonesError(null);

    const [agentsRes, phonesRes] = await Promise.allSettled([
      fetch("/api/omnidim/agents", { cache: "no-store" }),
      fetch("/api/omnidim/phone-numbers", { cache: "no-store" }),
    ]);

    if (agentsRes.status === "fulfilled") {
      try {
        const body = (await agentsRes.value.json()) as {
          agents?: AgentOption[];
          message?: string;
        };
        if (agentsRes.value.ok && Array.isArray(body.agents)) {
          setLiveAgents(body.agents);
        } else {
          setLiveAgents([]);
          setAgentsError(
            body.message ??
              `Failed to load agents (HTTP ${agentsRes.value.status}).`
          );
        }
      } catch {
        setAgentsError("Invalid response from /api/omnidim/agents.");
      }
    } else {
      setAgentsError("Network error while fetching agents.");
    }

    if (phonesRes.status === "fulfilled") {
      try {
        const body = (await phonesRes.value.json()) as {
          phoneNumbers?: PhoneNumberOption[];
          message?: string;
        };
        if (phonesRes.value.ok && Array.isArray(body.phoneNumbers)) {
          setLivePhones(body.phoneNumbers);
        } else {
          setLivePhones([]);
          setPhonesError(
            body.message ??
              `Failed to load phone numbers (HTTP ${phonesRes.value.status}).`
          );
        }
      } catch {
        setPhonesError("Invalid response from /api/omnidim/phone-numbers.");
      }
    } else {
      setPhonesError("Network error while fetching phone numbers.");
    }

    setLoadingCatalog(false);
  }, []);

  useEffect(() => {
    if (mode === "live") {
      loadLiveCatalog();
    }
  }, [mode, loadLiveCatalog]);

  const agents = mode === "mock" ? MOCK_AGENTS : liveAgents;
  const phoneNumbers = mode === "mock" ? MOCK_PHONE_NUMBERS : livePhones;

  const agentComboboxItems: ComboboxItem<AgentOption>[] = useMemo(
    () =>
      agents.map((a) => ({
        id: a.id,
        primaryText: a.name,
        secondaryText: a.description,
        badgeText: a.language,
        searchText: `${a.name} ${a.language ?? ""} ${a.description ?? ""} ${a.id}`,
        raw: a,
      })),
    [agents]
  );

  const phoneComboboxItems: ComboboxItem<PhoneNumberOption>[] = useMemo(
    () =>
      phoneNumbers.map((p) => ({
        id: p.id,
        primaryText: p.phone_number,
        secondaryText: [
          p.label,
          p.active_bot_name ? `Bot: ${p.active_bot_name}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        badgeText: p.provider ?? p.country,
        searchText: `${p.phone_number} ${p.label ?? ""} ${p.provider ?? ""} ${p.country ?? ""} ${p.active_bot_name ?? ""} ${p.id}`,
        raw: p,
      })),
    [phoneNumbers]
  );

  const validationErrors: ValidationErrors = useMemo(() => {
    const allErrors = validateDispatchForm(form);
    if (submittedOnce) return allErrors;
    return {
      to_number: touchedToNumber ? validateToNumber(form.to_number) : undefined,
    };
  }, [form, submittedOnce, touchedToNumber]);

  const fullValidationErrors = useMemo(
    () => validateDispatchForm(form),
    [form]
  );
  const fullErrorCount = useMemo(
    () => countValidationErrors(fullValidationErrors),
    [fullValidationErrors]
  );

  const liveRequestPayload = useMemo(() => buildDispatchPayload(form), [form]);

  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === form.agent_id) ?? null,
    [agents, form.agent_id]
  );

  const selectedPhone = useMemo(
    () => phoneNumbers.find((p) => p.id === form.from_number_id) ?? null,
    [phoneNumbers, form.from_number_id]
  );

  function handleModeSwitch(nextMode: DataMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSubmittedOnce(false);
    setRequestState("idle");
    setLatestResponse(null);
    setLatestError(null);
    setSelectedHistoryId(null);
    setForm((prev) => ({
      ...prev,
      agent_id: null,
      from_number_id: null,
    }));
  }

  function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    setSubmittedOnce(true);
    setTouchedToNumber(true);

    if (hasValidationErrors(fullValidationErrors)) {
      return;
    }

    setConfirmOpen(true);
  }

  async function executeDispatch() {
    setRequestState("loading");
    setLatestResponse(null);
    setLatestError(null);

    const payload = buildDispatchPayload(form);
    const agentName = selectedAgent?.name ?? `Agent #${payload.agent_id}`;
    const fromLabel = selectedPhone
      ? `${selectedPhone.phone_number}${selectedPhone.label ? ` (${selectedPhone.label})` : ""}`
      : undefined;

    if (mode === "mock") {
      const mockRes = await simulateMockDispatch(payload, mockScenario);
      setConfirmOpen(false);

      const historyEntry: DispatchHistoryItem = {
        id: `hist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        mode: "mock",
        agentName,
        agentId: payload.agent_id,
        toNumber: payload.to_number,
        fromNumberLabel: fromLabel,
        requestPayload: payload,
        outcome: mockRes.ok ? "success" : "error",
        response: mockRes.ok ? mockRes.data : undefined,
        error: mockRes.ok ? undefined : mockRes.error,
      };

      setHistory((prev) => [historyEntry, ...prev].slice(0, 20));
      setSelectedHistoryId(historyEntry.id);

      if (mockRes.ok) {
        setRequestState("success");
        setLatestResponse(mockRes.data);
        setJsonTab("response");
      } else {
        setRequestState("error");
        setLatestError(mockRes.error);
        setJsonTab("response");
      }
      return;
    }

    // Production API path — routes through secure server-side API route
    try {
      const res = await fetch("/api/omnidim/calls/dispatch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const body = (await res.json()) as Record<string, unknown>;
      setConfirmOpen(false);

      if (!res.ok) {
        const apiError: DispatchApiError = {
          statusCode: res.status,
          message:
            typeof body.message === "string"
              ? body.message
              : `Request failed with HTTP ${res.status}.`,
          details: body.details ?? body,
        };

        const historyEntry: DispatchHistoryItem = {
          id: `hist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          mode: "live",
          agentName,
          agentId: payload.agent_id,
          toNumber: payload.to_number,
          fromNumberLabel: fromLabel,
          requestPayload: payload,
          outcome: "error",
          error: apiError,
        };

        setHistory((prev) => [historyEntry, ...prev].slice(0, 20));
        setSelectedHistoryId(historyEntry.id);
        setRequestState("error");
        setLatestError(apiError);
        setJsonTab("response");
        return;
      }

      const successData = body as DispatchCallSuccessResponse;
      const historyEntry: DispatchHistoryItem = {
        id: `hist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        mode: "live",
        agentName,
        agentId: payload.agent_id,
        toNumber: payload.to_number,
        fromNumberLabel: fromLabel,
        requestPayload: payload,
        outcome: "success",
        response: successData,
      };

      setHistory((prev) => [historyEntry, ...prev].slice(0, 20));
      setSelectedHistoryId(historyEntry.id);
      setRequestState("success");
      setLatestResponse(successData);
      setJsonTab("response");
    } catch {
      setConfirmOpen(false);
      const networkError: DispatchApiError = {
        statusCode: 500,
        message:
          "Network error while contacting the server dispatch endpoint.",
      };
      setRequestState("error");
      setLatestError(networkError);
      setJsonTab("response");
    }
  }

  function handleInspectHistoryItem(item: DispatchHistoryItem) {
    setSelectedHistoryId(item.id);
    if (item.outcome === "success" && item.response) {
      setRequestState("success");
      setLatestResponse(item.response);
      setLatestError(null);
    } else if (item.error) {
      setRequestState("error");
      setLatestError(item.error);
      setLatestResponse(null);
    }
    setJsonTab("response");
    setCompactTab("json");
  }

  function handleResetForm() {
    setForm(createInitialFormState());
    setSubmittedOnce(false);
    setTouchedToNumber(false);
    setRequestState("idle");
    setLatestResponse(null);
    setLatestError(null);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div
          className={`mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5 ${
            sidePanelPreview ? "max-w-[420px]" : "max-w-7xl"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <PhoneOutgoing className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900">
                OmniDimension Dispatch Call
              </h1>
              <p className="truncate font-mono text-[11px] text-slate-500">
                POST /api/v1/calls/dispatch
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div
              role="group"
              aria-label="API execution mode"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleModeSwitch("mock")}
                aria-pressed={mode === "mock"}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  mode === "mock"
                    ? "bg-amber-500 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                <span>Mock</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("live")}
                aria-pressed={mode === "live"}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  mode === "live"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>Live API</span>
              </button>
            </div>

            {/* Optional Side-Panel Preview Toggle (desktop only) */}
            <button
              type="button"
              onClick={() => setSidePanelPreview((prev) => !prev)}
              aria-pressed={sidePanelPreview}
              title="Preview narrow 420px dashboard side-panel layout"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 lg:inline-flex"
            >
              {sidePanelPreview ? (
                <>
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  <span>Full Width</span>
                </>
              ) : (
                <>
                  <LayoutPanelLeft className="h-3 w-3" aria-hidden="true" />
                  <span>Side Panel View</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto px-3 py-4 sm:px-5 ${
          sidePanelPreview
            ? "max-w-[420px] border-x border-slate-200 bg-slate-50 shadow-sm"
            : "max-w-7xl"
        }`}
      >
        {/* Mode / Environment Banner */}
        {mode === "mock" ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <FlaskConical
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <div>
                <span className="font-semibold">
                  Mock Mode (UI Development)
                </span>
                <p className="text-[11px] text-amber-800">
                  Separated from production API. No real calls are placed.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <label htmlFor="mock-scenario-select" className="sr-only">
                Mock response scenario
              </label>
              <select
                id="mock-scenario-select"
                value={mockScenario}
                onChange={(e) =>
                  setMockScenario(e.target.value as MockScenario)
                }
                className="rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-medium text-amber-950 focus:border-amber-500 focus:outline-none"
              >
                <option value="success">Simulate: Success</option>
                <option value="partial_ignored">
                  Simulate: Partial Ignored
                </option>
                <option value="api_error">Simulate: API Error (422)</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setForm(createSampleFormState());
                  setSubmittedOnce(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-medium text-amber-950 hover:bg-amber-100/60"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Sample
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${
              serverKeyConfigured === false
                ? "border-rose-200 bg-rose-50 text-rose-950"
                : "border-indigo-200 bg-indigo-50/70 text-indigo-950"
            }`}
          >
            <div className="flex items-start gap-2">
              {serverKeyConfigured === false ? (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                  aria-hidden="true"
                />
              )}
              <div>
                <span className="font-semibold">
                  {serverKeyConfigured === false
                    ? "Production API Key Not Configured"
                    : "Production API Mode Active"}
                </span>
                <p className="text-[11px] opacity-85">
                  {serverKeyConfigured === false
                    ? "Paste your real OMNIDIM_API_KEY in .env and restart the server, or switch to Mock Mode."
                    : "Authenticated server-side via OMNIDIM_API_KEY. Calls are real."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Compact Side-Panel Navigation Tabs (shown on <lg OR when Side Panel View is toggled) */}
        <div
          className={`mb-4 ${sidePanelPreview ? "block" : "block lg:hidden"}`}
        >
          <div
            role="tablist"
            aria-label="Side panel sections"
            className="grid grid-cols-3 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={compactTab === "form"}
              onClick={() => setCompactTab("form")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                compactTab === "form"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Dispatch Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={compactTab === "json"}
              onClick={() => setCompactTab("json")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                compactTab === "json"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              JSON Preview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={compactTab === "history"}
              onClick={() => setCompactTab("history")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                compactTab === "history"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Results ({history.length})
            </button>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div
          className={
            sidePanelPreview
              ? "space-y-4"
              : "grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
          }
        >
          {/* Left Column: Dispatch Form */}
          <section
            aria-label="Dispatch Call Form"
            className={`${
              sidePanelPreview
                ? compactTab === "form"
                  ? "block"
                  : "hidden"
                : `${compactTab === "form" ? "block" : "hidden"} lg:col-span-7 lg:block`
            } space-y-4`}
          >
            {/* Compact Status Banner inside Form tab for narrow panels */}
            {requestState !== "idle" && (
              <div className={sidePanelPreview ? "block" : "block lg:hidden"}>
                <DispatchResultPanel
                  requestState={requestState}
                  mode={mode}
                  response={latestResponse}
                  error={latestError}
                />
              </div>
            )}

            <form
              onSubmit={handleSubmitForm}
              noValidate
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Call Configuration
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Fields marked with{" "}
                    <span className="text-rose-600">*</span> are required by
                    OmniDimension.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              </div>

              {submittedOnce && fullErrorCount > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>
                    Please resolve {fullErrorCount} validation{" "}
                    {fullErrorCount === 1 ? "issue" : "issues"} below before
                    dispatching.
                  </span>
                </div>
              )}

              {/* Required Fields */}
              <div className="space-y-4">
                <SearchableCombobox
                  id="agent-combobox"
                  label="AI Voice Agent (agent_id)"
                  required
                  placeholder="Search and select an agent…"
                  searchPlaceholder="Search agents by name or ID…"
                  items={agentComboboxItems}
                  selectedId={form.agent_id}
                  onSelect={(agent_id) =>
                    setForm((prev) => ({ ...prev, agent_id }))
                  }
                  loading={mode === "live" && loadingCatalog}
                  loadError={mode === "live" ? agentsError : null}
                  onRetryLoad={loadLiveCatalog}
                  error={validationErrors.agent_id}
                  emptyMessage="No agents matched your search."
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="to-number-input"
                    className="block text-xs font-semibold tracking-tight text-slate-800"
                  >
                    Destination Number (to_number)
                    <span className="ml-1 text-rose-600" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="to-number-input"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.to_number}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        to_number: e.target.value,
                      }))
                    }
                    onBlur={() => {
                      setTouchedToNumber(true);
                      setForm((prev) => ({
                        ...prev,
                        to_number: normalizePhoneNumberInput(prev.to_number),
                      }));
                    }}
                    placeholder="+14155552671"
                    aria-invalid={Boolean(validationErrors.to_number)}
                    aria-describedby="to-number-help"
                    className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      validationErrors.to_number
                        ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                  />
                  {validationErrors.to_number ? (
                    <p role="alert" className="text-xs text-rose-600">
                      {validationErrors.to_number}
                    </p>
                  ) : (
                    <p
                      id="to-number-help"
                      className="text-[11px] text-slate-500"
                    >
                      E.164 format with leading <code className="font-mono">+</code>{" "}
                      and country code (7–15 digits).
                    </p>
                  )}
                </div>

                <SearchableCombobox
                  id="from-number-combobox"
                  label="Caller ID Number (from_number_id)"
                  placeholder="Optional — defaults to agent number"
                  searchPlaceholder="Search phone numbers or labels…"
                  items={phoneComboboxItems}
                  selectedId={form.from_number_id}
                  onSelect={(from_number_id) =>
                    setForm((prev) => ({ ...prev, from_number_id }))
                  }
                  loading={mode === "live" && loadingCatalog}
                  loadError={mode === "live" ? phonesError : null}
                  onRetryLoad={loadLiveCatalog}
                  allowClear
                  emptyMessage="No phone numbers matched your search."
                  helpText="Leave blank to use OmniDimension's default caller ID for this agent."
                />
              </div>

              <hr className="border-slate-100" />

              {/* Key-Value Editors */}
              <div className="space-y-5">
                <KeyValueEditor
                  title="Call Context (call_context)"
                  description="Dynamic key-value variables passed to the AI agent prompt during the call."
                  rows={form.call_context}
                  onChange={(call_context) =>
                    setForm((prev) => ({ ...prev, call_context }))
                  }
                  keyPlaceholder="customer_name"
                  valuePlaceholder="Maya Lin"
                  emptyLabel="No call_context variables added yet."
                  errors={validationErrors.call_context}
                />

                <KeyValueEditor
                  title="Tracking Metadata (metadata)"
                  description="Key-value pairs stored for tracking and returned in post-call webhooks."
                  rows={form.metadata}
                  onChange={(metadata) =>
                    setForm((prev) => ({ ...prev, metadata }))
                  }
                  keyPlaceholder="crm_ticket_id"
                  valuePlaceholder="TKT-98412"
                  emptyLabel="No metadata tracking keys added yet."
                  errors={validationErrors.metadata}
                />
              </div>

              <hr className="border-slate-100" />

              {/* Languages */}
              <LanguageSelector
                languages={form.languages}
                format={form.languageFormat}
                onChangeLanguages={(languages) =>
                  setForm((prev) => ({ ...prev, languages }))
                }
                onChangeFormat={(languageFormat) =>
                  setForm((prev) => ({ ...prev, languageFormat }))
                }
              />

              <hr className="border-slate-100" />

              {/* Post-Call Actions */}
              <PostCallActionsSection
                emailAction={form.emailAction}
                webhookAction={form.webhookAction}
                onChangeEmail={(emailAction) =>
                  setForm((prev) => ({ ...prev, emailAction }))
                }
                onChangeWebhook={(webhookAction) =>
                  setForm((prev) => ({ ...prev, webhookAction }))
                }
                emailRecipientsError={validationErrors.email_recipients}
                emailExtractedErrors={
                  validationErrors.email_extracted_variables
                }
                webhookUrlError={validationErrors.webhook_url}
                webhookExtractedErrors={
                  validationErrors.webhook_extracted_variables
                }
              />

              {/* Submit Action Bar */}
              <div className="sticky bottom-2 z-20 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-500">
                    {mode === "mock" ? (
                      <span>Mock simulation ready</span>
                    ) : serverKeyConfigured === false ? (
                      <span className="text-rose-600">
                        Missing OMNIDIM_API_KEY
                      </span>
                    ) : (
                      <span>Confirmation required before dialing</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      requestState === "loading" ||
                      (mode === "live" && serverKeyConfigured === false)
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {requestState === "loading"
                        ? "Dispatching…"
                        : mode === "live"
                          ? "Review & Dispatch Call"
                          : "Preview & Run Mock Call"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* Right Column: Status + JSON Preview + Recent Dispatches */}
          <aside
            aria-label="Dispatch Results and Previews"
            className={`${
              sidePanelPreview
                ? compactTab === "form"
                  ? "hidden"
                  : "block"
                : "lg:col-span-5 lg:block"
            } space-y-4`}
          >
            {/* Status Panel (always visible on desktop right column) */}
            <div className={sidePanelPreview ? "hidden" : "hidden lg:block"}>
              <DispatchResultPanel
                requestState={requestState}
                mode={mode}
                response={latestResponse}
                error={latestError}
              />
            </div>

            {/* JSON Request/Response Preview */}
            <div
              className={
                sidePanelPreview
                  ? compactTab === "json"
                    ? "block"
                    : "hidden"
                  : `${compactTab === "json" ? "block" : "hidden"} lg:block`
              }
            >
              <JsonPreviewCard
                requestPayload={liveRequestPayload}
                response={latestResponse}
                error={latestError}
                activeTab={jsonTab}
                onTabChange={setJsonTab}
              />
            </div>

            {/* Recent Dispatches */}
            <div
              className={
                sidePanelPreview
                  ? compactTab === "history"
                    ? "block"
                    : "hidden"
                  : `${compactTab === "history" ? "block" : "hidden"} lg:block`
              }
            >
              <RecentDispatchesList
                items={history}
                selectedId={selectedHistoryId}
                onSelect={handleInspectHistoryItem}
                onClear={() => {
                  setHistory([]);
                  setSelectedHistoryId(null);
                }}
              />
            </div>
          </aside>
        </div>
      </main>

      <ConfirmDispatchModal
        open={confirmOpen}
        mode={mode}
        agentName={selectedAgent?.name ?? `Agent #${liveRequestPayload.agent_id}`}
        fromNumberLabel={
          selectedPhone
            ? `${selectedPhone.phone_number}${selectedPhone.label ? ` — ${selectedPhone.label}` : ""}`
            : undefined
        }
        payload={liveRequestPayload}
        submitting={requestState === "loading"}
        onConfirm={executeDispatch}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
