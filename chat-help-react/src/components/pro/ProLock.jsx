/**
 * Pro-feature locking UI primitives for the free plugin.
 *
 * The free admin renders the *same* schema as Chat Help Pro so users can see
 * every feature, but anything the REST layer marked Pro-only comes back stamped
 * with `pro: true` (whole section/tab/field) or `pro_options: [...]` (specific
 * choices inside a field). These render those as read-only previews: the real
 * control is shown, visually dimmed, non-interactive, and tagged with a "PRO"
 * badge. `LockedControl` itself is still inert — no click-through — but a
 * whole Pro-locked section (e.g. Webhooks) additionally shows
 * section's own content column (not a page-level dialog), since a fully-locked
 * page benefits from an explicit upsell in a way a single dimmed field doesn't.
 *
 * Enforcement is defence-in-depth: even if a locked control were somehow driven,
 * `AbstractRestController::strip_pro_keys()` drops the key server-side, so no Pro
 * functionality is ever executed or persisted.
 *
 * The predicates (`isProOption`, `isPro`, `noopChange`) live in `@/lib/proLock`.
 */

import { Crown, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { __, sprintf } from "@/lib/i18n";

const UPGRADE_URL =
  "https://wpchathelp.com/pricing/?utm_source=chat_help_plugin&utm_medium=upgrade_card&utm_campaign=pro_lock";

/** Small uppercase "PRO" chip. `floating` pins it to a card's top-right corner. */
export function ProBadge({ className, floating = false }) {
  return (
    <span
      aria-label={__("Pro feature", "chat-help")}
      className={cn(
        // Gold, with the crown the upgrade dialog already uses. In grey on a
        // grey row it was the same colour as the disabled label beside it, so
        // the one element meant to say "this is available, elsewhere" read as
        // more disabled text.
        "inline-flex select-none items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-amber-700 ring-1 ring-inset ring-amber-300/70",
        "dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
        floating && "absolute right-1 top-1 z-10 ",
        className,
      )}
    >
      <Crown className="size-2.5" fill="currentColor" aria-hidden="true" />
      {__("Pro", "chat-help")}
    </span>
  );
}

/**
 * Make a subtree a read-only preview: dimmed, not focusable, and immune to
 * pointer/keyboard interaction. `inert` also removes descendants from the a11y
 * tree and tab order; pointer-events + tabIndex keep the behaviour correct on
 * browsers that predate it.
 */
export function LockedControl({ children, className }) {
  return (
    <div
      inert=""
      aria-disabled="true"
      tabIndex={-1}
      className={cn(
        "pointer-events-none select-none opacity-60 [&_*]:cursor-not-allowed",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Always-visible "Upgrade to Pro" overlay for a whole Pro-locked section:
 * a centered card (crown, heading, one-line pitch, CTA out to the pricing
 * page) floated over the section's own content column with a translucent
 * backdrop — visually a popup, but scoped to the section instead of covering
 * the whole admin like a Dialog would. The parent supplies the positioning
 * context (`relative` wrapper around the locked fields).
 *
 * `feature` names the locked section in the pitch (e.g. "Webhooks"); omit it
 * for a generic pitch. `onClose` (optional) renders an ✕ so users can peek at
 * the locked fields behind; the caller owns that state.
 */
export function UpgradeToProOverlay({ feature, className }) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-20 flex items-center justify-center bg-background/60 p-4",
        className,
      )}
    >
      {/* sticky keeps the card in view while the (taller) locked content
          behind it scrolls, so it reads as centered at any scroll position. */}
      <div className="sticky top-1/4 flex w-full max-w-sm flex-col items-center gap-4 rounded-md border border-border bg-card px-6 py-8 text-center shadow-lg">
        <Crown className="size-12 text-orange-500" fill="currentColor" />
        <h2 className="m-0 text-xl font-semibold text-foreground">
          {__("Upgrade to Pro", "chat-help")}
        </h2>
        <p className="m-0 text-sm text-muted-foreground max-w-[30ch] mx-auto">
          {feature
            ? sprintf(
                /* translators: %s: locked feature name, e.g. "Webhooks". */
                __(
                  "Unlock %s and take your WhatsApp chat experience to the next level with Chat Help Pro.",
                  "chat-help",
                ),
                feature,
              )
            : __(
                "Unlock advanced features and take your WhatsApp chat experience to the next level with Chat Help Pro.",
                "chat-help",
              )}
        </p>
        <a
          href={UPGRADE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-primary text-sm font-semibold !text-primary-foreground px-5 py-2.5 no-underline transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring/50"
        >
          <Crown className="size-4" fill="currentColor" />
          {__("Upgrade to Pro", "chat-help")}
        </a>
      </div>
    </div>
  );
}
