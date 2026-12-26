
export function formatINR(value, options = {}) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Not available";
  }

  const absolute = Math.abs(value);
  const sign = value < 0 ? "−" : "";

  if (options.compact) {
    if (absolute >= 10000000) {
      return `${sign}₹${(absolute / 10000000).toFixed(2)} Cr`;
    }

    if (absolute >= 100000) {
      return `${sign}₹${(absolute / 100000).toFixed(2)} L`;
    }
  }

  return `${sign}₹${absolute.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export function formatPercent(value) {
  if (!Number.isFinite(value)) return "Not available";

  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(`${value}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatYear(value) {
  if (!value) return "Year unavailable";

  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return value;

  return `FY ${match[1]}–${match[2]}`;
}
