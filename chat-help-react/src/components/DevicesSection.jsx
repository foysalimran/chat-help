import { Chart as ChartJS, ArcElement, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { Skeleton } from "@/components/ui/skeleton";

ChartJS.register(ArcElement, Tooltip);

function DesktopIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}
function MobileIcon() {
  return (
    <svg width="18" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  );
}
function OtherIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="9" height="9" rx="1" />
      <rect x="13" y="2" width="9" height="9" rx="1" />
      <rect x="2" y="13" width="9" height="9" rx="1" />
      <path d="M17.5 13v3.5M13 17.5h3.5M17.5 21v-0.5M21 17.5h-0.5" />
    </svg>
  );
}

const DEVICE_CONFIG = {
  desktop: {
    label: "Desktop",
    icon: <DesktopIcon />,
    iconColor: "text-blue-500",
    colors: ["#93c5fd", "#3b82f6", "#1e3a8a"],
  },
  mobile: {
    label: "Mobile",
    icon: <MobileIcon />,
    iconColor: "text-green-500",
    colors: ["#86efac", "#22c55e", "#14532d"],
  },
  other: {
    label: "Others",
    icon: <OtherIcon />,
    iconColor: "text-purple-500",
    colors: ["#c4b5fd", "#8b5cf6", "#4c1d95"],
  },
};

const STAT_ROWS = [
  { key: "views",       label: "View",        dotIdx: 0 },
  { key: "conversions", label: "Conversion",   dotIdx: 1 },
  { key: "visitors",    label: "Visitors",     dotIdx: 2 },
];

function DeviceCard({ deviceKey, stats, loading }) {
  const cfg = DEVICE_CONFIG[deviceKey];
  const values = [stats.views, stats.conversions, stats.visitors];
  const total  = values.reduce((a, b) => a + b, 0);

  const donutData = {
    datasets: [{
      data: total > 0 ? values : [1],
      backgroundColor: total > 0 ? cfg.colors : ["#e5e7eb"],
      borderWidth: 0,
      hoverOffset: 2,
    }],
  };

  const donutOptions = {
    cutout: "68%",
    plugins: { legend: { display: false }, tooltip: { enabled: total > 0 } },
    animation: { duration: 600 },
  };

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col items-center">
      {/* Donut */}
      <div className="relative mb-4" style={{ width: 110, height: 110 }}>
        {loading ? (
          <Skeleton className="absolute inset-0 h-full w-full rounded-full" />
        ) : (
          <>
            <Doughnut data={donutData} options={donutOptions} />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
              <span className={cfg.iconColor}>{cfg.icon}</span>
              <span className="text-xs font-semibold text-foreground">{cfg.label}</span>
            </div>
          </>
        )}
      </div>

      {/* Stats */}
      <div className="w-full space-y-2">
        {STAT_ROWS.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span
                className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: cfg.colors[row.dotIdx] }}
              />
              <span className="truncate">{row.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-foreground">
              {loading ? "—" : stats[row.key].toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DevicesSection({ deviceData, loading }) {
  const empty = { views: 0, conversions: 0, visitors: 0 };
  const data  = deviceData || { desktop: empty, mobile: empty, other: empty };

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-foreground m-0">Devices</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["desktop", "mobile", "other"].map((d) => (
          <DeviceCard key={d} deviceKey={d} stats={data[d] || empty} loading={loading} />
        ))}
      </div>
    </div>
  );
}
