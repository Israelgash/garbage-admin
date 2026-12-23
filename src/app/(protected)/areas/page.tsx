"use client";

import { useEffect, useState } from "react";
import AreaForm, { type AreaFormValues } from "@/components/areas/AreaForm";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { TruckStatusBadge } from "@/components/ui/StatusBadge";
import { formatMoneyWhole } from "@/lib/money";
import { API_ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type StopRow = {
  id: string;
  sequence: number;
  label: string;
  street: string;
  timeWindow: string;
  loadKg: number;
  status: "COLLECTED" | "NEXT_STOP" | "QUEUED";
};

type TruckDto = {
  id: string;
  code: string;
  driverName: string;
  plateNumber: string;
  capacityPct: number;
  status: "ON_TRACK" | "DELAYED" | "COMPLETED";
  etaLabel: string;
  distanceKm: number;
  fuelSavedZmw: number;
  optimized: boolean;
  areaId: string;
  areaName: string;
  zoneCode: string;
  pickupWindow: string;
  stopsDone: number;
  stopsTotal: number;
  stops: StopRow[];
};

type FleetResponse = {
  areas: {
    id: string;
    name: string;
    zoneCode: string;
    pickupWindow: string;
    collectionDay: string;
  }[];
  summary: {
    activeTrucks: number;
    totalTrucks: number;
    stopsCompleted: number;
    stopsTotal: number;
    totalDistanceKm: number;
    baselineDistanceKm: number;
    distanceReductionPct: number;
    totalFuelSavedZmw: number;
  };
  trucks: TruckDto[];
  suggestions: {
    id: string;
    title: string;
    description: string;
    savingsZmw: number;
    applied: boolean;
  }[];
};

function StopStatusPill({ status }: { status: StopRow["status"] }) {
  if (status === "COLLECTED") return <Badge tone="success">Collected</Badge>;
  if (status === "NEXT_STOP") return <Badge tone="cyan">Next stop</Badge>;
  return <Badge tone="neutral">Queued</Badge>;
}

export default function AreasPage() {
  const [fleet, setFleet] = useState<FleetResponse | null>(null);
  const [zoneFilter, setZoneFilter] = useState("");
  const [selectedTruckCode, setSelectedTruckCode] = useState("TRK-01");
  const [showBaseline, setShowBaseline] = useState(false);
  const [showManageZones, setShowManageZones] = useState(false);
  const [editingArea, setEditingArea] = useState<{
    id: string;
    name: string;
    collectionDay: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (zoneFilter) params.set("areaId", zoneFilter);

    async function loadFleet() {
      try {
        const res = await fetch(`${API_ROUTES.fleet}?${params.toString()}`);
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          setError(json?.error ?? STRINGS.errors.server);
          return;
        }
        setFleet(json);
        if (json.trucks.length > 0 && !json.trucks.some((t: TruckDto) => t.code === selectedTruckCode)) {
          setSelectedTruckCode(json.trucks[0].code);
        }
        setError("");
      } catch {
        if (!cancelled) setError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadFleet();
    return () => {
      cancelled = true;
    };
  }, [zoneFilter, refreshTick, selectedTruckCode]);

  async function handleAutoOptimize() {
    setOptimizing(true);
    setError("");
    setStatusMsg("");
    try {
      const res = await fetch(API_ROUTES.fleetOptimize, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? STRINGS.errors.server);
        return;
      }
      setFleet(json);
      setStatusMsg(
        `Routes auto-optimized: ${json.summary.totalDistanceKm.toFixed(1)} km total (-${json.summary.distanceReductionPct.toFixed(1)}%) · Saved ${formatMoneyWhole(json.summary.totalFuelSavedZmw)}.`,
      );
    } catch {
      setError(STRINGS.errors.network);
    } finally {
      setOptimizing(false);
    }
  }

  async function saveArea(values: AreaFormValues, id?: string): Promise<string | null> {
    try {
      const res = await fetch(id ? `${API_ROUTES.areas}/${id}` : API_ROUTES.areas, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return json?.error ?? STRINGS.errors.server;
      setRefreshTick((t) => t + 1);
      return null;
    } catch {
      return STRINGS.errors.network;
    }
  }

  const activeTruck =
    fleet?.trucks.find((t) => t.code === selectedTruckCode) ?? fleet?.trucks[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Route Optimization & Fleet Map"
        subtitle="Monitor live municipal zones, truck capacities, and sequence stops to cut fuel costs."
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowManageZones((s) => !s)}
            >
              {showManageZones ? "Hide zone setup" : "Manage zones"}
            </Button>
            <Button
              type="button"
              disabled={optimizing}
              onClick={() => void handleAutoOptimize()}
            >
              {optimizing ? "Optimizing routes..." : "Auto-optimize routes"}
            </Button>
          </>
        }
      />

      {/* Zone filter chips */}
      {fleet && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setZoneFilter("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              zoneFilter === ""
                ? "bg-primary text-primary-foreground"
                : "bg-surface border border-border text-muted hover:text-foreground"
            }`}
          >
            All zones
          </button>
          {fleet.areas.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => setZoneFilter(area.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                zoneFilter === area.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface border border-border text-muted hover:text-foreground"
              }`}
            >
              {area.name}
            </button>
          ))}
        </div>
      )}

      <ErrorAlert message={error} />
      <StatusAlert message={statusMsg} />
      {loading && <p className="text-sm text-muted">Loading fleet & routes...</p>}

      {fleet && (
        <>
          {/* 4 KPI cards */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Active fleet"
              value={`${fleet.summary.activeTrucks} / ${fleet.summary.totalTrucks} trucks`}
              hint="All vehicles reporting GPS"
              badge={<Badge tone="success">Online</Badge>}
            />
            <StatCard
              label="Stops completed"
              value={`${fleet.summary.stopsCompleted} / ${fleet.summary.stopsTotal}`}
              hint="Today's collection run"
            />
            <StatCard
              label="Optimized distance"
              value={`${fleet.summary.totalDistanceKm.toFixed(1)} km`}
              hint={`Baseline: ${fleet.summary.baselineDistanceKm.toFixed(1)} km`}
            />
            <StatCard
              label="Fuel & time saved"
              value={formatMoneyWhole(fleet.summary.totalFuelSavedZmw)}
              hint={`-${fleet.summary.distanceReductionPct.toFixed(1)}% route distance`}
              badge={<Badge tone="cyan">-{fleet.summary.distanceReductionPct.toFixed(1)}%</Badge>}
            />
          </section>

          {/* Interactive Map + Active Vehicles / Suggestions */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-primary">
                    Interactive Live Municipal Route Map
                  </h2>
                  <p className="text-xs text-muted">
                    Click a truck marker (T1, T2, T3) to inspect its stop sequence
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={showBaseline}
                    onChange={(e) => setShowBaseline(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  Show baseline path
                </label>
              </div>

              <div className="overflow-hidden rounded-[12px] border border-border bg-surface-muted">
                <svg
                  viewBox="0 0 720 380"
                  className="h-auto w-full"
                  role="img"
                  aria-label="EasyClean Municipal Route Map"
                >
                  {/* Grid & Zone regions */}
                  <rect x="0" y="0" width="720" height="380" fill="#eef4fa" />
                  <path
                    d="M0 190 H720 M240 0 V380 M480 0 V380"
                    stroke="#dce6f2"
                    strokeWidth="1.5"
                  />

                  {/* Zone A - Midtown */}
                  <rect
                    x="30"
                    y="30"
                    width="200"
                    height="150"
                    rx="14"
                    fill="#ffffff"
                    stroke="#002b6b"
                    strokeOpacity="0.25"
                    strokeWidth="2"
                  />
                  <text x="46" y="55" fill="#002b6b" fontSize="13" fontWeight="700">
                    Zone A — Midtown
                  </text>

                  {/* Zone B - Eastbank */}
                  <rect
                    x="460"
                    y="36"
                    width="230"
                    height="165"
                    rx="14"
                    fill="#ffffff"
                    stroke={
                      fleet.trucks.find((t) => t.code === "TRK-02")?.status === "DELAYED"
                        ? "#8a5300"
                        : "#006974"
                    }
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                  <text x="478" y="62" fill="#002b6b" fontSize="13" fontWeight="700">
                    Zone B — Eastbank
                  </text>

                  {/* Zone C - Industrial */}
                  <rect
                    x="220"
                    y="225"
                    width="270"
                    height="130"
                    rx="14"
                    fill="#ffffff"
                    stroke="#0b5cad"
                    strokeOpacity="0.3"
                    strokeWidth="2"
                  />
                  <text x="238" y="250" fill="#002b6b" fontSize="13" fontWeight="700">
                    Zone C — Industrial
                  </text>

                  {/* Baseline unoptimized dashed paths */}
                  {showBaseline && (
                    <g fill="none" stroke="#8a5300" strokeWidth="2" strokeDasharray="6 6" opacity="0.7">
                      <path d="M355 185 L90 140 L195 75 L70 85 L355 185" />
                      <path d="M355 185 L640 90 L500 165 L655 170 L355 185" />
                      <path d="M355 185 L450 325 L260 280 L430 250 L355 185" />
                    </g>
                  )}

                  {/* Active Optimized Routes */}
                  <path
                    d="M355 185 L180 120 L110 85 L75 135 L355 185"
                    fill="none"
                    stroke="#002b6b"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M355 185 L515 110 L620 95 L645 155 L355 185"
                    fill="none"
                    stroke={
                      fleet.trucks.find((t) => t.code === "TRK-02")?.status === "DELAYED"
                        ? "#8a5300"
                        : "#006974"
                    }
                    strokeWidth="3.5"
                    strokeDasharray={
                      fleet.trucks.find((t) => t.code === "TRK-02")?.status === "DELAYED"
                        ? "8 4"
                        : undefined
                    }
                    strokeLinecap="round"
                  />
                  <path
                    d="M355 185 L270 285 L355 325 L450 285 L355 185"
                    fill="none"
                    stroke="#0b5cad"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Main Depot */}
                  <g transform="translate(355, 185)">
                    <circle r="16" fill="#002b6b" />
                    <text
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="700"
                    >
                      DEPOT
                    </text>
                  </g>

                  {/* Clickable Truck Markers */}
                  {[
                    { code: "TRK-01", short: "T1", x: 118, y: 95 },
                    { code: "TRK-02", short: "T2", x: 608, y: 115 },
                    { code: "TRK-03", short: "T3", x: 355, y: 315 },
                  ].map((marker) => {
                    const truck = fleet.trucks.find((t) => t.code === marker.code);
                    if (!truck) return null;
                    const isSelected = activeTruck?.code === marker.code;
                    const fill =
                      truck.status === "DELAYED"
                        ? "#8a5300"
                        : isSelected
                          ? "#006974"
                          : "#002b6b";
                    return (
                      <g
                        key={marker.code}
                        transform={`translate(${marker.x}, ${marker.y})`}
                        onClick={() => setSelectedTruckCode(marker.code)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={isSelected ? 22 : 18}
                          fill={fill}
                          stroke="#ffffff"
                          strokeWidth="3"
                        />
                        <text
                          y="4"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {marker.short}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </Card>

            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Active Vehicles panel */}
              <Card>
                <h2 className="mb-3 font-display text-base font-bold text-primary">
                  Active Vehicles
                </h2>
                <div className="flex flex-col gap-3">
                  {fleet.trucks.map((truck) => {
                    const isSelected = activeTruck?.code === truck.code;
                    return (
                      <button
                        key={truck.id}
                        type="button"
                        onClick={() => setSelectedTruckCode(truck.code)}
                        className={`flex flex-col gap-2 rounded-[10px] border p-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "border-primary bg-surface-muted"
                            : "border-border bg-surface hover:bg-surface-muted/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-primary">
                              {truck.code}
                            </span>
                            <span className="text-xs font-semibold text-foreground">
                              {truck.driverName}
                            </span>
                          </div>
                          <TruckStatusBadge status={truck.status} />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted">
                          <span className="font-mono">{truck.plateNumber}</span>
                          <span>
                            {truck.zoneCode} · {truck.etaLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              style={{ width: `${truck.capacityPct}%` }}
                              className="h-full bg-cyan"
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-foreground tabular-nums">
                            {truck.capacityPct}% cap
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* Optimization Suggestions */}
              <Card>
                <h2 className="mb-3 font-display text-base font-bold text-primary">
                  Optimization Suggestions
                </h2>
                <div className="flex flex-col gap-2.5">
                  {fleet.suggestions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-[10px] border border-border bg-surface-muted/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-foreground">{s.title}</p>
                        <Badge tone={s.applied ? "success" : "cyan"}>
                          {s.applied ? "Applied" : `Save ${formatMoneyWhole(s.savingsZmw)}`}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted">{s.description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* Stop Sequence table per truck */}
          {activeTruck && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-primary">
                    Stop Sequence — {activeTruck.code} ({activeTruck.zoneCode})
                  </h2>
                  <p className="text-xs text-muted">
                    Driver: {activeTruck.driverName} · {activeTruck.stopsDone} of{" "}
                    {activeTruck.stopsTotal} stops completed
                  </p>
                </div>
                <TruckStatusBadge status={activeTruck.status} />
              </div>

              <DataTable>
                <TableHead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer / Stop</Th>
                    <Th>Street</Th>
                    <Th>Time window</Th>
                    <Th>Est. load</Th>
                    <Th>Status</Th>
                  </tr>
                </TableHead>
                <tbody>
                  {activeTruck.stops.slice(0, 15).map((stop) => (
                    <tr key={stop.id} className="hover:bg-surface-muted/40">
                      <Td className="font-mono text-xs font-semibold text-primary">
                        #{stop.sequence}
                      </Td>
                      <Td className="font-semibold text-foreground">{stop.label}</Td>
                      <Td className="text-xs text-muted">{stop.street}</Td>
                      <Td className="font-mono text-xs text-muted">{stop.timeWindow}</Td>
                      <Td className="font-mono text-xs tabular-nums">{stop.loadKg} kg</Td>
                      <Td>
                        <StopStatusPill status={stop.status} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          )}

          {/* Manage Zones (B1 add/edit preserved cleanly) */}
          {showManageZones && (
            <Card>
              <h2 className="mb-4 font-display text-base font-bold text-primary">
                {editingArea ? "Edit zone" : "Add collection zone"}
              </h2>
              <div className="mb-4 flex flex-wrap gap-2">
                {fleet.areas.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setEditingArea({
                        id: a.id,
                        name: a.name,
                        collectionDay: a.collectionDay,
                      })
                    }
                    className="rounded-[8px] border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-subtle cursor-pointer"
                  >
                    Edit {a.name}
                  </button>
                ))}
              </div>
              {editingArea ? (
                <AreaForm
                  key={editingArea.id}
                  initial={{ name: editingArea.name, collectionDay: editingArea.collectionDay }}
                  submitLabel={STRINGS.areas.save}
                  onSubmit={async (values) => {
                    const msg = await saveArea(values, editingArea.id);
                    if (!msg) setEditingArea(null);
                    return msg;
                  }}
                  onCancel={() => setEditingArea(null)}
                />
              ) : (
                <AreaForm submitLabel={STRINGS.areas.add} onSubmit={(values) => saveArea(values)} />
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
