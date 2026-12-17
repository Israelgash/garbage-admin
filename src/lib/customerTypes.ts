// The shapes the customers page and the customers API agree on.
export type CustomerRow = {
  id: string;
  name: string;
  whatsappNumber: string;
  address: string;
  isActive: boolean;
  optedOut: boolean;
  areaId: string;
  planId: string;
  area: { name: string };
  plan: { name: string };
};

export type CustomerOptions = {
  areas: { id: string; name: string }[];
  plans: { id: string; name: string }[];
};
