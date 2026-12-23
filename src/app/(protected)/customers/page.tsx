"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CustomerForm, { type CustomerFormValues } from "@/components/customers/CustomerForm";
import { ErrorAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button, buttonClassName, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActiveBadge, BillStatusBadge } from "@/components/ui/StatusBadge";
import type { CustomerOptions, CustomerRow } from "@/lib/customerTypes";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

const STATUS_FILTERS = ["active", "inactive", "all"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [options, setOptions] = useState<CustomerOptions | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [areaId, setAreaId] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [refreshTick, setRefreshTick] = useState(0);
  const latestRequest = useRef(0);
  const text = STRINGS.customers;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    const params = new URLSearchParams({ status });
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (areaId) params.set("areaId", areaId);

    async function loadCustomers() {
      try {
        const response = await fetch(API_ROUTES.customers + "?" + params.toString());
        const data = await response.json().catch(() => null);
        if (requestId !== latestRequest.current) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setCustomers(data.customers);
        setCanEdit(data.canEdit);
        if (data.customers.length > 0) {
          setSelectedId((prev) =>
            prev && data.customers.some((c: CustomerRow) => c.id === prev)
              ? prev
              : data.customers[0].id,
          );
        }
        setLoadError("");
      } catch {
        if (requestId === latestRequest.current) setLoadError(STRINGS.errors.network);
      } finally {
        if (requestId === latestRequest.current) setLoading(false);
      }
    }

    void loadCustomers();
  }, [debouncedSearch, areaId, status, refreshTick]);

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const response = await fetch(API_ROUTES.customerOptions);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (response.ok) setOptions(data);
        else setLoadError(data?.error ?? STRINGS.errors.server);
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveCustomer(values: CustomerFormValues, id?: string): Promise<string | null> {
    try {
      const response = await fetch(id ? API_ROUTES.customers + "/" + id : API_ROUTES.customers, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return data?.error ?? STRINGS.errors.server;
      setRefreshTick((t) => t + 1);
      return null;
    } catch {
      return STRINGS.errors.network;
    }
  }

  async function toggleActive(customer: CustomerRow) {
    setActionError("");
    const message = await saveCustomer(
      {
        name: customer.name,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
        areaId: customer.areaId,
        planId: customer.planId,
        isActive: !customer.isActive,
        optedOut: customer.optedOut,
      },
      customer.id,
    );
    if (message) setActionError(message);
  }

  const filteredCustomers = planFilter
    ? customers.filter((c) =>
        planFilter === "Household"
          ? c.plan.name.toLowerCase().includes("household")
          : !c.plan.name.toLowerCase().includes("household"),
      )
    : customers;

  const activeCount = customers.filter((c) => c.isActive).length;
  const householdCount = customers.filter((c) =>
    c.plan.name.toLowerCase().includes("household"),
  ).length;
  const businessCount = customers.length - householdCount;
  const optInRate =
    customers.length > 0
      ? ((customers.filter((c) => !c.optedOut).length / customers.length) * 100).toFixed(1)
      : "0.0";

  const selected =
    filteredCustomers.find((c) => c.id === selectedId) ?? filteredCustomers[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Customers Directory"
        subtitle={
          !loading && !canEdit
            ? text.readOnly
            : "Manage household and commercial waste accounts, plans, and WhatsApp preferences."
        }
        actions={
          canEdit && (
            <>
              <Link href={`${ROUTES.customers}/import`} className={buttonClassName("secondary")}>
                {text.importCsv}
              </Link>
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setShowAddForm((s) => !s);
                }}
              >
                {showAddForm ? "Close form" : text.add}
              </Button>
            </>
          )
        }
      />

      {/* 4 KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total active accounts"
          value={activeCount}
          hint={`${customers.length} matching filter`}
        />
        <StatCard
          label="Household plans"
          value={householdCount}
          hint="K 350.00 / mo"
        />
        <StatCard
          label="Business & clinic plans"
          value={businessCount}
          hint="K 900 – K 2,400 / mo"
        />
        <StatCard
          label="WhatsApp opt-in rate"
          value={`${optInRate}%`}
          hint="Subscribed to notices"
          badge={<Badge tone="cyan">Opt-in</Badge>}
        />
      </section>

      {/* Filter bar */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-4">
          <FormField label={text.searchLabel}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or +260..."
            />
          </FormField>
          <FormField label={text.areaFilter}>
            <Select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">{text.allAreas}</option>
              {options?.areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Plan">
            <Select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
              <option value="">All plans</option>
              <option value="Household">Household</option>
              <option value="Business">Business & clinic</option>
            </Select>
          </FormField>
          <FormField label={text.statusFilter}>
            <Select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
              {STATUS_FILTERS.map((value) => (
                <option key={value} value={value}>
                  {text.statuses[value]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      {canEdit && options && (showAddForm || editing) && (
        <Card>
          <h2 className="mb-4 font-display text-base font-bold text-primary">
            {editing ? text.editTitle : text.addTitle}
          </h2>
          {editing ? (
            <CustomerForm
              key={editing.id}
              options={options}
              initial={{
                name: editing.name,
                whatsappNumber: editing.whatsappNumber,
                address: editing.address,
                areaId: editing.areaId,
                planId: editing.planId,
                isActive: editing.isActive,
                optedOut: editing.optedOut,
              }}
              submitLabel={text.save}
              onSubmit={async (values) => {
                const message = await saveCustomer(values, editing.id);
                if (!message) setEditing(null);
                return message;
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <CustomerForm
              options={options}
              submitLabel={text.add}
              onSubmit={async (values) => {
                const message = await saveCustomer(values);
                if (!message) setShowAddForm(false);
                return message;
              }}
              onCancel={() => setShowAddForm(false)}
            />
          )}
        </Card>
      )}

      {loading && <p className="text-sm text-muted">{text.loading}</p>}
      <ErrorAlert message={loadError} />
      <ErrorAlert message={actionError} />

      {!loading && !loadError && filteredCustomers.length === 0 && (
        <Card>
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {filteredCustomers.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Table */}
          <div className="lg:col-span-8">
            <DataTable>
              <TableHead>
                <tr>
                  <Th>{text.columnName}</Th>
                  <Th>{text.columnNumber}</Th>
                  <Th>{text.columnArea}</Th>
                  <Th>{text.columnPlan}</Th>
                  <Th>{text.columnStatus}</Th>
                  <Th>{text.columnActions}</Th>
                </tr>
              </TableHead>
              <tbody>
                {filteredCustomers.map((customer) => {
                  const isSelected = selected?.id === customer.id;
                  return (
                    <tr
                      key={customer.id}
                      onClick={() => setSelectedId(customer.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-surface-muted" : "hover:bg-surface-muted/40"
                      }`}
                    >
                      <Td>
                        <p className="font-semibold text-foreground">{customer.name}</p>
                        <p className="text-xs text-muted">{customer.address}</p>
                      </Td>
                      <Td className="font-mono text-xs text-foreground">
                        {customer.whatsappNumber}
                      </Td>
                      <Td className="text-xs text-muted">
                        {customer.area.zoneCode ?? customer.area.name}
                      </Td>
                      <Td className="text-xs font-medium text-foreground">
                        {customer.plan.name}
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          <ActiveBadge
                            active={customer.isActive}
                            activeLabel={text.statusActive}
                            inactiveLabel={text.statusInactive}
                          />
                          {customer.optedOut && <Badge tone="danger">Opted out</Badge>}
                        </div>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                          <Link
                            href={`${ROUTES.customers}/${customer.id}/statement`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-primary hover:underline"
                          >
                            {text.statement}
                          </Link>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowAddForm(false);
                                setEditing(customer);
                              }}
                              className="text-cyan hover:underline"
                            >
                              {text.edit}
                            </button>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
          </div>

          {/* Customer Detail Inspector */}
          {selected && (
            <aside className="lg:col-span-4 lg:sticky lg:top-20 lg:self-start">
              <Card className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Customer Detail Inspector
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-primary">
                      {selected.name}
                    </h2>
                    <p className="text-xs text-muted">{selected.address}</p>
                  </div>
                  <ActiveBadge
                    active={selected.isActive}
                    activeLabel={text.statusActive}
                    inactiveLabel={text.statusInactive}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-[10px] bg-surface-muted p-3 text-xs">
                  <div>
                    <p className="text-muted">Monthly rate</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-primary tabular-nums">
                      {selected.plan.monthlyRate
                        ? formatMoney(selected.plan.monthlyRate)
                        : selected.plan.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Plan tier</p>
                    <p className="mt-0.5 font-semibold text-foreground">{selected.plan.name}</p>
                  </div>
                  <div>
                    <p className="text-muted">Collection schedule</p>
                    <p className="mt-0.5 font-semibold text-foreground">
                      {selected.area.pickupWindow ||
                        (selected.area.collectionDay
                          ? STRINGS.weekdays[selected.area.collectionDay]
                          : selected.area.name)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">WhatsApp opt-in</p>
                    <div className="mt-0.5">
                      <Badge tone={selected.optedOut ? "danger" : "cyan"}>
                        {selected.optedOut ? "Opted out (STOP)" : "Subscribed"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 rounded-[10px] border border-border p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">WhatsApp number</span>
                    <span className="font-mono font-semibold text-foreground">
                      {selected.whatsappNumber}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Assigned truck</span>
                    <span className="font-semibold text-foreground">
                      {selected.area.trucks?.[0]
                        ? `${selected.area.trucks[0].code} · ${selected.area.trucks[0].driverName}`
                        : "Unassigned"}
                    </span>
                  </div>
                  {selected.bills?.[0] && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-muted">Latest bill</span>
                      <BillStatusBadge status={selected.bills[0].status} />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <Link
                    href={`${ROUTES.messages}?customerId=${selected.id}`}
                    className={buttonClassName("cyan", "w-full")}
                  >
                    Send WhatsApp notice
                  </Link>
                  {canEdit && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setShowAddForm(false);
                        setEditing(selected);
                      }}
                      className="w-full"
                    >
                      Edit rate plan or bins
                    </Button>
                  )}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <Link
                      href={`${ROUTES.customers}/${selected.id}/statement`}
                      className="font-semibold text-primary hover:underline"
                    >
                      View full statement →
                    </Link>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => void toggleActive(selected)}
                        className="font-semibold text-muted hover:text-danger hover:underline cursor-pointer"
                      >
                        {selected.isActive ? text.deactivate : text.activate}
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
