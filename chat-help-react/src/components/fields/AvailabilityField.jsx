import { useState } from "react";
import { ArrowRight } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";

/**
 * Weekly-availability editor, matching the better-chat-support-pro design:
 * a day-selector row + a card with a From/To time picker.
 *
 * Data shape (preserved from the existing chat-help option `opt-availablity`):
 *   { "availablity-monday": { from: "09:00", to: "18:00" }, … }
 *   - a missing/empty day  → online all day (frontend defaults to 00:00–23:59)
 *   - { from:"00:00", to:"00:00" } → offline (unavailable)
 *
 * Colors use the admin theme tokens so it works in light and dark mode.
 */

/* ── day definitions (keys match the saved option) ───────────────────── */
const DAYS = [
  { key: "availablity-sunday", label: "Sunday", short: "Sun" },
  { key: "availablity-monday", label: "Monday", short: "Mon" },
  { key: "availablity-tuesday", label: "Tuesday", short: "Tue" },
  { key: "availablity-wednesday", label: "Wednesday", short: "Wed" },
  { key: "availablity-thursday", label: "Thursday", short: "Thu" },
  { key: "availablity-friday", label: "Friday", short: "Fri" },
  { key: "availablity-saturday", label: "Saturday", short: "Sat" },
];

/* ── helpers ─────────────────────────────────────────────────────────── */
function isOfflineDay(d) {
  if (!d || (!d.from && !d.to)) return false;
  return d.from === "00:00" && d.to === "00:00";
}

const Tip = ({ content, children }) => (
  <Tooltip>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent>{content}</TooltipContent>
  </Tooltip>
);

/**
 * Plain shadcn time input — matches the exact same `<Input type="time">`
 * pattern the schema-driven Date/Datetime field already uses for its own time
 * portion (FieldRenderer.jsx's `DateTimeField`), so From/To here look and
 * behave identically to every other time entry in the admin instead of a
 * bespoke scroll-wheel popup.
 */
function TimeField({ label, value = "", onChange }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <Input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-[130px] font-mono"
      />
    </div>
  );
}

/* ── main component ──────────────────────────────────────────────────── */
export default function AvailabilityField({ value = {}, onChange }) {
  const days = value && typeof value === "object" ? value : {};
  const [activeDay, setActiveDay] = useState(DAYS[1].key);

  const updateDay = (dayKey, field, time) => {
    const current = days[dayKey] ?? { from: "", to: "" };
    onChange({ ...days, [dayKey]: { ...current, [field]: time } });
  };

  const markOffline = (dayKey) =>
    onChange({ ...days, [dayKey]: { from: "00:00", to: "00:00" } });

  const markOnline = (dayKey) => {
    const next = { ...days };
    delete next[dayKey];
    onChange(next);
  };

  const dayData = days[activeDay] ?? { from: "", to: "" };
  const offline = isOfflineDay(dayData);
  const activeLabel = __(
    DAYS.find((d) => d.key === activeDay)?.label ?? "",
    "chat-help",
  );

  return (
    <div className="w-full max-w-3xl">
      {/* ── Day selector row ── */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {DAYS.map(({ key, label, short }) => {
          const d = days[key];
          const isOff = isOfflineDay(d);
          const isActive = key === activeDay;
          const tLabel = __(label, "chat-help");
          const tip = isOff
            ? `${tLabel}: ${__("Offline", "chat-help")}`
            : d?.from && d?.to
              ? `${tLabel}: ${d.from} – ${d.to}`
              : `${tLabel}: ${__("Online (always)", "chat-help")}`;

          return (
            <Tip key={key} content={tip}>
              <button
                type="button"
                onClick={() => setActiveDay(key)}
                className={cn(
                  "flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/40",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground "
                    : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary",
                )}
              >
                <span
                  className={cn(
                    "inline-block size-1.5 shrink-0 rounded-full",
                    isOff
                      ? isActive
                        ? "bg-red-300"
                        : "bg-red-400"
                      : isActive
                        ? "bg-green-300"
                        : "bg-green-500",
                  )}
                />
                {__(short, "chat-help")}
              </button>
            </Tip>
          );
        })}
      </div>

      {/* ── Time picker card ── */}
      <div className="overflow-hidden rounded border border-border bg-card ">
        {/* Card header */}
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-block size-2 rounded-full",
                offline ? "bg-red-400" : "bg-green-500",
              )}
            />
            <span className="text-sm font-semibold text-foreground">
              {activeLabel}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                offline
                  ? "bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-300"
                  : "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300",
              )}
            >
              {offline ? __("Offline", "chat-help") : __("Online", "chat-help")}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {!offline ? (
              <Tip content={__("Mark this day as offline (unavailable)", "chat-help")}>
                <button
                  type="button"
                  onClick={() => markOffline(activeDay)}
                  className="text-muted-foreground transition-colors hover:text-red-500 focus:outline-none"
                >
                  {__("Mark offline", "chat-help")}
                </button>
              </Tip>
            ) : (
              <Tip content={__("Mark this day as online (always available)", "chat-help")}>
                <button
                  type="button"
                  onClick={() => markOnline(activeDay)}
                  className="text-muted-foreground transition-colors hover:text-green-600 focus:outline-none"
                >
                  {__("Mark online", "chat-help")}
                </button>
              </Tip>
            )}
          </div>
        </div>

        {/* Time selectors */}
        <div className="flex flex-wrap items-end gap-4 px-5 py-4">
          <TimeField
            label={__("From", "chat-help")}
            value={dayData.from || ""}
            onChange={(t) => updateDay(activeDay, "from", t)}
          />
          <div className="pb-2 text-muted-foreground/50 select-none">
            <ArrowRight className="size-[18px]" strokeWidth={2} />
          </div>
          <TimeField
            label={__("To", "chat-help")}
            value={dayData.to || ""}
            onChange={(t) => updateDay(activeDay, "to", t)}
          />
        </div>

        {/* Helper text */}
        <div className="-mt-1 px-5 pb-4">
          <p className="m-0 text-xs leading-snug text-muted-foreground">
            {__(
              "Set your daily availability using 24-hour format (e.g. 09:00 to 18:00).",
              "chat-help",
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
