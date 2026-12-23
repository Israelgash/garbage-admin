// One place that says which role may open which page.
export const ROLES = {
  ADMIN: "ADMIN",
  FINANCE: "FINANCE",
  OPERATIONS: "OPERATIONS",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const ROUTES = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  customers: "/customers",
  areas: "/areas",
  plans: "/plans",
  bills: "/bills",
  due: "/due",
  payments: "/payments",
  finance: "/finance",
  messages: "/messages",
  audit: "/audit",
  users: "/users",
  portal: "/portal",
} as const;

export const API_ROUTES = {
  login: "/api/auth/login",
  logout: "/api/auth/logout",
  areas: "/api/areas",
  customers: "/api/customers",
  customerImport: "/api/customers/import",
  customerOptions: "/api/customers/options",
  plans: "/api/plans",
  bills: "/api/bills",
  billsRun: "/api/bills/run",
  billsDue: "/api/bills/due",
  payments: "/api/payments",
  finance: "/api/finance",
  messages: "/api/messages",
  messageRecipients: "/api/messages/recipients",
  messagesBillsReady: "/api/messages/bills-ready",
  messagesDueReminders: "/api/messages/due-reminders",
  messagesProcess: "/api/messages/process",
  messagesRetry: "/api/messages/retry",
  audit: "/api/audit",
  users: "/api/users",
  fleet: "/api/fleet",
  fleetOptimize: "/api/fleet/optimize",
  overview: "/api/overview",
  portal: "/api/portal",
  portalRequests: "/api/portal/requests",
  whatsappTest: "/api/whatsapp/test",
} as const;

const ALL_ROLES: RoleName[] = [ROLES.ADMIN, ROLES.FINANCE, ROLES.OPERATIONS];

export const ROUTE_ACCESS: { path: string; roles: RoleName[] }[] = [
  { path: ROUTES.dashboard, roles: ALL_ROLES },
  { path: ROUTES.customers, roles: ALL_ROLES },
  { path: ROUTES.areas, roles: [ROLES.ADMIN, ROLES.OPERATIONS] },
  { path: ROUTES.plans, roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { path: ROUTES.bills, roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { path: ROUTES.due, roles: [ROLES.ADMIN, ROLES.FINANCE, ROLES.OPERATIONS] },
  { path: ROUTES.payments, roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { path: ROUTES.finance, roles: [ROLES.ADMIN, ROLES.FINANCE] },
  { path: ROUTES.messages, roles: [ROLES.ADMIN, ROLES.OPERATIONS] },
  { path: ROUTES.audit, roles: [ROLES.ADMIN] },
  { path: ROUTES.users, roles: [ROLES.ADMIN] },
];

// Everyone can see customers; only these roles can add or change them.
export const CUSTOMER_EDIT_ROLES: RoleName[] = [ROLES.ADMIN, ROLES.OPERATIONS];

export function canEditCustomers(role: RoleName): boolean {
  return CUSTOMER_EDIT_ROLES.includes(role);
}

export function isRoleName(value: unknown): value is RoleName {
  return typeof value === "string" && ALL_ROLES.includes(value as RoleName);
}

// Default deny: a page that is not in the table above is closed to everyone.
export function canAccess(role: RoleName, pathname: string): boolean {
  return ROUTE_ACCESS.some(
    (rule) =>
      (pathname === rule.path || pathname.startsWith(rule.path + "/")) &&
      rule.roles.includes(role),
  );
}

export function allowedRoutes(role: RoleName) {
  return ROUTE_ACCESS.filter((rule) => rule.roles.includes(role));
}
