import { __ } from "@/lib/i18n";

/**
 * Traffic Breakdown (Countries / Pages / Browsers) is Pro-only. The free
 * dashboard renders each table as a locked preview: blurred placeholder rows
 * behind a lock + "Upgrade to Pro" overlay. No analytics data is fetched or
 * rendered here in the free plugin.
 */

const UPGRADE_URL =
  "https://wpchathelp.com/pricing/?utm_source=chat_help_plugin&utm_medium=dashboard&utm_campaign=traffic_breakdown";

/* Fake row shapes so each blurred table looks organic, not uniform. */
const PLACEHOLDER_ROWS = [
  { label: 55, views: 60, conv: 45 },
  { label: 78, views: 45, conv: 60 },
  { label: 62, views: 70, conv: 40 },
  { label: 48, views: 55, conv: 65 },
  { label: 70, views: 40, conv: 50 },
  { label: 58, views: 65, conv: 55 },
];

function IconLock({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function PlaceholderRow({ widths }) {
  return (
    <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 px-5 py-3 border-b border-border/60 last:border-b-0">
      <div
        className="h-3.5 rounded bg-muted-foreground/20"
        style={{ width: `${widths.label}%` }}
      />
      <div className="flex justify-end">
        <div
          className="h-3.5 rounded bg-muted-foreground/20"
          style={{ width: `${widths.views}%` }}
        />
      </div>
      <div className="flex justify-end">
        <div
          className="h-3.5 rounded bg-muted-foreground/20"
          style={{ width: `${widths.conv}%` }}
        />
      </div>
    </div>
  );
}

function LockedTableCard({ title, colLabel }) {
  return (
    <div className="bg-card rounded-xl border border-border flex flex-col overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground m-0">{title}</h3>
      </div>

      {/* Header row stays crisp; only the fake data rows are blurred. */}
      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 px-5 py-2 bg-muted/40 border-b border-border">
        <span className="truncate text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {colLabel}
        </span>
        <span className="truncate text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
          {__("Views", "chat-help")}
        </span>
        <span className="truncate text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
          {__("Conversion", "chat-help")}
        </span>
      </div>

      <div className="relative flex-1">
        <div
          aria-hidden="true"
          className="blur-[3px] select-none pointer-events-none"
        >
          {PLACEHOLDER_ROWS.map((widths, i) => (
            <PlaceholderRow key={i} widths={widths} />
          ))}
        </div>

        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-card/40">
          <span className="text-muted-foreground">
            <IconLock />
          </span>
          <p className="text-sm font-semibold text-foreground m-0">
            {__("Pro Feature", "chat-help")}
          </p>
          <a
            href={UPGRADE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg bg-[#00b542] hover:bg-[#009e3a] !text-white text-sm font-semibold px-4 py-2 no-underline transition-colors focus:outline-none focus:ring-2 focus:ring-[#00b542]/40"
          >
            {__("Upgrade to Pro", "chat-help")}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function TablesSection() {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-foreground m-0">
        {__("Traffic Breakdown", "chat-help")}
      </h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <LockedTableCard
          title={__("Countries", "chat-help")}
          colLabel={__("Country", "chat-help")}
        />
        <LockedTableCard
          title={__("Pages", "chat-help")}
          colLabel={__("Page URL", "chat-help")}
        />
        <LockedTableCard
          title={__("Browsers", "chat-help")}
          colLabel={__("Browser", "chat-help")}
        />
      </div>
    </div>
  );
}
