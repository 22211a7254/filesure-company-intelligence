
import {
  TrendingUp,
  Wallet,
  CalendarDays,
  ShieldAlert,
} from "lucide-react";
import { formatINR } from "../utils/formatters";

export default function SummaryCards({ data }) {
  const latest = data.financials.at(-1);
  const previous = data.financials.at(-2);

  const revenueChange =
    latest?.revenue != null &&
    previous?.revenue != null &&
    previous.revenue !== 0
      ? ((latest.revenue - previous.revenue) /
          Math.abs(previous.revenue)) * 100
      : null;

  const cards = [
    {
      label: "Latest revenue",
      value: latest ? formatINR(latest.revenue, { compact: true }) : "—",
      note: latest ? `FY ${latest.year}` : "No financial data",
      icon: TrendingUp,
    },
    {
      label: "Latest profit",
      value: latest ? formatINR(latest.profit, { compact: true }) : "—",
      note: latest?.profit < 0 ? "Reported loss" : "Reported profit",
      icon: Wallet,
    },
    {
      label: "Years reported",
      value: String(data.financials.length),
      note: "Distinct financial years",
      icon: CalendarDays,
    },
    {
      label: "Data-quality flags",
      value: String(data.issues.length),
      note: "Items to review",
      icon: ShieldAlert,
    },
  ];

  return (
    <section className="summary-grid" aria-label="Company summary">
      {cards.map(({ label, value, note, icon: Icon }) => (
        <article className="summary-card" key={label}>
          <div className="summary-card-top">
            <span>{label}</span>
            <span className="summary-icon"><Icon size={19} /></span>
          </div>
          <strong className="summary-value">{value}</strong>
          <span className="summary-note">{note}</span>
        </article>
      ))}

      {revenueChange !== null && (
        <p className="sr-only">
          Revenue changed by {revenueChange.toFixed(1)}% from the previous
          reported year.
        </p>
      )}
    </section>
  );
}
