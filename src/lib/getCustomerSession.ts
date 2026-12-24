import { cookies } from "next/headers";
import { CUSTOMER_SESSION_COOKIE, readCustomerSessionToken, type CustomerSessionData } from "@/lib/customerSession";

export async function getCustomerSession(): Promise<CustomerSessionData | null> {
  const token = (await cookies()).get(CUSTOMER_SESSION_COOKIE)?.value;
  return token ? readCustomerSessionToken(token) : null;
}
