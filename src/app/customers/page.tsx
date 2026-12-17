"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import CustomerForm, { type CustomerFormValues } from "@/components/customers/CustomerForm";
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

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [areaId, setAreaId] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const latestRequest = useRef(0);
  const text = STRINGS.customers;

  // Wait a moment after typing stops before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // The page only talks to our own API, never to the database.
  const loadCustomers = useCallback(async () => {
    const requestId = ++latestRequest.current;
    const params = new URLSearchParams({ status });
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (areaId) params.set("areaId", areaId);
    try {
      const response = await fetch(API_ROUTES.customers + "?" + params.toString());
      const data = await response.json().catch(() => null);
      if (requestId !== latestRequest.current) return; // a newer search replaced this one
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
  }, [debouncedSearch, areaId, status]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    async function loadOptions() {
      try {
        const response = await fetch(API_ROUTES.customerOptions);
        const data = await response.json().catch(() => null);
        if (response.ok) setOptions(data);
        else setLoadError(data?.error ?? STRINGS.errors.server);
      } catch {
        setLoadError(STRINGS.errors.network);
      }
    }
    void loadOptions();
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
      await loadCustomers();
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

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <Link href={ROUTES.dashboard} className="underline">
          {STRINGS.nav[ROUTES.dashboard]}
        </Link>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          {text.searchLabel}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded border bg-transparent p-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          {text.areaFilter}
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            <option value="">{text.allAreas}</option>
            {options?.areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          {text.statusFilter}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="rounded border bg-transparent p-2"
          >
            {STATUS_FILTERS.map((value) => (
              <option key={value} value={value}>
                {text.statuses[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!loading && !canEdit && <p>{text.readOnly}</p>}
      {loading && <p>{text.loading}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {!loading && !loadError && customers.length === 0 && <p>{text.empty}</p>}

      {customers.length > 0 && (
        <div className="flex flex-col gap-2">
          <p>{text.count(customers.length)}</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="border-b p-2">{text.columnName}</th>
                  <th className="border-b p-2">{text.columnNumber}</th>
                  <th className="border-b p-2">{text.columnArea}</th>
                  <th className="border-b p-2">{text.columnPlan}</th>
                  <th className="border-b p-2">{text.columnStatus}</th>
                  <th className="border-b p-2">{text.columnActions}</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="border-b p-2">{customer.name}</td>
                    <td className="border-b p-2">{customer.whatsappNumber}</td>
                    <td className="border-b p-2">{customer.area.name}</td>
                    <td className="border-b p-2">{customer.plan.name}</td>
                    <td className="border-b p-2">
                      {customer.isActive ? text.statusActive : text.statusInactive}
                      {customer.optedOut && <span className="block text-sm">{text.optedOut}</span>}
                    </td>
                    <td className="border-b p-2">
                      <div className="flex gap-3">
                        <Link
                          href={`${ROUTES.customers}/${customer.id}/statement`}
                          className="underline"
                        >
                          {text.statement}
                        </Link>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditing(customer)}
                              className="underline"
                            >
                              {text.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(customer)}
                              className="underline"
                            >
                              {customer.isActive ? text.deactivate : text.activate}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {canEdit && options && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">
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
        </section>
      )}
    </main>
  );
}
