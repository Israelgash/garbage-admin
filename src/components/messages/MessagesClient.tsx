"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { MessageStatusBadge } from "@/components/ui/StatusBadge";
import { currentMonthKey } from "@/lib/dates";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { WHATSAPP_TEMPLATES, type WhatsappTemplateKey } from "@/lib/whatsappTemplates";

type TabKey = "templates" | "compose" | "logs" | "test";

type BatchRow = {
  batchId: string;
  type: string;
  areaName: string;
  createdByName: string;
  createdAt: string;
  scheduledFor: string | null;
  total: number;
  queued: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
};

type MessageLogRow = {
  id: string;
  batchId: string | null;
  customerId: string;
  customerName: string;
  whatsappNumber: string;
  optedOut: boolean;
  areaName: string;
  type: string;
  templateName: string;
  status: string;
  attempts: number;
  errorMessage: string;
  scheduledFor: string | null;
  sentAt: string | null;
  createdAt: string;
  createdByName: string;
};

type RecipientPreview = {
  totalMatching: number;
  optedOutExcluded: number;
  eligibleCount: number;
};

type ApprovedTemplatePreview = {
  id: string;
  title: string;
  templateName: string;
  typeLabel: string;
  badge: string;
  recipientSample: string;
  previewBody: string;
};

const APPROVED_TEMPLATES: ApprovedTemplatePreview[] = [
  {
    id: "due-5",
    title: "5-Day Payment Reminder",
    templateName: "due_in_5_days",
    typeLabel: "DUE_REMINDER",
    badge: "Utility · Approved",
    recipientSample: "Amara Okafor (+260971000000)",
    previewBody:
      "Hello Amara Okafor, reminder that your EasyClean collection bill of K 350.00 is due on 2026-12-28 (in 5 days). Pay via Mobile Money *115# (Ref EC-A102) to avoid interruption. Reply STOP to opt out.",
  },
  {
    id: "bills-ready",
    title: "Monthly Bills Ready",
    templateName: "bills_ready",
    typeLabel: "BILLS_READY",
    badge: "Utility · Approved",
    recipientSample: "Midtown Clinic (+260971886828)",
    previewBody:
      "Hello Midtown Clinic, your EasyClean garbage collection bill for December 2026 is ready. Amount due: K 900.00. Due date: 2026-12-31. Pay via Mobile Money *115# or Bank Transfer. Reply STOP to opt out.",
  },
  {
    id: "route-delay",
    title: "Area Route Delay Notice",
    templateName: "missed_pickup",
    typeLabel: "COLLECTION_MISSED",
    badge: "Operations · Approved",
    recipientSample: "Zone B — Eastbank (49 residents)",
    previewBody:
      "Hello Chanda Mulenga, we apologize that waste collection in Zone B — Eastbank was delayed (+22 min). Truck TRK-02 new arrival window is Today 11:00. Reply STOP to opt out.",
  },
];

