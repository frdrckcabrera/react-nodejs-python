import {
  BarChart3,
  Building2,
  ClipboardList,
  FileDown,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  Search
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  AUTH_EXPIRED_EVENT,
  createReportJob,
  downloadReportJob,
  getDashboard,
  getOrders,
  getOutlets,
  getReportJobs,
  login
} from "./api/client";
import type {
  DashboardSummary,
  OrderRow,
  OutletRow,
  Paginated,
  ReportJob,
  Session,
  View
} from "./types";

const SESSION_KEY = "sales-reporting-session";

export function App() {
  const [session, setSession] = useState<Session | null>(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) {
      return null;
    }

    try {
      return JSON.parse(stored) as Session;
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  });
  const [view, setView] = useState<View>("dashboard");

  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, logout);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, logout);
  }, []);

  function handleSession(nextSession: Session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }

  if (!session) {
    return <LoginScreen onLogin={handleSession} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <BarChart3 aria-hidden="true" />
          <div>
            <strong>Sales Reporting</strong>
            <span>Operations console</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary navigation">
          <NavButton
            active={view === "dashboard"}
            icon={<BarChart3 aria-hidden="true" />}
            label="Dashboard"
            onClick={() => setView("dashboard")}
          />
          <NavButton
            active={view === "orders"}
            icon={<ClipboardList aria-hidden="true" />}
            label="Orders"
            onClick={() => setView("orders")}
          />
          <NavButton
            active={view === "outlets"}
            icon={<Building2 aria-hidden="true" />}
            label="Outlets"
            onClick={() => setView("outlets")}
          />
          <NavButton
            active={view === "reports"}
            icon={<FileText aria-hidden="true" />}
            label="Reports"
            onClick={() => setView("reports")}
          />
        </nav>

        <div className="account-block">
          <div>
            <strong>{session.user.name}</strong>
            <span>{session.user.role}</span>
          </div>
          <button className="icon-button" title="Sign out" onClick={logout}>
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        {view === "dashboard" && <Dashboard token={session.accessToken} />}
        {view === "orders" && <Orders token={session.accessToken} />}
        {view === "outlets" && <Outlets token={session.accessToken} />}
        {view === "reports" && <Reports token={session.accessToken} />}
      </main>
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      onLogin(await login(email, password));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-layout">
      <section className="login-panel">
        <div>
          <p className="eyebrow">Internal reporting</p>
          <h1>Sales Reporting Platform</h1>
          <p className="muted">Sign in with a seeded account configured in your local environment.</p>
        </div>

        <form className="login-form" onSubmit={submit}>
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
          </label>
          <label>
            Password
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
            />
          </label>
          {error && <div className="error-banner">{error}</div>}
          <button className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Signing in" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

function Dashboard({ token }: { token: string }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    getDashboard(token)
      .then(setSummary)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load dashboard"))
      .finally(() => setIsLoading(false));
  }, [token]);

  if (isLoading) {
    return <SectionState title="Dashboard" message="Loading sales summary" />;
  }

  if (error || !summary) {
    return <SectionState title="Dashboard" message={error ?? "No dashboard data available"} />;
  }

  return (
    <section className="content-section">
      <Header title="Dashboard" subtitle="90-day sales activity and report queue state" />
      <div className="metric-grid">
        <Metric label="Revenue" value={formatCurrency(summary.totals.revenue)} />
        <Metric label="Orders" value={summary.totals.order_count.toLocaleString()} />
        <Metric label="Average order" value={formatCurrency(summary.totals.average_order_value)} />
      </div>

      <div className="split-grid">
        <DataPanel title="Revenue by region">
          <table>
            <thead>
              <tr>
                <th>Region</th>
                <th className="numeric">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {summary.revenueByRegion.map((row) => (
                <tr key={row.region}>
                  <td>{row.region}</td>
                  <td className="numeric">{formatCurrency(row.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataPanel>
        <DataPanel title="Report jobs">
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th className="numeric">Count</th>
              </tr>
            </thead>
            <tbody>
              {summary.reportStatus.length === 0 ? (
                <tr>
                  <td colSpan={2}>No report jobs yet</td>
                </tr>
              ) : (
                summary.reportStatus.map((row) => (
                  <tr key={row.status}>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="numeric">{row.count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DataPanel>
      </div>
    </section>
  );
}

function Orders({ token }: { token: string }) {
  const [rows, setRows] = useState<Paginated<OrderRow> | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const params = useMemo(() => {
    const next = new URLSearchParams({ page: "1", limit: "25" });
    if (search) next.set("search", search);
    if (status) next.set("status", status);
    return next;
  }, [search, status]);

  useEffect(() => {
    setIsLoading(true);
    getOrders(token, params)
      .then(setRows)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load orders"))
      .finally(() => setIsLoading(false));
  }, [params, token]);

  return (
    <section className="content-section">
      <Header title="Orders" subtitle="Filter and review submitted sales orders" />
      <div className="toolbar">
        <label className="search-field">
          <Search aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Order or outlet" />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="submitted">Submitted</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <DataPanel title={isLoading ? "Loading orders" : `${rows?.total ?? 0} orders`}>
        {error ? (
          <div className="error-banner">{error}</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Outlet</th>
                <th>Representative</th>
                <th>Status</th>
                <th className="numeric">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows?.data.map((order) => (
                <tr key={order.id}>
                  <td>{order.orderNumber}</td>
                  <td>{formatDate(order.orderDate)}</td>
                  <td>{order.outletName}</td>
                  <td>{order.representativeName}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="numeric">{formatCurrency(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataPanel>
    </section>
  );
}

function Outlets({ token }: { token: string }) {
  const [rows, setRows] = useState<Paginated<OutletRow> | null>(null);
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [error, setError] = useState<string | null>(null);

  const params = useMemo(() => {
    const next = new URLSearchParams({ page: "1", limit: "25" });
    if (search) next.set("search", search);
    if (region) next.set("region", region);
    return next;
  }, [search, region]);

  useEffect(() => {
    getOutlets(token, params)
      .then(setRows)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load outlets"));
  }, [params, token]);

  return (
    <section className="content-section">
      <Header title="Outlets" subtitle="Customer outlet coverage and lifetime revenue" />
      <div className="toolbar">
        <label className="search-field">
          <Search aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Outlet code or name" />
        </label>
        <select value={region} onChange={(event) => setRegion(event.target.value)}>
          <option value="">All regions</option>
          <option value="NE">Northeast</option>
          <option value="SE">Southeast</option>
          <option value="MW">Midwest</option>
          <option value="W">West</option>
        </select>
      </div>
      <DataPanel title={`${rows?.total ?? 0} outlets`}>
        {error ? (
          <div className="error-banner">{error}</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Outlet</th>
                <th>Segment</th>
                <th>Region</th>
                <th>Representative</th>
                <th className="numeric">Lifetime revenue</th>
              </tr>
            </thead>
            <tbody>
              {rows?.data.map((outlet) => (
                <tr key={outlet.id}>
                  <td>
                    <strong>{outlet.name}</strong>
                    <span className="subtle-cell">{outlet.externalCode}</span>
                  </td>
                  <td>{titleCase(outlet.segment)}</td>
                  <td>{outlet.regionName}</td>
                  <td>{outlet.representativeName}</td>
                  <td className="numeric">{formatCurrency(outlet.lifetimeRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataPanel>
    </section>
  );
}

function Reports({ token }: { token: string }) {
  const [jobs, setJobs] = useState<Paginated<ReportJob> | null>(null);
  const [reportType, setReportType] = useState("sales_summary");
  const [regionCode, setRegionCode] = useState("");
  const [startDate, setStartDate] = useState("2026-01-01");
  const [endDate, setEndDate] = useState("2026-04-30");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadJobs() {
    setError(null);
    try {
      setJobs(await getReportJobs(token, new URLSearchParams({ page: "1", limit: "25" })));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load report jobs");
    }
  }

  useEffect(() => {
    void loadJobs();
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await createReportJob(token, {
        reportType,
        startDate,
        endDate,
        regionCode: regionCode || undefined
      });
      await loadJobs();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create report job");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function download(jobId: string) {
    setError(null);
    try {
      await downloadReportJob(token, jobId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to download report");
    }
  }

  return (
    <section className="content-section">
      <Header title="Reports" subtitle="Request CSV exports and track processing status" />
      <form className="report-builder" onSubmit={submit}>
        <label>
          Report
          <select value={reportType} onChange={(event) => setReportType(event.target.value)}>
            <option value="sales_summary">Sales summary</option>
            <option value="outlet_performance">Outlet performance</option>
            <option value="product_mix">Product mix</option>
          </select>
        </label>
        <label>
          Start
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
        <label>
          End
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </label>
        <label>
          Region
          <select value={regionCode} onChange={(event) => setRegionCode(event.target.value)}>
            <option value="">All</option>
            <option value="NE">NE</option>
            <option value="SE">SE</option>
            <option value="MW">MW</option>
            <option value="W">W</option>
          </select>
        </label>
        <button className="primary-button compact" disabled={isSubmitting}>
          <Plus aria-hidden="true" />
          {isSubmitting ? "Queueing" : "Queue report"}
        </button>
        <button type="button" className="secondary-button compact" onClick={loadJobs} title="Refresh jobs">
          <RefreshCw aria-hidden="true" />
          Refresh
        </button>
      </form>

      {error && <div className="error-banner">{error}</div>}

      <DataPanel title={`${jobs?.total ?? 0} report jobs`}>
        <table>
          <thead>
            <tr>
              <th>Report</th>
              <th>Requested by</th>
              <th>Status</th>
              <th>Rows</th>
              <th>Created</th>
              <th>Export</th>
            </tr>
          </thead>
          <tbody>
            {jobs?.data.map((job) => (
              <tr key={job.id}>
                <td>
                  <strong>{labelReportType(job.reportType)}</strong>
                  <span className="subtle-cell">{formatReportParams(job)}</span>
                </td>
                <td>{job.requesterName}</td>
                <td>
                  <StatusBadge status={job.status} />
                </td>
                <td>{job.rowCount}</td>
                <td>{formatDate(job.createdAt)}</td>
                <td>
                  {job.status === "completed" ? (
                    <button className="download-link" onClick={() => void download(job.id)}>
                      <FileDown aria-hidden="true" />
                      CSV
                    </button>
                  ) : (
                    <span className="muted">Pending</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataPanel>
    </section>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={active ? "nav-button active" : "nav-button"} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="section-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </header>
  );
}

function DataPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="data-panel">
      <h2>{title}</h2>
      <div className="table-wrap">{children}</div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SectionState({ title, message }: { title: string; message: string }) {
  return (
    <section className="content-section">
      <Header title={title} subtitle={message} />
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge ${status}`}>{titleCase(status)}</span>;
}

function formatCurrency(value: string | number | null | undefined): string {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  }).format(new Date(value));
}

function titleCase(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function labelReportType(value: string): string {
  return titleCase(value);
}

function formatReportParams(job: ReportJob): string {
  const parts = [
    job.parameters.startDate && `from ${job.parameters.startDate}`,
    job.parameters.endDate && `to ${job.parameters.endDate}`,
    job.parameters.regionCode && `region ${job.parameters.regionCode}`
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : "All available data";
}
