import { SignJWT, jwtVerify } from "jose";

export const CUSTOMER_SESSION_COOKIE = "customer_session";
const SESSION_HOURS = 24 * 7;
export const CUSTOMER_SESSION_MAX_AGE_SECONDS = SESSION_HOURS * 60 * 60;

export type CustomerSessionData = {
  customerId: string;
  companyId: string;
  customerCode: string;
  name: string;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function createCustomerSessionToken(data: CustomerSessionData): Promise<string> {
  return new SignJWT({ ...data, kind: "customer" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_HOURS + "h")
    .sign(secretKey());
}

export async function readCustomerSessionToken(token: string): Promise<CustomerSessionData | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (payload.kind !== "customer") return null;
    if (
      typeof payload.customerId !== "string" ||
      typeof payload.companyId !== "string" ||
      typeof payload.customerCode !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }
    return {
      customerId: payload.customerId,
      companyId: payload.companyId,
      customerCode: payload.customerCode,
      name: payload.name,
    };
  } catch {
    return null;
  }
}
