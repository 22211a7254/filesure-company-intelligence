
import { useState } from "react";
import {
  Building2,
  Users,
  Wallet,
  FileText,
  ArrowUpRight,
  ChevronDown,
} from "lucide-react";
import { formatDate, formatINR } from "../utils/formatters";

function getDescription(item) {
  switch (item.form) {
    case "Incorporation":
      return `Company incorporated with initial capital of ${formatINR(item.capital_inr)}.`;
    case "Accounts":
      return `Financial statements for FY ${item.financial_year} were filed.`;
    case "Annual return":
      return `Annual return filed; ${item.shareholders ?? "Unknown"} shareholders reported.`;
    case "Share allotment":
      return `${item.shares ?? "Unknown"} shares allotted; reported amount ${formatINR(item.raised_inr)}.`;
    case "Loan registered":
      return `Loan registered with ${item.lender || "an unspecified lender"} for ${formatINR(item.amount_inr)}.`;
    case "Loan repaid":
      return `Loan repayment recorded for ${formatINR(item.amount_inr)} to ${item.lender || "an unspecified lender"}.`;
    case "Director joined":
      return `${item.name || "A director"} joined the company.`;
    case "Director left":
      return `${item.name || "A director"} left the company.`;
    default:
      return `${item.form || "Company filing"} recorded.`;
  }
}

function getIcon(form) {
  if (form?.includes("Director") || form === "Annual return") return Users;
  if (form?.includes("Loan") || form === "Share allotment") return Wallet;
  if (form === "Incorporation") return Building2;
  return FileText;
}

export default function CompanyTimeline({ events }) {
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState(false);

  const filters = ["All", "Accounts", "Directors", "Finance", "Other"];

  const visible = events.filter((item) => {
    if (filter === "All") return true;
    if (filter === "Accounts") return item.form === "Accounts";
    if (filter === "Directors") return item.form?.includes("Director");
    if (filter === "Finance") {
      return ["Loan registered", "Loan repaid", "Share allotment"].includes(item.form);
    }
    return ![
      "Accounts",
      "Director joined",
      "Director left",
      "Loan registered",
      "Loan repaid",
      "Share allotment",
    ].includes(item.form);
  });

  const shown = expanded ? visible : visible.slice(0, 8);

  return (
    <section>
      <div className="filter-row" aria-label="Filter company events">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-chip ${filter === item ? "active" : ""}`}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">No events in this category.</div>
      ) : (
        <div className="timeline">
          {shown.map((item, index) => {
            const Icon = getIcon(item.form);

            return (
              <article className="timeline-item" key={`${item.id}-${item._index}`}>
                <div className="timeline-marker"><Icon size={17} /></div>
                <div className="timeline-content">
                  <div className="timeline-meta">
                    <span>{formatDate(item.normalizedDate)}</span>
                    <span className="event-id">{item.id || "No filing ID"}</span>
                  </div>
                  <h3>{item.form || "Unknown filing"}</h3>
                  <p>{getDescription(item)}</p>
                  {item.note && <span className="revision-label">{item.note}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {visible.length > 8 && (
        <button
          type="button"
          className="show-more"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : `Show all ${visible.length} events`}
          <ChevronDown size={16} className={expanded ? "rotate-icon" : ""} />
        </button>
      )}
    </section>
  );
}
