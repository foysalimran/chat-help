import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Maximize2,
  MessageCircleWarning,
  Minimize2,
  Monitor,
  RotateCw,
  Smartphone,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";
import { isRecordId } from "@/lib/restPath";

const dfs = window.chatHelpAdmin || {};

// Matches PreviewRest::PREVIEW_UNIQUE_ID on the PHP side — the id
// `Template::content()` renders onto the widget root (`#chat_help_button_{id}`).
const PREVIEW_UNIQUE_ID = "chp_admin_preview";
const PREVIEW_ROOT_SELECTOR = `#chat_help_button_${PREVIEW_UNIQUE_ID}`;

// Debounce the full PHP re-render so typing doesn't fire a request per
// keystroke, while still feeling live (WordPress's own Customizer preview
// debounces on the same order of magnitude).
const DEBOUNCE_MS = 200;

// Virtual viewport widths the widget is rendered at inside the iframe, then
// scaled to fit. Rendering at the preview column's own (~440px) width would
// make every `@media` rule resolve as mobile, so desktop-only settings would
// never be visible here.
const DEVICES = {
  // 768px, not a full 1280: the widget's own mobile breakpoint is
  // `max-width: 767px` (32 rules in the frontend CSS), so 768 is the NARROWEST
  // width that still renders as desktop — and the narrower the frame, the less
  // it has to shrink to fit. At 1280 the column showed it at 31%, too small to
  // judge anything by; 768 lands near 55%.
  desktop: { width: 768 },
  mobile: { width: 420 },
};

/**
 * The wp-admin content column the expanded panel fills — right of the admin
 * menu, below the toolbar.
 *
 * Measured from `#wpcontent` and the toolbar's real height rather than
 * hardcoding 160/32px, so a folded menu, the responsive breakpoints and a
 * hidden toolbar all resolve on their own. Falls back to the whole viewport
 * when wp-admin's markup isn't there.
 */
function measureContentBox() {
  if (typeof document === "undefined") return null;
  const bar = document.getElementById("wpadminbar");
  const top = bar ? bar.getBoundingClientRect().height : 0;
  const content = document.getElementById("wpcontent");
  if (!content) {
    return { left: 0, width: window.innerWidth, top };
  }
  const rect = content.getBoundingClientRect();
  return { left: rect.left, width: rect.width, top };
}

// Vertical space the docked stage leaves free so the whole sticky preview
// column stays inside the viewport. The column is `position: fixed` while
// scrolled (see StickyColumn), so it is anchored to the viewport rather than
// the page flow — on a laptop-height screen a full-height stage plus this
// panel's own header, note and padding would run off the bottom. Only bites
// when the viewport is short; tall screens keep the full height.
const STICKY_STAGE_RESERVE = 322;

// Never shrink below this, even on a very short viewport — a preview a couple
// of rows tall is not worth showing.
const MIN_PREVIEW_HEIGHT = 280;

// Stage height while docked in the settings column. Tall enough to show an
// opened chat panel plus the bubble beneath it without clipping — at 450 the
// multi-agent list ran off the bottom edge.
const PREVIEW_HEIGHT = 560;

function applyInstantVars(iframe, values) {
  try {
    const doc = iframe.contentDocument;
    const root = doc?.querySelector(PREVIEW_ROOT_SELECTOR);
    if (!root) return;
    const posKey = values["bubble-position"] || "right_bottom";
    const pos = values[posKey] || {};
    const unit = pos.unit || "px";
    const colors = values.color_settings || {};
    root.style.setProperty("--wHelp-color-primary", colors.primary || "#0b5a51");
    root.style.setProperty("--wHelp-color-secondary", colors.secondary || "#0b5a51");
    root.style.setProperty("--right_bottom_value_bottom", `${pos.bottom ?? 25}${unit}`);
    root.style.setProperty("--right_bottom_value_right", `${pos.right ?? 30}${unit}`);
    root.style.setProperty("--left_bottom_value_bottom", `${pos.bottom ?? 25}${unit}`);
    root.style.setProperty("--left_bottom_value_left", `${pos.left ?? 30}${unit}`);
    root.style.setProperty("--right_middle_value_right", `${pos.right ?? 0}${unit}`);
    root.style.setProperty("--left_middle_value_left", `${pos.left ?? 0}${unit}`);
    root.style.setProperty(
      "--bubble_button_tooltip_background",
      values.bubble_button_tooltip_background || "#f5f7f9",
    );
    root.style.setProperty(
      "--bubble_button_tooltip_width",
      `${values.bubble_button_tooltip_width ?? 190}px`,
    );
  } catch {
    /* iframe not ready yet — the next debounced render will cover it */
  }
}

