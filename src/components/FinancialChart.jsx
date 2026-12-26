
import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Line,
  Legend,
  ReferenceLine,
} from "recharts";
import { formatINR } from "../utils/formatters";

function getStartYear(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const match = String(value ?? "").match(/(?:FY\s*)?(\d{4})/i);
  return match ? Number(match[1]) : null;
}

function formatFinancialYear(year) {
  return `${year}-${String(year + 1).slice(-2)}`;
}

export default function FinancialChart({ financials = [] }) {
  const normalized = financials
    .map((item) => ({
      ...item,
      startYear: getStartYear(item.year),
    }))
    .filter((item) => item.startYear !== null)
    .sort((a, b) => a.startYear - b.startYear);

  if (!normalized.length) {
    return (
      <div className="empty-state">
        <p>No usable financial statements were found.</p>
        <span>
          The chart could not identify financial years in the supplied data.
          Check the year field in processFilings.js.
        </span>
      </div>
    );
  }

  const byYear = new Map(
    normalized.map((item) => [item.startYear, item])
  );

  const firstYear = normalized[0].startYear;
  const lastYear = normalized[normalized.length - 1].startYear;

  const chartData = [];

  for (let year = firstYear; year <= lastYear; year += 1) {
    const item = byYear.get(year);

    chartData.push(
      item
        ? {
            ...item,
            year,
            revenueCr:
              item.revenue == null ? null : item.revenue / 10000000,
            profitCr:
              item.profit == null ? null : item.profit / 10000000,
            missing: false,
          }
        : {
            year,
            revenue: null,
            profit: null,
            revenueCr: null,
            profitCr: null,
            missing: true,
          }
    );
  }

  const hasRevenue = chartData.some(
    (item) => Number.isFinite(item.revenueCr)
  );

  const hasProfit = chartData.some(
    (item) => Number.isFinite(item.profitCr)
  );

  if (!hasRevenue && !hasProfit) {
    return (
      <div className="empty-state">
        <p>No usable financial figures were found.</p>
        <span>
          Financial years were identified, but revenue and profit values are
          missing or invalid.
        </span>
      </div>
    );
  }

  return (
    <div className="chart-wrap">
      <div className="chart-legend-copy">
        <span>
          <i className="legend-dot revenue-dot" /> Revenue
        </span>
        <span>
          <i className="legend-dot profit-dot" /> Profit / loss
        </span>
      </div>

      <p className="chart-footnote">
        Financial performance by financial year. Values are shown in ₹ crore.
      </p>

      <ResponsiveContainer width="100%" height={310}>
        <ComposedChart
          data={chartData}
          margin={{ top: 12, right: 10, left: 8, bottom: 8 }}
        >
          <CartesianGrid stroke="#E9EDF3" strokeDasharray="3 3" />

          <XAxis
            dataKey="year"
            tickFormatter={formatFinancialYear}
            tick={{ fontSize: 10, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            minTickGap={12}
          />

          <YAxis
            yAxisId="financials"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `₹${value}`}
            width={58}
            domain={["auto", "auto"]}
          />

          <Tooltip
            content={({ active, payload, label }) => {
              if (!active) return null;

              const item = chartData.find(
                (row) => row.year === Number(label)
              );

              if (!item) return null;

              return (
                <div className="chart-tooltip">
                  <strong>FY {formatFinancialYear(item.year)}</strong>

                  {item.missing ? (
                    <>
                      <p>No financial account data reported.</p>
                      <span>Missing year — not treated as zero</span>
                    </>
                  ) : (
                    <>
                      <p>
                        Revenue:{" "}
                        {item.revenue == null
                          ? "Not reported"
                          : formatINR(item.revenue, { compact: true })}
                      </p>
                      <p>
                        Profit / loss:{" "}
                        {item.profit == null
                          ? "Not reported"
                          : formatINR(item.profit, { compact: true })}
                      </p>
                      {item.revised && (
                        <span>Revised account filing</span>
                      )}
                    </>
                  )}
                </div>
              );
            }}
          />

          <Legend content={() => null} />

          <ReferenceLine
            yAxisId="financials"
            y={0}
            stroke="#94A3B8"
            strokeDasharray="4 4"
          />

          {hasRevenue && (
            <Line
              yAxisId="financials"
              type="monotone"
              dataKey="revenueCr"
              name="Revenue"
              stroke="#3157D5"
              strokeWidth={3}
              connectNulls={false}
              dot={{ r: 4, fill: "#3157D5" }}
              activeDot={{ r: 6 }}
            />
          )}

          {hasProfit && (
            <Line
              yAxisId="financials"
              type="monotone"
              dataKey="profitCr"
              name="Profit / loss"
              stroke="#0F9F79"
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 3, fill: "#0F9F79" }}
              activeDot={{ r: 5 }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>

      <p className="chart-footnote">
        Values are converted from INR to ₹ crore. Missing financial years
        appear as gaps, not zero values. Hover over a reported year to inspect
        its figures.
      </p>
    </div>
  );
}
