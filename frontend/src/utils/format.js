export function formatMoney(amount, currency = "INR") {
  const value = Number(amount);
  if (Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    value,
  );
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00`));
}