export const CURRENCY_CODE = "ZMW";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number | string): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return `${CURRENCY_CODE} 0.00`;
  return `${CURRENCY_CODE} ${num.toFixed(2)}`;
}
