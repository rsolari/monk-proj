export const DEFAULT_CURRENCY = "USD";

const formatterCache = new Map<string, Intl.NumberFormat>();

export function formatMoney(cents: number, currency = DEFAULT_CURRENCY) {
  const cacheKey = currency.toUpperCase();
  let formatter = formatterCache.get(cacheKey);

  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: cacheKey,
    });
    formatterCache.set(cacheKey, formatter);
  }

  return formatter.format(cents / 100);
}

export function parseMoneyToCents(rawValue: FormDataEntryValue | string) {
  const raw = typeof rawValue === "string" ? rawValue.trim() : "";
  const normalized = raw.replace(/[$,\s]/g, "");

  if (!normalized) {
    throw new Error("Enter an amount.");
  }

  if (!/^(?:\d+|\d+\.\d{1,2}|\.\d{1,2})$/.test(normalized)) {
    throw new Error("Enter a valid dollar amount.");
  }

  const [dollarsPart, centsPart = ""] = normalized.split(".");
  const dollars = dollarsPart ? Number(dollarsPart) : 0;
  const cents = Number(centsPart.padEnd(2, "0"));
  const total = dollars * 100 + cents;

  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error("Enter a valid dollar amount.");
  }

  return total;
}
