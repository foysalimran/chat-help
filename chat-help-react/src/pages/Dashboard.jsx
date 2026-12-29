import { useEffect, useState, useCallback } from "react";
import { restUrl as buildRestUrl } from "@/lib/utils";
import TrendlineChart from "../components/TrendlineChart.jsx";
import DevicesSection from "../components/DevicesSection.jsx";
import TablesSection from "../components/TablesSection.jsx";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PERIODS = [
  { value: "this_week", label: "This Week" },
  { value: "last_week", label: "Last Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
  { value: "custom", label: "Custom Date" },
];

/* ─── Icons ─────────────────────────────────────────────── */
function IconVisitor({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function IconView({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconConversion({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.36 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16.92z" />
    </svg>
  );
}
function IconRate({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}
function IconLeads({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        animation: "ch-spin 0.8s linear infinite",
        display: "inline-block",
      }}
    >
      <style>{`@keyframes ch-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      <path d="M19.933 13.041a8 8 0 1 1-9.925-8.788c3.899-1 7.935 1.007 9.425 4.747" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

/* ─── Stat Card ─────────────────────────────────────────── */
/* One accent per metric, applied as a tinted icon tile rather than a coloured
   left border — the same stat card Domain For Sale uses, so the two dashboards
   read as one product family. The hex is used directly (not a Tailwind class)
   because the tile's background is the same colour at 10% alpha. */
const CARD_COLORS = {
  Visitor: "#6366f1",
  Views: "#a855f7",
  Conversion: "#22c55e",
  "Conversion Rate": "#3b82f6",
  "Total Leads": "#f59e0b",
};

function StatCard({ label, value, icon, loading }) {
  const color = CARD_COLORS[label] || "var(--muted-foreground)";
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex items-center justify-between gap-3 px-6 py-5">
        <div className="min-w-0 flex-1">
          <p className="m-0 mb-1.5 text-[13px] font-medium text-muted-foreground">
            {label}
          </p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className="m-0 truncate text-3xl font-bold text-foreground">
              {value}
            </p>
          )}
        </div>
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: `${color}1a`, color }}
        >
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

/* ─── Filter Select ─────────────────────────────────────── */
/* The shared shadcn Select, not a bare <select>: a native control cannot be
   themed to match the rest of the system (and WordPress's forms.css restyles
   it out from under us anyway). */
function FilterSelect({ value, onChange, children, label }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 min-w-[180px] bg-card" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

/* ─── App ───────────────────────────────────────────────── */
const defaultStats = {
  visitors: 0,
  views: 0,
  conversions: 0,
  conversion_rate: "0.00",
  total_leads: 0,
};

/**
 * Reports read daily summaries, which are brought up to date when the dashboard
 * loads. Totals are partial while an upgrade imports existing data.
 */
function DataStatusNotice({ status }) {
  if (!status) return null;

  if (status.backfilling) {
    return (
      <p className="m-0 text-sm text-muted-foreground" role="status">
        Importing your existing analytics ({status.progress}%). Totals are
        partial until this finishes, usually within a few minutes.
      </p>
    );
  }

  if (!status.updated_at) return null;

  return (
    <p className="m-0 text-xs text-muted-foreground">
      Last updated:{" "}
      {new Date(status.updated_at * 1000).toLocaleString()}
    </p>
  );
}

function Dashboard() {
  const {
    restUrl,
    nonce,
    widgets = [],
    hasGlobalChat = false,
  } = window.chatHelpDashboard || {};

  const [stats, setStats] = useState(defaultStats);
  const [chartData, setChartData] = useState(null);
  const [deviceData, setDeviceData] = useState(null);
  const [period, setPeriod] = useState("this_week");
  const [widgetId, setWidgetId] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [deviceLoading, setDeviceLoading] = useState(true);
  // First load vs refresh. Changing the chat or the period refetches
  // everything, and swapping the whole screen back to skeletons each time lost
  // the numbers the reader was comparing against. After the first load the
  // figures stay put and a progress bar carries the "updating".
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  const refreshing = firstLoadDone && (loading || chartLoading || deviceLoading);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams({ period, widget_id: widgetId });
    if (period === "custom" && customFrom && customTo) {
      params.set("date_from", customFrom);
      params.set("date_to", customTo);
    }
    return params;
  }, [period, widgetId, customFrom, customTo]);

  const fetchAll = useCallback(async () => {
    if (!restUrl) return;
    const params = buildParams();
    const headers = { "X-WP-Nonce": nonce };
    const opts = { headers, credentials: "same-origin" };

    setLoading(true);
    setChartLoading(true);
    setDeviceLoading(true);

    // Traffic Breakdown tables are Pro-only, so /analytics/tables is not fetched.
    const [statsRes, chartRes, deviceRes] = await Promise.allSettled([
      fetch(buildRestUrl(restUrl, "/analytics", params), opts),
      fetch(buildRestUrl(restUrl, "/analytics/chart", params), opts),
      fetch(buildRestUrl(restUrl, "/analytics/devices", params), opts),
    ]);

    if (statsRes.status === "fulfilled" && statsRes.value.ok)
      setStats(await statsRes.value.json());
    setLoading(false);

    if (chartRes.status === "fulfilled" && chartRes.value.ok)
      setChartData(await chartRes.value.json());
    setChartLoading(false);

    if (deviceRes.status === "fulfilled" && deviceRes.value.ok)
      setDeviceData(await deviceRes.value.json());
    setDeviceLoading(false);
    setFirstLoadDone(true);
  }, [restUrl, nonce, buildParams]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const cards = [
    {
      label: "Visitor",
      value: Number(stats.visitors).toLocaleString(),
      icon: <IconVisitor size={24} />,
    },
    {
      label: "Views",
      value: Number(stats.views).toLocaleString(),
      icon: <IconView size={24} />,
    },
    {
      label: "Conversion",
      value: Number(stats.conversions).toLocaleString(),
      icon: <IconConversion size={24} />,
    },
    {
      label: "Conversion Rate",
      value: `${stats.conversion_rate}%`,
      icon: <IconRate size={24} />,
    },
    {
      label: "Total Leads",
      value: Number(stats.total_leads).toLocaleString(),
      icon: <IconLeads size={24} />,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px] space-y-6">
      {/* Analytics row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground m-0 p-0">
            Analytics
          </h2>
          {loading && !firstLoadDone && (
            <span className="text-muted-foreground">
              <IconSpinner />
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            value={widgetId}
            onChange={setWidgetId}
            label="Floating chat"
          >
            <SelectItem value="all">All Floating Chat</SelectItem>
            {hasGlobalChat && <SelectItem value="0">Global Chat</SelectItem>}
            {widgets.map((w) => (
              <SelectItem key={w.id} value={String(w.id)}>
                {w.title}
              </SelectItem>
            ))}
          </FilterSelect>

          <FilterSelect value={period} onChange={setPeriod} label="Date range">
            {PERIODS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </FilterSelect>
          {period === "custom" && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                From
                <Input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-10 w-auto bg-card"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                To
                <Input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-10 w-auto bg-card"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {refreshing && <ProgressBar className="-mt-2" />}

      <DataStatusNotice status={stats.data_status} />

      {/* Stat cards — five across on wide screens, wrapping below that. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} loading={loading && !firstLoadDone} />
        ))}
      </div>

      {/* Trendline chart — full width */}
      <TrendlineChart chartData={chartData} loading={chartLoading && !firstLoadDone} />

      {/* Devices section */}
      <DevicesSection deviceData={deviceData} loading={deviceLoading && !firstLoadDone} />

      {/* Tables section — Pro-locked preview */}
      <TablesSection />
    </div>
  );
}

export default Dashboard;