// Scripts must render AFTER the widget markup, not in <head>: the real
// frontend script queries `.wHelp-bubble` at its top level (no ready/
// DOMContentLoaded wrapper) and relies entirely on running after the widget
// HTML already exists in the DOM (true on the real site because both are
// footer-hooked, widget first). Putting scripts in <head> would run them
// before <body> parses, so `querySelectorAll` finds nothing and no click
// handler ever binds.
function buildDoc(head, body, foot) {
  return `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${body}${foot}</body></html>`;
}

// Layouts that don't need a single agent's WhatsApp number/group at the top
// level: "Disable Chat" never renders the widget at all, and the multi-agent
// layouts collect a number per agent instead of the shared `opt-number`/
// `opt-group` fields checked here.
const SKIP_WHATSAPP_CHECK_LAYOUTS = ["off", "multi", "multi_agent_form"];

/**
 * The real frontend silently renders a broken/empty chat link when the
 * WhatsApp number (or group link) is missing — rather than reproduce that in
 * the preview, surface it as an explicit notice so the admin knows *why*
 * nothing useful is showing.
 */
function whatsappRequirementMessage(values) {
  if (SKIP_WHATSAPP_CHECK_LAYOUTS.includes(values.chat_layout)) return null;
  const isGroup = values.type_of_whatsapp === "group";
  if (isGroup) {
    return values["opt-group"]
      ? null
      : __(
          "WhatsApp Group link is required to display the preview. Please enter a valid WhatsApp group link.",
          "chat-help",
        );
  }
  return values["opt-number"]
    ? null
    : __(
        "WhatsApp Number is required to display the preview. Please enter a valid WhatsApp number.",
        "chat-help",
      );
}

/**
 * Renders the REAL frontend widget inside a sandboxed iframe — the same
 * `Template`/`Buttons` PHP classes, compiled CSS and jQuery script the live
 * site uses — via `PreviewRest`. Unsaved edits are posted on every change
 * (debounced) and merged server-side against the real saved option/post meta
 * without ever being persisted.
 */
