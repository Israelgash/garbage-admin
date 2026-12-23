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
  area: {
    name: string;
    zoneCode?: string | null;
    collectionDay?: string;
    pickupWindow?: string | null;
    trucks?: { code: string; driverName: string; plateNumber: string; status: string }[];
  };
  plan: {
    name: string;
    monthlyRate?: string | number;
  };
  bills?: {
    id: string;
    status: string;
    amount: string | number;
    dueDate: string;
  }[];
};

export type CustomerOptions = {
  areas: { id: string; name: string }[];
  plans: { id: string; name: string }[];
};
