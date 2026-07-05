const SYMBOLS: Record<string, string> = { USD: "$", GBP: "£", EUR: "€", CAD: "C$", AED: "AED " };

export function formatMoney(amount: number, currency: string): string {
  const value = Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  return `${SYMBOLS[currency] || ""}${value}`;
}

export function formatLocal(amount: number, currency: string): string {
  return `${Math.round(amount).toLocaleString()} ${currency}`;
}

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusLabel(status: string): string {
  return status
    .split("_")
    .map((word) => word[0] + word.slice(1).toLowerCase())
    .join(" ");
}