export default function LiveWidgetPreviewFrame({
  mode,
  optionKey,
  widgetId,
  values = {},
  // `autoExpand`: mount straight into the full-screen overlay. Used below
  // 1200px, where there is no room for the inline column and the same preview
  // opens as a popup instead.
  autoExpand = false,
  // Reports the expanded state so a compact-mode parent can unmount this
  // instance once the close animation has finished.
  onExpandedChange,
}) {
  const iframeRef = useRef(null);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  // The last document written into the iframe. Kept so it can be put back
  // whenever the element itself is replaced (see the restore effect below).
  const docRef = useRef("");
  const stageRef = useRef(null);
  const [loading, setLoading] = useState(true);
  // First paint gets the skeleton; every refresh after it keeps the existing
  // frame visible under a thin progress bar instead of blanking.
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [device, setDevice] = useState("desktop");
  // `closing` drives the exit animation: a close request flips it on so the
  // panel animates OUT, and only then does `expanded` actually go false — so it
  // never just blinks away. ANIM_MS matches the CSS duration below.
  const ANIM_MS = 200;
  const [expanded, setExpanded] = useState(autoExpand);
  const [closing, setClosing] = useState(false);
  // Seeded when opening (not in an effect) so the panel's FIRST painted frame
  // is already at the right box — otherwise it paints once full-viewport and
  // then snaps into the column.
  // Seeded synchronously when mounting expanded, so the popup's first painted
  // frame is already at the right box instead of flying in from the fallback.
  const [contentBox, setContentBox] = useState(() =>
    autoExpand ? measureContentBox() : null,
  );

  const openExpanded = () => {
    setContentBox(measureContentBox());
    setExpanded(true);
    onExpandedChange?.(true);
  };

  // Stable identity so the Esc listener below can depend on it without
  // re-subscribing on every render.
  const closeExpanded = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      setExpanded(false);
      // After the exit animation, so a compact parent unmounts us on the frame
      // the popup actually disappears rather than part-way through.
      onExpandedChange?.(false);
    }, ANIM_MS);
  }, [onExpandedChange]);

  const endpoint =
    mode === "widget"
      ? `${dfs.restUrl}/preview/widgets/${isRecordId(widgetId) ? encodeURIComponent(String(widgetId)) : "new"}`
      : `${dfs.restUrl}/preview/settings/${optionKey}`;

  // Recomputed on every `values` change so the notice appears/disappears
  // immediately as the admin types — no debounce, unlike the full re-render.
  const whatsappNotice = useMemo(() => whatsappRequirementMessage(values), [values]);

  // Instant CSS-variable patch — runs on every values change, no debounce.
  useEffect(() => {
    if (iframeRef.current) applyInstantVars(iframeRef.current, values);
  }, [values]);

  // Debounced full re-render — picks up everything else (layout switches,
  // text, images, agent/form list edits). Skipped entirely while the
  // WhatsApp number/group is missing — there's nothing useful to render, and
  // the notice below takes over the whole preview area instead.
  useEffect(() => {
    if (whatsappNotice) {
      abortRef.current?.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
      setLoading(false);
      setError(false);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setError(false);
      // Flip back to loading for THIS render pass. Without it `loading` went
      // false after the first load and never returned, so the progress bar —
      // which only shows while loading — never appeared on a settings change
      // or a manual refresh.
      setLoading(true);
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WP-Nonce": dfs.nonce },
        body: JSON.stringify({ values }),
        signal: controller.signal,
      })
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          const iframe = iframeRef.current;
          if (!iframe) return;
          docRef.current = buildDoc(d.head || "", d.body || "", d.foot || "");
          iframe.srcdoc = docRef.current;
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setError(true);
          setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [endpoint, values, reloadTick, whatsappNotice]);

  // ── Device / scale ─────────────────────────────────────────────────────
  // The preview column is far narrower than any real viewport, so rendering
  // the widget at the column's own width would make every `@media` rule
  // resolve as mobile. The frame is rendered at a real device width and scaled
  // down to fit instead, which keeps breakpoints honest — the same thing the
  // WordPress Customizer's preview does.
  const [stageWidth, setStageWidth] = useState(0);
  const [stageHeight, setStageHeight] = useState(PREVIEW_HEIGHT);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    // Measured before first paint (layout effect, not effect) so the unscaled
    // frame is never shown, even for a single frame.
    const measure = () => {
      if (el.clientWidth > 0) setStageWidth(el.clientWidth);
      if (el.clientHeight > 0) setStageHeight(el.clientHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [expanded]);

  // One width per device, docked or expanded. Widening desktop to 1280 in full
  // screen was tried and undone: it shrank the frame relative to the stage and
  // turned the gutter tint into two heavy bands.
  const frameWidth = DEVICES[device].width;
  const measured = stageWidth > 0;
  // Never upscale past 1:1 — a 390px mobile frame blown up would misrepresent
  // what a visitor sees.
  const scale = measured ? Math.min(1, stageWidth / frameWidth) : 1;
  const scalePct = Math.round(scale * 100);
  // Frame narrower than the stage, i.e. gutters show either side of it.
  const hasGutters = measured && frameWidth * scale < stageWidth - 1;
  // Frame narrower than the stage: outline it and dim the gutters so the real

  // Re-apply the rendered document whenever the iframe element is not showing
  // it. `srcdoc` is written imperatively, so it is NOT part of React's tree: a
  // remount — or the reparent that entering/leaving full screen causes, since
  // that portals this subtree onto <body> — hands back a blank iframe that
  // nothing would otherwise refill. Runs after every render and is a no-op
  // unless the two have actually diverged.
  useLayoutEffect(() => {
    const el = iframeRef.current;
    if (!el || !docRef.current) return;
    if (el.srcdoc !== docRef.current) el.srcdoc = docRef.current;
  });

  // Keep the panel inside the content column as the window resizes.
  useLayoutEffect(() => {
    if (!expanded) return undefined;
    const measure = () => setContentBox(measureContentBox());
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [expanded]);

  // Esc leaves full screen.
  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeExpanded();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, closeExpanded]);

  // Inset the panel inside wp-admin's content column, so the admin menu and
  // toolbar stay visible and usable instead of the preview taking the screen.
  const GAP = 12;
  const expandedStyle =
    expanded && contentBox
      ? {
          position: "fixed",
          top: contentBox.top + GAP,
          bottom: GAP,
          left: contentBox.left + GAP,
          width: Math.max(0, contentBox.width - GAP * 2),
        }
      : undefined;

  const iconBtn =
    "flex size-6 items-center justify-center rounded transition-colors cursor-pointer";

  const card = (
    <>
      {expanded && (
        <div
          className={cn(
            "fixed z-99998 bg-black/60 backdrop-blur-sm duration-200 fill-mode-forwards",
            closing ? "animate-out fade-out-0" : "animate-in fade-in-0",
          )}
          style={
            contentBox
              ? {
                  top: contentBox.top,
                  bottom: 0,
                  left: contentBox.left,
                  width: contentBox.width,
                }
              : { inset: 0 }
          }
          onClick={closeExpanded}
          aria-hidden="true"
        />
      )}
      <div
        className={cn(
          "flex flex-col gap-2 overflow-hidden rounded-xl border border-border bg-card py-3",
          expanded &&
            "z-99999 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] ring-1 ring-black/10 duration-200 fill-mode-forwards",
          // Fade + zoom on enter and exit (opacity/transform only, so it stays
          // GPU-friendly), matching a shadcn dialog.
          expanded &&
            (closing
              ? "animate-out fade-out-0 zoom-out-95"
              : "animate-in fade-in-0 zoom-in-95"),
          // Only when wp-admin's column can't be measured: fill the window.
          expanded && !contentBox && "fixed inset-3",
        )}
        style={expandedStyle}
      >
        <div className="flex items-center justify-between gap-2 px-3">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {__("Live Preview", "chat-help")}
            </span>
            {/* Says out loud what the frame is doing, so a shrunken desktop
                view reads as "zoomed out" rather than "broken". */}
            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground/70">
              {frameWidth}px · {scalePct}%
            </span>
          </div>
          <div className="flex items-center gap-1">
            {[
              ["desktop", __("Desktop preview", "chat-help")],
              ["mobile", __("Mobile preview", "chat-help")],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDevice(id)}
                title={label}
                aria-pressed={device === id}
                className={cn(
                  iconBtn,
                  device === id
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {id === "desktop" ? (
                  <Monitor className="size-3.5" />
                ) : (
                  <Smartphone className="size-3.5" />
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => (expanded ? closeExpanded() : openExpanded())}
              title={
                expanded
                  ? __("Exit full screen (Esc)", "chat-help")
                  : __("Full screen — see it at full size", "chat-help")
              }
              aria-pressed={expanded}
              className={cn(
                iconBtn,
                "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {expanded ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              title={__("Refresh preview", "chat-help")}
              className={cn(
                iconBtn,
                "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <RotateCw className="size-3.5" />
            </button>
            {/* Only in the expanded panel, where there is an overlay to
                dismiss (Esc and click-away close it too). */}
            {expanded && (
              <button
                type="button"
                onClick={closeExpanded}
                title={__("Close preview (Esc)", "chat-help")}
                aria-label={__("Close preview", "chat-help")}
                className={cn(
                  iconBtn,
                  "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div
          ref={stageRef}
          className={cn(
            "relative w-full overflow-hidden border-t border-b bg-muted/20",
            expanded && "min-h-0 flex-1",
          )}
          // Capped at PREVIEW_HEIGHT but allowed to shrink on short viewports,
          // clamped so it never becomes a sliver. Tall screens are unaffected.
          style={
            expanded
              ? undefined
              : {
                  height: `clamp(${MIN_PREVIEW_HEIGHT}px, calc(100vh - ${STICKY_STAGE_RESERVE}px), ${PREVIEW_HEIGHT}px)`,
                }
          }
        >
          {whatsappNotice ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background p-4 text-center">
              <MessageCircleWarning className="size-6 text-amber-600 dark:text-amber-400" />
              <p className="m-0 text-sm font-medium text-amber-700 dark:text-amber-400">
                {whatsappNotice}
              </p>
            </div>
          ) : (
            <>
              {/* First load: full skeleton — there is no content to preserve. */}
              {loading && !hasLoadedOnce && (
                <div className="absolute inset-0 z-10 flex flex-col gap-3 bg-background p-4">
                  <Skeleton className="h-8 w-2/3" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-8 w-1/2" />
                </div>
              )}
              {/* Every refresh after that: keep the frame on screen and run a
                  thin indeterminate bar across the top, so a settings change
                  reads as "updating" rather than flashing empty. */}
              {loading && hasLoadedOnce && (
                <div
                  className="absolute inset-x-0 top-0 z-10 h-0.75 overflow-hidden bg-primary/15"
                  role="progressbar"
                  aria-label={__("Refreshing preview", "chat-help")}
                >
                  <div className="ch-preview-progress-bar" />
                </div>
              )}
              {error && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background p-4 text-center">
                  <AlertCircle className="size-5 text-destructive" />
                  <p className="m-0 text-sm text-muted-foreground">
                    {__("Couldn't load the preview.", "chat-help")}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setReloadTick((t) => t + 1)}
                  >
                    {__("Try again", "chat-help")}
                  </Button>
                </div>
              )}
            </>
          )}
          <iframe
            ref={iframeRef}
            title={__("Chat widget live preview", "chat-help")}
            className="absolute top-0 border-0"
            style={{
              width: frameWidth,
              // Undo the scale so the frame still fills the stage vertically.
              height: (stageHeight || PREVIEW_HEIGHT) / scale,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              left: Math.max(0, (stageWidth - frameWidth * scale) / 2),
              // Tints everything outside the frame (clipped by the stage's
              // `overflow-hidden`), so the viewport reads as the page and the
              // surround as inert — the reference's exact treatment.
              //
              // Deliberately NO `outline` here. That hairline was the actual
              // problem: drawn ON the boundary in a colour darker than the page
              // and the gutter both, it read as a hard rule down each side. The
              // tone step between white frame and grey gutter is edge enough.
              boxShadow: hasGutters ? "0 0 0 9999px rgba(0,0,0,0.05)" : undefined,
              visibility:
                whatsappNotice || !measured ? "hidden" : "visible",
            }}
            sandbox="allow-scripts allow-forms allow-same-origin"
            onLoad={() => {
              setLoading(false);
              setHasLoadedOnce(true);
            }}
          />
        </div>

        {/* The scale note only appears when the frame is actually zoomed out —
            at 1:1 there is nothing to explain. */}
        <p className="m-0 px-3 text-[11px] leading-snug text-muted-foreground">
          {__(
            "Your unsaved settings, live — interact with it like a visitor.",
            "chat-help",
          )}
          {scale < 0.99 && (
            <>
              {" "}
              {__("Shown at", "chat-help")} {scalePct}%{" "}
              {__(
                "to fit — open full screen for a true-to-size view.",
                "chat-help",
              )}
            </>
          )}
        </p>
      </div>
    </>
  );

  // Expanded renders through a portal on <body>, and it has to.
  //
  // `StickyColumn` gives its overlay `position: fixed` with no z-index once the
  // page scrolls, which makes it a stacking context. Every z-index inside is
  // then resolved WITHIN that context, so the panel's z-99999 competes as
  // `z-auto` against the settings toolbar's own sticky `z-20` context — and
  // loses, whatever number it carries. The toolbar paints over the panel.
  // A portal takes the panel out of that chain entirely.
  //
  // The cost is that the iframe reparents and reloads on toggle. Worth it: the
  // alternative is a panel with its own toolbar hidden behind the page's.
  if (expanded) return createPortal(card, document.body);

  return card;
}
