// Turns what staff type into one standard form (+ and digits), or null if it is not a valid number.
export function normalizeWhatsappNumber(raw: string): string | null {
  let value = raw.replace(/[\s\-().]/g, "");
  if (value.startsWith("00")) value = "+" + value.slice(2);
  return /^\+[1-9]\d{7,14}$/.test(value) ? value : null;
}
