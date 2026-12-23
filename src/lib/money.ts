export const CURRENCY_CODE = "ZMW";
export const CURRENCY_SYMBOL = "K";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number | string, decimals = 2): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return `${CURRENCY_SYMBOL} 0.00`;
  return `${CURRENCY_SYMBOL} ${num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatMoneyWhole(value: number | string): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return `${CURRENCY_SYMBOL} 0`;
  const hasFraction = Math.abs(num % 1) > 0.001;
  return formatMoney(num, hasFraction ? 2 : 0);
}
