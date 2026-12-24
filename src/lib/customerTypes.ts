// The shapes the customers page and the customers API agree on.
export type CustomerRow = {
  id: string;
  customerCode?: string | null;
  name: string;
  whatsappNumber: string;
  email?: string | null;
  phoneNumber?: string | null;
  address: string;
  isActive: boolean;
  optedOut: boolean;
  portalStatus?: "PENDING_ACTIVATION" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
  areaId: string;
  planId: string;
  area: { name: string };
  plan: { name: string };
};

export type CustomerOptions = {
  areas: { id: string; name: string }[];
  plans: { id: string; name: string }[];
};
