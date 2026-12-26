
const UNIT_MULTIPLIERS = {
  rupees: 1,
  lakhs: 100000,
  crores: 10000000,
};

function normalizeDate(value) {
  if (!value || typeof value !== "string") return null;

  let match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(+year, +month - 1, +day));

    if (
      date.getUTCFullYear() === +year &&
      date.getUTCMonth() === +month - 1 &&
      date.getUTCDate() === +day
    ) {
      return `${year}-${month}-${day}`;
    }

    return null;
  }

  match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (match) {
    const [, day, month, year] = match;
    return normalizeDate(`${year}-${month}-${day}`);
  }

  return null;
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getYearKey(year) {
  if (typeof year !== "string") return null;

  const match = year.match(/^(\d{4})-(\d{2}|\d{4})$/);
  if (!match) return null;

  const start = Number(match[1]);
  const end =
    match[2].length === 2
      ? Math.floor(start / 100) * 100 + Number(match[2])
      : Number(match[2]);

  if (end !== start + 1) return null;

  return `${start}-${String(end).slice(-2)}`;
}

function normalizeFinancialFiling(filing) {
  const unit = String(filing.unit || "").toLowerCase();
  const multiplier = UNIT_MULTIPLIERS[unit];

  if (!multiplier) {
    return {
      ...filing,
      financialYearKey: getYearKey(filing.financial_year),
      revenueInr: null,
      profitInr: null,
      unitValid: false,
    };
  }

  const revenue = toNumber(filing.revenue);
  const profit = toNumber(filing.profit);

  return {
    ...filing,
    financialYearKey: getYearKey(filing.financial_year),
    revenueInr: revenue === null ? null : revenue * multiplier,
    profitInr: profit === null ? null : profit * multiplier,
    unitValid: true,
  };
}

