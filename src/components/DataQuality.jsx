
import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from "lucide-react";

const severityLabel = {
  high: "Needs attention",
  medium: "Review",
  low: "Informational",
};

export default function DataQuality({ issues, totalRaw, totalProcessed }) {
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState(false);

  const filtered = issues.filter(
    (issue) => filter === "All" || issue.severity === filter.toLowerCase()
  );

  const shown = expanded ? filtered : filtered.slice(0, 6);

  return (
    <section>
      <div className="quality-overview">
        <div className="quality-status">
          {issues.length ? (
            <AlertTriangle size={20} />
          ) : (
            <CheckCircle2 size={20} />
          )}
          <div>
            <strong>
              {issues.length
                ? `${issues.length} data-quality findings`
                : "No issues detected"}
            </strong>
            <span>
              {issues.length
                ? "Review these findings before relying on the figures."
                : "The implemented validation checks found no issues."}
            </span>
          </div>
        </div>

        <div className="record-count">
          <span>Original records</span>
          <strong>{totalRaw}</strong>
          <span>Records after exact deduplication</span>
          <strong>{totalProcessed}</strong>
        </div>
      </div>

      <div className="filter-row">
        {["All", "High", "Medium", "Low"].map((item) => (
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

      <div className="issue-list">
        {shown.map((issue) => {
          const isLoanDateIssue =
            issue.id?.startsWith("loan-order-");

          return (
            <article className="issue-card" key={issue.id}>
              <div className={`severity-icon severity-${issue.severity}`}>
                {issue.severity === "low" ? (
                  <Info size={18} />
                ) : (
                  <AlertTriangle size={18} />
                )}
              </div>

              <div className="issue-body">
                <div className="issue-heading">
                  <h3>{issue.title}</h3>
                  <span
                    className={`severity-label severity-text-${issue.severity}`}
                  >
                    {severityLabel[issue.severity]}
                  </span>
                </div>

                <p>{issue.detail}</p>

                <div className="issue-action">
                  <strong>Handling:</strong>{" "}
                  {isLoanDateIssue
                    ? "The chronology is inconsistent in the supplied records and requires verification. Both original dates are preserved; the application does not assume which record is incorrect."
                    : issue.action}
                </div>
              </div>
            </article>
          );
        })}

        {shown.length === 0 && (
          <div className="empty-state">
            No findings match this filter.
          </div>
        )}
      </div>

      {filtered.length > 6 && (
        <button
          type="button"
          className="show-more"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? "Show fewer findings"
            : `Show all ${filtered.length} findings`}
          <ChevronDown
            size={16}
            className={expanded ? "rotate-icon" : ""}
          />
        </button>
      )}
    </section>
  );
}
