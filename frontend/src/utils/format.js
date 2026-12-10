// One place that decides how money and dates read.
const MONEY_LOCALE = "en-US"; // 1,234,567.00 (use "en-IN" for 12,34,567.00)
const DATE_LOCALE = "en-GB"; // 15 Jan 2026

export function formatMoney(amount, currency = "INR") {
  const value = Number(amount);
  if (Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(MONEY_LOCALE, {
    style: "currency",
    currency,
  }).format(value);
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00`));
}

export function currencyName(code) {
  try {
    return new Intl.DisplayNames(["en"], { type: "currency" }).of(code) ?? code;
  } catch {
    return code;
  }
}