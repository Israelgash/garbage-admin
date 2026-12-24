"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActiveBadge } from "@/components/ui/StatusBadge";
import { API_ROUTES, ROLES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
};

const ROLE_OPTIONS = [ROLES.ADMIN, ROLES.FINANCE, ROLES.OPERATIONS] as const;

export default function UsersPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<string>(ROLES.OPERATIONS);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

  const text = STRINGS.users;

  useEffect(() => {
    let cancelled = false;
    async function loadUsers() {
      try {
        const response = await fetch(API_ROUTES.users);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setUsers(data.users);
        setCurrentUserId(data.currentUserId);
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadUsers();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError("");
    setCreateSuccess("");
    try {
      const response = await fetch(API_ROUTES.users, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setCreateError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setCreateSuccess(text.createdSuccess(data.user.email));
      setName("");
      setEmail("");
      setPassword("");
      setRefreshTick((t) => t + 1);
    } catch {
      setCreateError(STRINGS.errors.network);
    } finally {
      setCreating(false);
    }
  }

  async function toggleUserActive(user: StaffUser) {
    setActionError("");
    try {
      const response = await fetch(`${API_ROUTES.users}/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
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
      <PageHeader title={text.title} subtitle={text.subtitle} />

      <ErrorAlert message={loadError} />
      <ErrorAlert message={actionError} />

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          Loading staff...
        </div>
      )}

      {!loading && users.length > 0 && (
        <Card>
          <DataTable>
          <TableHead>
            <tr>
              <Th>{text.columnName}</Th>
              <Th>{text.columnEmail}</Th>
              <Th>{text.columnRole}</Th>
              <Th>{text.columnStatus}</Th>
              <Th>{text.columnActions}</Th>
            </tr>
          </TableHead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-surface-muted/40">
                <Td className="font-medium text-foreground">{user.name}</Td>
                <Td className="font-mono text-xs">{user.email}</Td>
                <Td>
                  <Badge>{user.role}</Badge>
                </Td>
                <Td>
                  <ActiveBadge
                    active={user.isActive}
                    activeLabel={text.statusActive}
                    inactiveLabel={text.statusInactive}
                  />
                </Td>
                <Td>
                  {user.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => void toggleUserActive(user)}
                      className="font-medium text-primary hover:underline"
                    >
                      {user.isActive ? text.deactivate : text.activate}
                    </button>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
          </DataTable>
        </Card>
      )}

      <Card className="max-w-lg">
        <h2 className="mb-4 text-lg font-semibold text-foreground">{text.addTitle}</h2>
        <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
          <FormField label={text.nameLabel}>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </FormField>
          <FormField label={text.emailLabel}>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>
          <FormField label={text.passwordLabel} hint={text.passwordHint}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </FormField>
          <FormField label={text.roleLabel}>
            <Select value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </FormField>
          <ErrorAlert message={createError} />
          <StatusAlert message={createSuccess} />
          <div>
            <Button type="submit" disabled={creating}>
              {creating ? text.creating : text.add}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