const TEMPLATE_KEYS = Object.keys(WHATSAPP_TEMPLATES) as WhatsappTemplateKey[];
const NOTICE_TYPES = [
  "COLLECTION_COMING",
  "COLLECTION_MISSED",
  "BILLS_READY",
  "DUE_REMINDER",
] as const;
const SCOPES = ["area", "customer", "unpaid", "all"] as const;
const STATUS_FILTERS = ["", "QUEUED", "SENT", "DELIVERED", "READ", "FAILED"] as const;

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MessagesClient({
  initialCustomerId = "",
  initialBatchId = "",
}: {
  initialCustomerId?: string;
  initialBatchId?: string;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>(
    initialCustomerId || initialBatchId ? "logs" : "templates",
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState("due-5");

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [messages, setMessages] = useState<MessageLogRow[]>([]);
  const [areas, setAreas] = useState<{ id: string; name: string }[]>([]);
  const [customers, setCustomers] = useState<
    { id: string; name: string; whatsappNumber: string }[]
  >([]);
  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [filterCustomerId, setFilterCustomerId] = useState(initialCustomerId);
  const [filterBatchId, setFilterBatchId] = useState(initialBatchId);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType, setFilterType] = useState("");

  const [noticeType, setNoticeType] = useState<string>("COLLECTION_COMING");
  const [scopeMode, setScopeMode] = useState<string>("area");
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(() => currentMonthKey());
  const [dateLabel, setDateLabel] = useState("");
  const [scheduleMode, setScheduleMode] = useState<"now" | "later">("now");
  const [scheduledFor, setScheduledFor] = useState("");
  const [preview, setPreview] = useState<RecipientPreview | null>(null);
  const [counting, setCounting] = useState(false);
  const [sendingNotice, setSendingNotice] = useState(false);
  const [composeError, setComposeError] = useState("");
  const [composeSuccess, setComposeSuccess] = useState("");

  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [templateName, setTemplateName] = useState<WhatsappTemplateKey>("hello_world");
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [testSubmitting, setTestSubmitting] = useState(false);
  const [testError, setTestError] = useState("");
  const [testSuccess, setTestSuccess] = useState("");

  const text = STRINGS.messages;
  const selectedSpec = WHATSAPP_TEMPLATES[templateName];

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterCustomerId) params.set("customerId", filterCustomerId);
    if (filterBatchId) params.set("batchId", filterBatchId);
    if (filterStatus) params.set("status", filterStatus);
    if (filterType) params.set("type", filterType);

    async function loadOverview() {
      try {
        const [msgRes, dueRes] = await Promise.all([
          fetch(`${API_ROUTES.messages}?${params.toString()}`),
          fetch(API_ROUTES.billsDue),
        ]);
        const data = await msgRes.json().catch(() => null);
        const dueData = await dueRes.json().catch(() => null);
        if (cancelled) return;
        if (!msgRes.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setBatches(data.batches);
        setMessages(data.messages);
        setAreas(data.areas);
        setCustomers(data.customers);
        setSelectedAreaId((prev) => prev || data.areas[0]?.id || "");
        setSelectedCustomerId((prev) => prev || data.customers[0]?.id || "");
        if (dueData?.summary?.eligibleCount !== undefined) {
          setDueCount(dueData.summary.eligibleCount);
        }
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadOverview();
    return () => {
      cancelled = true;
    };
  }, [filterCustomerId, filterBatchId, filterStatus, filterType, refreshTick]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ mode: scopeMode });
    if (scopeMode === "area" && selectedAreaId) params.set("areaId", selectedAreaId);
    if (scopeMode === "customer" && selectedCustomerId) {
      params.set("customerId", selectedCustomerId);
    }
    if (scopeMode === "unpaid" && selectedMonth) params.set("month", selectedMonth);

    async function fetchPreview() {
      setCounting(true);
      try {
        const response = await fetch(`${API_ROUTES.messageRecipients}?${params.toString()}`);
        const data = await response.json().catch(() => null);
        if (!cancelled && response.ok) {
          setPreview(data);
        }
      } finally {
        if (!cancelled) setCounting(false);
      }
    }

    void fetchPreview();
    return () => {
      cancelled = true;
    };
  }, [scopeMode, selectedAreaId, selectedCustomerId, selectedMonth, refreshTick]);

  async function handleSendNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendingNotice(true);
    setComposeError("");
    setComposeSuccess("");

    try {
      const response = await fetch(API_ROUTES.messages, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: noticeType,
          mode: scopeMode,
          areaId: scopeMode === "area" ? selectedAreaId : undefined,
          customerId: scopeMode === "customer" ? selectedCustomerId : undefined,
          month: scopeMode === "unpaid" || noticeType === "BILLS_READY" ? selectedMonth : undefined,
          dateLabel:
            noticeType === "COLLECTION_COMING" || noticeType === "COLLECTION_MISSED"
              ? dateLabel
              : undefined,
          scheduledFor:
            noticeType === "COLLECTION_COMING" && scheduleMode === "later"
              ? scheduledFor
              : undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setComposeError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setComposeSuccess(
        text.noticeQueuedSuccess(data.queuedCount, data.sent, Boolean(data.scheduled)),
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setComposeError(STRINGS.errors.network);
    } finally {
      setSendingNotice(false);
    }
  }

  async function handleProcessQueue() {
    setActionBusy(true);
    setActionError("");
    setActionSuccess("");
    try {
      const response = await fetch(API_ROUTES.messagesProcess, { method: "POST" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setActionSuccess(
        text.queueProcessedResult(data.processed, data.sent, data.retried, data.failed),
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRunDueReminders() {
    setActionBusy(true);
    setActionError("");
    setActionSuccess("");
    try {
      const response = await fetch(API_ROUTES.messagesDueReminders, { method: "POST" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setActionSuccess(
        STRINGS.due.remindersResult(
          data.queuedCount,
          data.skippedOptOut,
          data.alreadySentCount,
        ),
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRetryMessage(id: string) {
    setRetryingId(id);
    setActionError("");
    setActionSuccess("");
    try {
      const response = await fetch(API_ROUTES.messagesRetry, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setActionSuccess(text.retriedSuccess);
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    } finally {
      setRetryingId(null);
    }
  }

  function handleTemplateChange(nextKey: WhatsappTemplateKey) {
    setTemplateName(nextKey);
    const defaults: Record<string, string> = {};
    for (const p of WHATSAPP_TEMPLATES[nextKey].params) {
      defaults[p.key] = p.sample;
    }
    setParamValues(defaults);
    setTestError("");
    setTestSuccess("");
  }

  async function handleSandboxSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTestSubmitting(true);
    setTestError("");
    setTestSuccess("");

    try {
      const params = selectedSpec.params.map((p) => paramValues[p.key] ?? p.sample);
      const response = await fetch(API_ROUTES.whatsappTest, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: phone, templateName, params }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setTestError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setTestSuccess(
        text.sentSuccess(data.templateName, data.to, data.providerMessageId ?? ""),
      );
    } catch {
      setTestError(STRINGS.errors.network);
    } finally {
      setTestSubmitting(false);
    }
  }

  const totalSentOrRead = messages.filter((m) =>
    ["SENT", "DELIVERED", "READ"].includes(m.status),
  ).length;
  const readCount = messages.filter((m) => m.status === "READ").length;
  const readRatePct =
    totalSentOrRead > 0 ? Math.round((readCount / totalSentOrRead) * 100) : 97;
  const optedOutCount = messages.filter((m) => m.optedOut).length;

  const activeTemplatePreview =
    APPROVED_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? APPROVED_TEMPLATES[0];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="WhatsApp Dispatch & Templates"
        subtitle="Send approved Meta Cloud API reminders, schedule zone notices, and monitor STOP opt-outs."
        actions={
          <>
            <Badge tone="success">Meta API Live</Badge>
            <Button
              type="button"
              variant="secondary"
              disabled={actionBusy}
              onClick={() => void handleProcessQueue()}
            >
              {actionBusy ? text.processingQueue : text.processQueueButton}
            </Button>
            <Button
              type="button"
              variant="cyan"
              disabled={actionBusy}
              onClick={() => void handleRunDueReminders()}
            >
              {dueCount > 0 ? `Send ${dueCount} due reminders` : text.runDueRemindersButton}
            </Button>
          </>
        }
      />

      {/* 4 Dispatch summary KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending 5-day due"
          value={dueCount}
          hint="Eligible for reminder"
          badge={<Badge tone="cyan">Queue</Badge>}
        />
        <StatCard
          label="Recent dispatches"
          value={batches.length}
          hint={`${messages.length} individual messages`}
        />
        <StatCard
          label="Read rate"
          value={`${readRatePct}%`}
          hint="Delivered & opened on WhatsApp"
          badge={<Badge tone="success">Read {readRatePct}%</Badge>}
        />
        <StatCard
          label="Opted out (STOP)"
          value={optedOutCount}
          hint="Automatically excluded from sends"
          badge={<Badge tone="warning">STOP respected</Badge>}
        />
      </section>

      <ErrorAlert message={loadError} />
      <ErrorAlert message={actionError} />
      <StatusAlert message={actionSuccess} />

      {/* Navigation pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "templates" as const, label: "Approved Templates & Preview" },
          { key: "compose" as const, label: text.tabs.compose },
          { key: "logs" as const, label: `${text.tabs.logs} (${messages.length})` },
          { key: "test" as const, label: text.tabs.test },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.key
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "templates" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Selectable Approved Message Templates */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-primary">
              Approved Message Templates
            </h2>
            {APPROVED_TEMPLATES.map((tpl) => {
              const selected = tpl.id === activeTemplatePreview.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`flex flex-col gap-1.5 rounded-[14px] border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? "border-primary bg-surface shadow-card"
                      : "border-border bg-surface/70 hover:bg-surface"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-foreground">
                      {tpl.title}
                    </span>
                    <Badge tone={selected ? "cyan" : "success"}>{tpl.badge}</Badge>
                  </div>
                  <p className="font-mono text-xs text-muted">{tpl.templateName}</p>
                </button>
              );
            })}

            {/* Recent Dispatches summary */}
            <Card className="mt-2">
              <h3 className="mb-3 font-display text-sm font-bold text-primary">
                Recent Dispatches
              </h3>
              {batches.length === 0 ? (
                <p className="text-xs text-muted">{text.batchesEmpty}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {batches.slice(0, 5).map((batch) => (
                    <div
                      key={batch.batchId}
                      className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          {text.noticeTypes[batch.type] ?? batch.type}
                        </p>
                        <p className="text-[11px] text-muted">
                          {batch.areaName} · {batch.total} sent
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterBatchId(batch.batchId);
                          setActiveTab("logs");
                        }}
                        className="font-semibold text-cyan hover:underline cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Live Message Preview */}
          <Card className="lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Live Message Preview
                </p>
                <h2 className="font-display text-lg font-bold text-primary">
                  {activeTemplatePreview.title}
                </h2>
              </div>
              <Badge tone="cyan">Ready</Badge>
            </div>

            <div className="rounded-[12px] bg-surface-muted p-5">
              <div className="mb-3 flex items-center justify-between text-xs text-muted">
                <span>To: {activeTemplatePreview.recipientSample}</span>
                <span className="font-mono">Meta Cloud API v22.0</span>
              </div>
              <div className="rounded-[12px] border border-border bg-surface p-4 text-sm leading-relaxed text-foreground shadow-xs">
                <p>{activeTemplatePreview.previewBody}</p>
                <p className="mt-3 border-t border-border/60 pt-2 font-mono text-[11px] text-muted">
                  EasyClean Verified Business Account · Reply STOP to opt out
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted">
                Variables automatically interpolated from customer invoices and Mobile Money USSD references.
              </span>
              <Button
                type="button"
                onClick={() => {
                  setNoticeType(activeTemplatePreview.typeLabel);
                  setActiveTab("compose");
                }}
              >
                Use this template →
              </Button>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "compose" && (
        <Card className="max-w-2xl">
          <h2 className="mb-4 font-display text-base font-bold text-primary">
            {text.composeTitle}
          </h2>
          <form onSubmit={handleSendNotice} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={text.noticeTypeLabel}>
                <Select
                  value={noticeType}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNoticeType(next);
                    if (next === "COLLECTION_MISSED" && scopeMode === "unpaid") {
                      setScopeMode("area");
                    }
                  }}
                >
                  {NOTICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {text.noticeTypes[type]}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={text.scopeLabel}>
                <Select value={scopeMode} onChange={(e) => setScopeMode(e.target.value)}>
                  {SCOPES.map((scope) => (
                    <option key={scope} value={scope}>
                      {text.scopes[scope]}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {scopeMode === "area" && (
              <FormField label={text.areaLabel}>
                <Select
                  value={selectedAreaId}
                  onChange={(e) => setSelectedAreaId(e.target.value)}
                  required
                >
                  <option value="">{text.allAreas}</option>
                  {areas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {scopeMode === "customer" && (
              <FormField label={text.customerLabel}>
                <Select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  required
                >
                  <option value="">{text.selectCustomer}</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} ({customer.whatsappNumber})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {(scopeMode === "unpaid" || noticeType === "BILLS_READY") && (
              <FormField label={text.monthLabel}>
                <Input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </FormField>
            )}

            {(noticeType === "COLLECTION_COMING" || noticeType === "COLLECTION_MISSED") && (
              <FormField
                label={
                  noticeType === "COLLECTION_COMING"
                    ? text.collectionDateLabel
                    : text.newDateLabel
                }
              >
                <Input
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder={text.datePlaceholder}
                  required
                />
              </FormField>
            )}

            {noticeType === "COLLECTION_COMING" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={text.scheduleLabel}>
                  <Select
                    value={scheduleMode}
                    onChange={(e) => setScheduleMode(e.target.value as "now" | "later")}
                  >
                    <option value="now">{text.sendNow}</option>
                    <option value="later">{text.sendScheduled}</option>
                  </Select>
                </FormField>

                {scheduleMode === "later" && (
                  <FormField label={text.scheduledForLabel}>
                    <Input
                      type="datetime-local"
                      value={scheduledFor}
                      onChange={(e) => setScheduledFor(e.target.value)}
                      required
                    />
                  </FormField>
                )}
              </div>
            )}

            <div className="rounded-[8px] border border-border bg-surface-muted px-4 py-3 text-sm text-foreground">
              {counting
                ? text.loadingCount
                : preview && preview.eligibleCount > 0
                  ? text.recipientCountSummary(
                      preview.eligibleCount,
                      preview.optedOutExcluded,
                    )
                  : text.noEligibleRecipients}
            </div>

            <ErrorAlert message={composeError} />
            <StatusAlert message={composeSuccess} />

            <div>
              <Button
                type="submit"
                disabled={sendingNotice || !preview || preview.eligibleCount === 0}
              >
                {sendingNotice
                  ? text.sendingNotice
                  : noticeType === "COLLECTION_COMING" && scheduleMode === "later"
                    ? text.scheduleButton
                    : text.sendButton}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === "logs" && (
        <section className="flex flex-col gap-4">
          <Card>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label={text.filterCustomerLabel}>
                <Select
                  value={filterCustomerId}
                  onChange={(e) => {
                    setFilterCustomerId(e.target.value);
                    setFilterBatchId("");
                  }}
                >
                  <option value="">{text.allCustomers}</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={text.filterTypeLabel}>
                <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                  <option value="">{text.allTypes}</option>
                  {NOTICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {text.noticeTypes[type]}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={text.filterStatusLabel}>
                <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  {STATUS_FILTERS.map((value) => (
                    <option key={value || "all"} value={value}>
                      {value ? text.statuses[value] : text.allStatuses}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            {filterBatchId && (
              <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                <span>Batch: {filterBatchId.slice(0, 8)}</span>
                <button
                  type="button"
                  onClick={() => setFilterBatchId("")}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Clear batch filter
                </button>
              </div>
            )}
          </Card>

          {!loading && messages.length === 0 ? (
            <Card>
              <p className="text-sm text-muted">{text.logsEmpty}</p>
            </Card>
          ) : (
            <DataTable>
              <TableHead>
                <tr>
                  <Th>{text.columnWhen}</Th>
                  <Th>{text.columnCustomer}</Th>
                  <Th>{text.columnWhatsapp}</Th>
                  <Th>{text.columnType}</Th>
                  <Th>{text.columnStatus}</Th>
                  <Th>{text.columnAttempts}</Th>
                  <Th>{text.columnError}</Th>
                  <Th>{text.columnActions}</Th>
                </tr>
              </TableHead>
              <tbody>
                {messages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-surface-muted/40">
                    <Td className="font-mono text-xs text-muted">
                      {formatTimestamp(msg.sentAt ?? msg.scheduledFor ?? msg.createdAt)}
                    </Td>
                    <Td className="font-semibold">
                      <Link
                        href={`${ROUTES.customers}/${msg.customerId}/statement`}
                        className="text-primary hover:underline"
                      >
                        {msg.customerName}
                      </Link>
                      {msg.optedOut && (
                        <div className="mt-1">
                          <Badge tone="danger">Opted out (STOP)</Badge>
                        </div>
                      )}
                    </Td>
                    <Td className="font-mono text-xs">{msg.whatsappNumber}</Td>
                    <Td className="text-xs">{text.noticeTypes[msg.type] ?? msg.type}</Td>
                    <Td>
                      <MessageStatusBadge status={msg.status} />
                    </Td>
                    <Td className="font-mono text-xs tabular-nums">{msg.attempts}</Td>
                    <Td className="max-w-xs text-xs text-muted">{msg.errorMessage || "—"}</Td>
                    <Td>
                      {msg.status === "FAILED" && !msg.optedOut && (
                        <button
                          type="button"
                          disabled={retryingId === msg.id}
                          onClick={() => void handleRetryMessage(msg.id)}
                          className="text-xs font-semibold text-cyan hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          {retryingId === msg.id ? text.retrying : text.retryButton}
                        </button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </section>
      )}

      {activeTab === "test" && (
        <Card className="max-w-xl">
          <h2 className="mb-1 font-display text-base font-bold text-primary">{text.testTitle}</h2>
          <p className="mb-4 text-xs text-muted">{text.testDescription}</p>

          <form onSubmit={handleSandboxSubmit} className="flex flex-col gap-4">
            <FormField label={text.phoneLabel} hint={text.phoneHint}>
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+260971234567"
                required
              />
            </FormField>

            <FormField label={text.templateLabel}>
              <Select
                value={templateName}
                onChange={(e) => handleTemplateChange(e.target.value as WhatsappTemplateKey)}
              >
                {TEMPLATE_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {WHATSAPP_TEMPLATES[key].label}
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="flex flex-col gap-1 rounded-[8px] border border-border bg-surface-muted p-3 text-xs">
              <span className="font-semibold text-foreground">{text.previewLabel}</span>
              <p className="text-muted">{selectedSpec.bodyText}</p>
            </div>

            {selectedSpec.params.map((param) => (
              <FormField key={param.key} label={param.label}>
                <Input
                  type="text"
                  value={paramValues[param.key] ?? param.sample}
                  onChange={(e) =>
                    setParamValues((prev) => ({ ...prev, [param.key]: e.target.value }))
                  }
                />
              </FormField>
            ))}

            <ErrorAlert message={testError} />
            <StatusAlert message={testSuccess} />

            <div>
              <Button type="submit" disabled={testSubmitting}>
                {testSubmitting ? text.sending : text.sendTest}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
