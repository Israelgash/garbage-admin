"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CustomerForm, { type CustomerFormValues } from "@/components/customers/CustomerForm";
import { ErrorAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActiveBadge } from "@/components/ui/StatusBadge";
import type { CustomerOptions, CustomerRow } from "@/lib/customerTypes";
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
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [areaId, setAreaId] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [refreshTick, setRefreshTick] = useState(0);
  const latestRequest = useRef(0);
  const text = STRINGS.customers;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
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
      },
      customer.id,
    );
    if (message) setActionError(message);
  }

  async function copyCustomerId(customer: CustomerRow) {
    if (!customer.customerCode) return;
    try {
      await navigator.clipboard.writeText(customer.customerCode);
      setCopiedId(customer.id);
      setTimeout(() => setCopiedId((cur) => (cur === customer.id ? null : cur)), 1500);
    } catch {
      // ignore clipboard failures
    }
  }

  async function generatePortalInvite(customer: CustomerRow) {
    setActionError("");
    try {
      const res = await fetch(`${API_ROUTES.customers}/${customer.id}/portal-invitation`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      const url = data.activationUrl || `${window.location.origin}${data.activationPath}`;
      await navigator.clipboard.writeText(url).catch(() => {});
      window.prompt("Portal activation link (copied to clipboard when possible). Share it securely with the customer:", url);
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    }
  }

  async function revokePortalInvite(customer: CustomerRow) {
    if (!window.confirm(`Revoke pending portal invitations for ${customer.name}?`)) return;
    setActionError("");
    try {
      const res = await fetch(`${API_ROUTES.customers}/${customer.id}/portal-invitation`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    }
  }

  async function setPortalStatus(customer: CustomerRow, status: "PENDING_ACTIVATION" | "SUSPENDED") {
    const label = status === "SUSPENDED" ? "suspend portal access" : "reset portal access";
    if (!window.confirm(`Are you sure you want to ${label} for ${customer.name}?`)) return;
    setActionError("");
    try {
      const res = await fetch(`${API_ROUTES.customers}/${customer.id}/portal-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setRefreshTick((t) => t + 1);
    } catch {
      setActionError(STRINGS.errors.network);
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={text.title}
        subtitle={!loading && !canEdit ? text.readOnly : undefined}
        actions={
          canEdit && (
            <Link
              href={`${ROUTES.customers}/import`}
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover transition-all"
            >
              {text.importCsv}
            </Link>
          )
        }
      />

      <Card>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label={text.searchLabel}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or number"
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

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          {text.loading}
        </div>
      )}
      <ErrorAlert message={loadError} />
      <ErrorAlert message={actionError} />
      {!loading && !loadError && customers.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {customers.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted">{text.count(customers.length)}</p>
          <Card>
            <DataTable>
              <TableHead>
                <tr>
                  <Th>{text.columnCustomerId}</Th>
                  <Th>{text.columnName}</Th>
                  <Th>{text.columnNumber}</Th>
                  <Th>{text.columnArea}</Th>
                  <Th>{text.columnPlan}</Th>
                  <Th>{text.columnStatus}</Th>
                  <Th className="text-right">{text.columnActions}</Th>
                </tr>
              </TableHead>
              <tbody>
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-surface-muted/40 transition-colors"
                  >
                    <Td className="font-mono text-xs text-muted">
                      <div className="flex items-center gap-2">
                        <span>{customer.customerCode ?? "—"}</span>
                        {customer.customerCode && (
                          <button
                            type="button"
                            onClick={() => void copyCustomerId(customer)}
                            className="text-primary hover:text-primary-hover hover:underline"
                          >
                            {copiedId === customer.id ? text.copied : text.copyId}
                          </button>
                        )}
                      </div>
                    </Td>
                    <Td className="font-medium text-foreground">{customer.name}</Td>
                    <Td className="font-mono text-xs text-muted">
                      {customer.whatsappNumber}
                    </Td>
                    <Td>{customer.area.name}</Td>
                    <Td>{customer.plan.name}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1.5">
                        <ActiveBadge
                          active={customer.isActive}
                          activeLabel={text.statusActive}
                          inactiveLabel={text.statusInactive}
                        />
                        {customer.optedOut && (
                          <Badge tone="danger">{text.optedOut}</Badge>
                        )}
                        {customer.portalStatus && (
                          <Badge tone={customer.portalStatus === "ACTIVE" ? "success" : customer.portalStatus === "PENDING_ACTIVATION" ? "warning" : "neutral"}>
                            {text.portalStatuses[customer.portalStatus] ?? customer.portalStatus}
                          </Badge>
                        )}
                      </div>
                    </Td>
                    <Td className="text-right">
                      <div className="flex flex-wrap gap-2 font-medium">
                        <Link
                          href={`${ROUTES.customers}/${customer.id}/statement`}
                          className="text-primary hover:text-primary-hover hover:underline"
                        >
                          {text.statement}
                        </Link>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditing(customer)}
                              className="text-primary hover:text-primary-hover hover:underline"
                            >
                              {text.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => void generatePortalInvite(customer)}
                              className="text-primary hover:text-primary-hover hover:underline"
                            >
                              Invite to portal
                            </button>
                            <button
                              type="button"
                              onClick={() => void revokePortalInvite(customer)}
                              className="text-muted hover:text-foreground hover:underline"
                            >
                              Revoke invite
                            </button>
                            <button
                              type="button"
                              onClick={() => void setPortalStatus(customer, "SUSPENDED")}
                              className="text-muted hover:text-foreground hover:underline"
                            >
                              Suspend portal
                            </button>
                            <button
                              type="button"
                              onClick={() => void setPortalStatus(customer, "PENDING_ACTIVATION")}
                              className="text-muted hover:text-foreground hover:underline"
                            >
                              Reset portal
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleActive(customer)}
                              className="text-muted hover:text-foreground hover:underline"
                            >
                              {customer.isActive ? text.deactivate : text.activate}
                            </button>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </Card>
        </div>
      )}

      {canEdit && options && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-foreground">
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
              onSubmit={(values) => saveCustomer(values)}
            />
          )}
        </Card>
      )}
    </div>
  );
}
