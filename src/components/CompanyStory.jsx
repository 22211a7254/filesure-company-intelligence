
import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { formatINR, formatYear } from "../utils/formatters";

export default function CompanyStory({ financials }) {
  const validRevenue = financials.filter(
    (item) => Number.isFinite(item.revenue)
  );

  const validProfit = financials.filter(
    (item) => Number.isFinite(item.profit)
  );

  if (!validRevenue.length) {
    return (
      <div className="empty-state">
        <p>A financial story is not available yet.</p>
        <span>
          Valid account filings are required to summarize performance.
        </span>
      </div>
    );
  }

  const first = validRevenue[0];
  const latest = validRevenue.at(-1);
  const losses = validProfit.filter((item) => item.profit < 0);
  const profitableYears = validProfit.filter((item) => item.profit > 0);
  const grew = latest.revenue > first.revenue;

  const growthMultiple =
    first.revenue > 0 ? latest.revenue / first.revenue : null;

  const latestIndex = validRevenue.length - 1;
  const previous = latestIndex > 0
    ? validRevenue[latestIndex - 1]
    : null;

  const latestRevenueChange =
    previous && previous.revenue > 0
      ? ((latest.revenue - previous.revenue) / previous.revenue) * 100
      : null;

  const unusuallyLargeIncrease =
    latestRevenueChange !== null && latestRevenueChange > 1000;

  const previousYearHadSharpDecline =
    latestIndex > 1 &&
    validRevenue[latestIndex - 1].revenue <
      validRevenue[latestIndex - 2].revenue * 0.5;

  const largestDrop = validRevenue.slice(1).reduce(
    (worst, item, index) => {
      const previousItem = validRevenue[index];

      if (previousItem.revenue <= 0) return worst;

      const change =
        ((item.revenue - previousItem.revenue) /
          previousItem.revenue) *
        100;

      return change < worst.change
        ? { item, change }
        : worst;
    },
    { item: null, change: 0 }
  );

  return (
    <div className="story-content">
      <div className="story-lead">
        <span className={`story-icon ${grew ? "positive" : "negative"}`}>
          {grew ? (
            <TrendingUp size={22} />
          ) : (
            <TrendingDown size={22} />
          )}
        </span>

        <div>
          <h3>
            {grew
              ? "Revenue is higher than in the first reported year"
              : "Revenue has not exceeded its first reported year"}
          </h3>

          <p>
            From {formatYear(first.year)} to {formatYear(latest.year)},
            reported revenue moved from{" "}
            {formatINR(first.revenue, { compact: true })} to{" "}
            {formatINR(latest.revenue, { compact: true })}.
            {growthMultiple !== null
              ? ` That is ${growthMultiple.toFixed(1)} times the starting figure.`
              : ""}
          </p>

          {unusuallyLargeIncrease && (
            <p>
              Revenue increased by {latestRevenueChange.toFixed(1)}% compared
              with the previous reported year. This percentage may be
              amplified by the unusually low previous-year figure
              {previousYearHadSharpDecline
                ? ", which followed a sharp revenue decline."
                : "."}{" "}
              The supplied filings do not establish the reason for this
              movement, so the figures should be reviewed before drawing
              business conclusions.
            </p>
          )}
        </div>
      </div>

      <div className="story-facts">
        <div>
          <span>Reported loss years</span>
          <strong>{losses.length}</strong>
        </div>

        <div>
          <span>Profitable reported years</span>
          <strong>{profitableYears.length}</strong>
        </div>

        <div>
          <span>Largest revenue decline</span>
          <strong>
            {largestDrop.item
              ? `${largestDrop.change.toFixed(1)}%`
              : "Not identified"}
          </strong>

          {largestDrop.item && (
            <small>FY {largestDrop.item.year}</small>
          )}
        </div>
      </div>

      <div className="story-caveat">
        <ArrowRight size={17} />
        <p>
          These conclusions describe reported figures, not verified business
          causes. Missing years, revised accounts and unusual movements should
          be reviewed before drawing further conclusions.
        </p>
      </div>
    </div>
  );
}
