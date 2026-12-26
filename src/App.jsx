
import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  FileSearch,
  RefreshCw,
} from "lucide-react";

import filingsData from "./data/filings.json";
import { processFilings } from "./utils/processFilings";

import Header from "./components/Header";
import SummaryCards from "./components/SummaryCards";
import FinancialChart from "./components/FinancialChart";
import CompanyTimeline from "./components/CompanyTimeline";
import DataQuality from "./components/DataQuality";
import CompanyStory from "./components/CompanyStory";

import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");

  const data = useMemo(() => processFilings(filingsData), []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return data.events;

    return data.events.filter((event) =>
      [
        event.id,
        event.form,
        event.name,
        event.financial_year,
        event.lender,
        event.filed,
      ].some((value) => String(value ?? "").toLowerCase().includes(query))
    );
  }, [data.events, search]);

  const latest = data.financials.at(-1);
  const previous = data.financials.at(-2);

  const revenueChange =
    latest?.revenue != null &&
    previous?.revenue != null &&
    previous.revenue !== 0
      ? ((latest.revenue - previous.revenue) / Math.abs(previous.revenue)) * 100
      : null;

  const changePositive = revenueChange === null || revenueChange >= 0;

  return (
    <div className="app-shell">
      <Header company={data.company} />

      <main className="main-container" id="overview">
        <section className="company-heading">
          <div className="company-heading-main">
            <div className="company-avatar"><Building2 size={27} /></div>
            <div>
              <div className="eyebrow">COMPANY INTELLIGENCE</div>
              <h1>{data.company}</h1>
              <p className="company-subtitle">
                Private company <span>·</span> Indian corporate filings
              </p>
            </div>
          </div>

          <div className="company-meta">
            <span className="status-dot" />
            <span>Analysis of supplied records</span>
          </div>
        </section>

        <section className="intro-panel">
          <div>
            <span className="eyebrow">THE COMPANY AT A GLANCE</span>
            <h2>A financial story, not just a list of filings.</h2>
            <p>
              Explore the reported financial journey, key company events,
              and data-quality issues that may affect interpretation.
            </p>
          </div>

          {latest && (
            <div className="latest-highlight">
              <span>Latest reported revenue</span>
              <strong>
                ₹{(latest.revenue / 10000000).toFixed(2)} Cr
              </strong>
              <small>FY {latest.year}</small>
              {revenueChange !== null && (
                <span className={`change-label ${changePositive ? "up" : "down"}`}>
                  {changePositive
                    ? <ArrowUpRight size={14} />
                    : <ArrowDownRight size={14} />}
                  {Math.abs(revenueChange).toFixed(1)}% vs previous reported year
                </span>
              )}
            </div>
          )}
        </section>

        <nav className="section-tabs" aria-label="Dashboard sections">
          {[
            ["overview", "Overview"],
            ["timeline", "Company timeline"],
            ["quality", "Data quality"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={activeTab === id ? "tab-button active" : "tab-button"}
              onClick={() => setActiveTab(id)}
            >
              {label}
              {id === "quality" && data.issues.length > 0 && (
                <span className="tab-count">{data.issues.length}</span>
              )}
            </button>
          ))}
        </nav>

        {activeTab === "overview" && (
          <>
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">KEY METRICS</span>
                  <h2>Financial snapshot</h2>
                </div>
                <span className="section-caption">Based on reported accounts</span>
              </div>
              <SummaryCards data={data} />
            </section>

            <section className="content-grid">
              <article className="panel financial-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">FINANCIAL PERFORMANCE</span>
                    <h2>Revenue &amp; profit</h2>
                    <p>Year-by-year reported results</p>
                  </div>
                  <span className="panel-icon"><Activity size={19} /></span>
                </div>
                <FinancialChart financials={data.financials} />
              </article>

              <article className="panel story-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">THE BIG PICTURE</span>
                    <h2>Company story</h2>
                    <p>What the reported figures tell us</p>
                  </div>
                </div>
                <CompanyStory financials={data.financials} />
              </article>
            </section>

            <section className="panel timeline-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">CORPORATE HISTORY</span>
                  <h2>Key events</h2>
                  <p>Important milestones recorded in the filings</p>
                </div>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setActiveTab("timeline")}
                >
                  View all filings <ArrowUpRight size={15} />
                </button>
              </div>
              <CompanyTimeline events={data.events} />
            </section>

            <section className="panel quality-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">TRUST &amp; TRANSPARENCY</span>
                  <h2>Data-quality review</h2>
                  <p>Issues found and how the application handled them</p>
                </div>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setActiveTab("quality")}
                >
                  Full report <ArrowUpRight size={15} />
                </button>
              </div>
              <DataQuality
                issues={data.issues}
                totalRaw={data.totalRawFilings}
                totalProcessed={data.totalProcessedFilings}
              />
            </section>
          </>
        )}

        {activeTab === "timeline" && (
          <section className="panel full-section">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">CORPORATE HISTORY</span>
                <h2>All company filings</h2>
                <p>Search by form, date, filing ID, director, or financial year.</p>
              </div>
            </div>

            <label className="search-box">
              <FileSearch size={18} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search filings..."
                aria-label="Search company filings"
              />
            </label>

            <CompanyTimeline events={filteredEvents} />
          </section>
        )}

        {activeTab === "quality" && (
          <section className="panel full-section">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">DATA INTEGRITY</span>
                <h2>Data-quality report</h2>
                <p>Validation findings, severity, and handling decisions.</p>
              </div>
            </div>
            <DataQuality
              issues={data.issues}
              totalRaw={data.totalRawFilings}
              totalProcessed={data.totalProcessedFilings}
            />
          </section>
        )}

        {data.totalRawFilings === 0 && (
          <div className="error-banner">
            <AlertCircle size={20} />
            No filing records are available. Check the supplied JSON file.
            <button
              type="button"
              onClick={() => window.location.reload()}
              aria-label="Reload data"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        <footer className="app-footer">
          <span className="brand footer-brand">filesure<span className="brand-dot">.</span></span>
          <span>Company records, made understandable.</span>
          <span>Illustrative dataset · Not a credit or legal opinion</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