export function processFilings(input) {
  const issues = [];
  const rawFilings = Array.isArray(input?.filings)
    ? input.filings
    : [];

  if (!input || !Array.isArray(input.filings)) {
    issues.push({
      id: "invalid-input",
      severity: "high",
      title: "Invalid input data",
      detail: "The input must contain a filings array.",
      action: "No records were processed.",
    });
  }

  if (rawFilings.length === 0) {
    issues.push({
      id: "empty-filings",
      severity: "medium",
      title: "No filings available",
      detail: "The dataset contains no filing records.",
      action: "Financial trends cannot be calculated.",
    });
  }

  const normalized = rawFilings.map((filing, index) => ({
    ...filing,
    _index: index,
    normalizedDate: normalizeDate(filing?.filed),
  }));

  const seen = new Map();
  const duplicates = new Set();

  for (const filing of normalized) {
    const signature = JSON.stringify({
      id: filing.id ?? null,
      form: filing.form ?? null,
      filed: filing.normalizedDate ?? filing.filed ?? null,
      financial_year: filing.financial_year ?? null,
      revenue: filing.revenue ?? null,
      profit: filing.profit ?? null,
      unit: filing.unit ?? null,
      note: filing.note ?? null,
    });

    if (seen.has(signature)) {
      duplicates.add(filing._index);

      if (!duplicates.has(seen.get(signature))) {
        issues.push({
          id: `duplicate-${filing.id}-${filing._index}`,
          severity: "medium",
          title: `Duplicate filing: ${filing.id || "Unknown ID"}`,
          detail: "An identical filing appears more than once.",
          action:
            "Counted once in financial summaries; original records remain available.",
        });
      }
    } else {
      seen.set(signature, filing._index);
    }
  }

  const filings = normalized
    .filter((filing) => !duplicates.has(filing._index))
    .map(normalizeFinancialFiling);

  for (const filing of filings) {
    if (!filing.normalizedDate) {
      issues.push({
        id: `date-${filing._index}`,
        severity: "high",
        title: `Invalid filing date: ${filing.id || "Unknown ID"}`,
        detail: `The date "${filing.filed ?? ""}" is missing or invalid.`,
        action: "Excluded from date-based ordering.",
      });
    }

    if (filing.form === "Accounts") {
      if (!filing.financialYearKey) {
        issues.push({
          id: `year-${filing._index}`,
          severity: "medium",
          title: `Invalid financial year: ${filing.id || "Unknown ID"}`,
          detail:
            "The account filing has a missing or invalid financial year.",
          action: "Excluded from annual financial summaries.",
        });
      }

      if (!filing.unitValid) {
        issues.push({
          id: `unit-${filing._index}`,
          severity: "high",
          title: `Unknown financial unit: ${filing.id || "Unknown ID"}`,
          detail: `Unsupported unit "${filing.unit ?? "missing"}".`,
          action:
            "Financial amounts were excluded rather than guessed.",
        });
      } else if (
        toNumber(filing.revenue) === null ||
        toNumber(filing.profit) === null
      ) {
        issues.push({
          id: `amount-${filing._index}`,
          severity: "medium",
          title: `Incomplete financial data: ${filing.id || "Unknown ID"}`,
          detail:
            "Revenue or profit is missing or is not a valid number.",
          action: "Missing values remain unknown, not zero.",
        });
      }
    }
  }

  const accountsByYear = new Map();

  for (const filing of filings) {
    if (
      filing.form !== "Accounts" ||
      !filing.financialYearKey ||
      !filing.unitValid
    ) {
      continue;
    }

    if (!accountsByYear.has(filing.financialYearKey)) {
      accountsByYear.set(filing.financialYearKey, []);
    }

    accountsByYear.get(filing.financialYearKey).push(filing);
  }

  const financials = [];

  for (const [year, records] of accountsByYear) {
    const revised = records.filter(
      (record) => String(record.note || "").toLowerCase() === "revised"
    );

    const chosen = revised.length
      ? revised[revised.length - 1]
      : records[records.length - 1];

    if (records.length > 1) {
      issues.push({
        id: `multiple-accounts-${year}`,
        severity: "medium",
        title: `Multiple account filings: FY ${year}`,
        detail: revised.length
          ? `${records.length} filings found; a revised filing is available.`
          : `${records.length} filings found without a clearly marked revision.`,
        action: revised.length
          ? "Used the last explicitly revised filing for the main summary."
          : "Used the last filing by filing date; review the source records.",
      });
    }

    financials.push({
      year,
      revenue: chosen.revenueInr,
      profit: chosen.profitInr,
      filingId: chosen.id,
      filed: chosen.normalizedDate,
      revised: revised.includes(chosen),
      sourceCount: records.length,
    });
  }

  financials.sort((a, b) => a.year.localeCompare(b.year));

  for (let i = 1; i < financials.length; i++) {
    const previous = financials[i - 1];
    const current = financials[i];

    if (current.revenue !== null && previous.revenue !== null) {
      const growth =
        previous.revenue !== 0
          ? ((current.revenue - previous.revenue) /
              Math.abs(previous.revenue)) *
            100
          : null;

      current.revenueGrowth = growth;
      current.revenueChange = current.revenue - previous.revenue;

      if (growth !== null && Math.abs(growth) >= 75) {
        issues.push({
          id: `revenue-movement-${current.year}`,
          severity: "medium",
          title: `Unusual revenue movement: FY ${current.year}`,
          detail: `Revenue changed by ${growth.toFixed(1)}% from the previous reported year.`,
          action:
            "Flagged for review; the application does not assume the reported figure is incorrect.",
        });
      }
    }
  }

  const allEvents = [...filings].sort((a, b) => {
    if (!a.normalizedDate) return 1;
    if (!b.normalizedDate) return -1;
    return a.normalizedDate.localeCompare(b.normalizedDate);
  });

  const loanRegistrations = allEvents.filter(
    (item) => item.form === "Loan registered"
  );

  const loanRepayments = allEvents.filter(
    (item) => item.form === "Loan repaid"
  );

  for (const repayment of loanRepayments) {
    const laterRegistration = loanRegistrations.find(
      (registration) =>
        registration.lender === repayment.lender &&
        registration.normalizedDate &&
        repayment.normalizedDate &&
        registration.normalizedDate > repayment.normalizedDate
    );

    if (laterRegistration) {
      issues.push({
        id: `loan-order-${repayment.id}-${laterRegistration.id}`,
        severity: "high",
        title: "Loan repayment precedes registration",
        detail: `Repayment ${repayment.id} is dated ${repayment.normalizedDate}, while registration ${laterRegistration.id} is dated ${laterRegistration.normalizedDate}.`,
        action:
          "The chronology is inconsistent in the supplied records and requires verification. Both original dates are preserved; the application does not assume which record is incorrect.",
      });
    }
  }

  const yearsWithAccounts = new Set(financials.map((item) => item.year));

  for (let i = 1; i < financials.length; i++) {
    const previousStart = Number(financials[i - 1].year.slice(0, 4));
    const currentStart = Number(financials[i].year.slice(0, 4));

    if (currentStart - previousStart > 1) {
      for (
        let year = previousStart + 1;
        year < currentStart;
        year++
      ) {
        const key = `${year}-${String(year + 1).slice(-2)}`;

        if (!yearsWithAccounts.has(key)) {
          issues.push({
            id: `missing-year-${key}`,
            severity: "low",
            title: `No account filing found: FY ${key}`,
            detail:
              "No usable account filing exists for this financial year in the supplied dataset.",
            action:
              "Displayed as unavailable, not as zero revenue or profit.",
          });
        }
      }
    }
  }

  return {
    company: input?.company || "Unknown company",
    filings,
    financials,
    events: allEvents,
    issues,
    totalRawFilings: rawFilings.length,
    totalProcessedFilings: filings.length,
    duplicateCount: duplicates.size,
  };
}
