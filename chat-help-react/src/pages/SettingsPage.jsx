import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useLocation } from "react-router-dom";
import { ROUTES } from "../routes";
import {
  Menu,
  Save,
  Check,
  RotateCcw,
  Trash2,
  EllipsisVertical,
  Eye,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import SectionSidebar from "@/components/settings/SectionSidebar";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton";
import ErrorBoundary from "@/components/ErrorBoundary";
import FieldRenderer from "@/components/fields/FieldRenderer";
import OnboardingWizard from "@/components/OnboardingWizard";
import { UpgradeToProOverlay } from "@/components/pro/ProLock";
import { SectionTabCollapseContext } from "@/lib/sectionTabCollapseContext";
import { collectFieldDefaults } from "@/lib/fieldDefaults";
import { sectionTabIcon } from "@/lib/sectionTabIcon";
import { buildModel } from "@/lib/settingsModel";
import { getCachedSchema, setCachedSchema } from "@/lib/settingsSchemaCache";
import { isVisible } from "@/lib/dependency";
import LiveWidgetPreviewFrame from "@/components/preview/LiveWidgetPreviewFrame";
import LivePreviewToggle from "@/components/preview/LivePreviewToggle";
import StickyColumn from "@/components/StickyColumn";
import { useSaveShortcut } from "@/hooks/useSaveShortcut";
import { useResponsiveCollapse } from "@/hooks/useResponsiveCollapse";
import { useLivePreviewVisible } from "@/hooks/useLivePreviewVisible";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";

const dfs = window.chatHelpAdmin || {};

/** Resolve the current route's settings config (option key + page title). */
function useRouteConfig() {
  const location = useLocation();
  const route =
    ROUTES.find((r) => r.path === location.pathname) ||
    ROUTES.find((r) => r.optionKey) ||
    {};
  return {
    optionKey: route.optionKey || "ch_settings",
    pageTitle: route.title || __("Settings", "chat-help"),
  };
}


// Remembers the last-opened settings section across visits. Suffixed per option
// key so each settings page tracks its own active section independently.
const tabStorageKey = (optionKey) => `chp_settings_active_section_${optionKey}`;
const sidebarStorageKey = (optionKey) => `chp_settings_sidebar_${optionKey}`;

/**
 * Read the requested `section` from the URL. Prefers the router's parsed query,
 * but falls back to parsing the raw hash (`#/settings?section=…`) directly so the
 * deep link works regardless of how the HashRouter surfaces the query string.
 */
function readSectionParam(searchParams) {
  const fromRouter = searchParams.get("section");
  if (fromRouter) return fromRouter;
  try {
    const hash = window.location.hash || "";
    const q = hash.indexOf("?");
    if (q !== -1) return new URLSearchParams(hash.slice(q + 1)).get("section");
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Resolve a requested section id to a real panel id. Accepts either a panel id
 * directly, or a rail GROUP id (e.g. "payments") — in which case its first child
 * panel is used (e.g. Payments → Escrow Settings).
 */
function resolveSectionId(requested, panels, rail) {
  if (!requested) return null;
  if (panels.some((p) => p.id === requested)) return requested;
  const group = rail.find((r) => r.type === "group" && r.id === requested);
  if (group && group.children?.length) return group.children[0].id;
  return null;
}

// Panels that are tools rather than forms: they own their actions and store
// nothing through this page's Save, so they get no Save button — and Reset
// must skip them too, or "reset all" would blank a license key or a backup
// tool's state along with the settings.
const SELF_CONTAINED = ["backup", "license", "import_export"];

export default function SettingsPage() {
  const { optionKey, pageTitle } = useRouteConfig();
  // The live widget preview is only meaningful on the Global Chat page (the
  // page that actually configures the chat widget's appearance/behavior).
  const [previewVisible, togglePreviewVisible, previewSupported] =
    useLivePreviewVisible();
  // The free build ships no /preview endpoint, so the column and its toggle are
  // hidden entirely rather than rendering a pane that would 404.
  const previewPage = optionKey === "cwp_option" && previewSupported;
  const { toast } = useToast();
  // Seeded from the cache so the rail is on screen from the first paint
  // when another screen has already loaded this schema.
  const [schema, setSchema] = useState(() => getCachedSchema(optionKey) || []);
  const [values, setValues] = useState({});
  const [initial, setInitial] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  // Below 1200px an inline preview column would either squeeze the settings or
  // stack under them, so the same preview opens as a popup instead and the page
  // keeps its single column.
  const isCompact = useMediaQuery("(max-width: 1200px)");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [active, setActive] = useState(null);
  // "Disable Chat" switches the floating widget off entirely, so there is
  // nothing left for the preview to render — the column and its toolbar toggle
  // go with it rather than framing an empty pane.
  const showPreview = previewPage && values.chat_layout !== "off";
  const [searchParams, setSearchParams] = useSearchParams();

  /* First-run setup wizard (Global Chat page only): the server flags a fresh
     install (no WhatsApp number/group saved) via window.chatHelpAdmin.onboarding.
     We also honour a local "dismissed" flag so a user who skips it isn't nagged
     again on reload. */
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      if (!dfs.onboarding) return false;
      return localStorage.getItem("chp-onboarding-done") !== "1";
    } catch {
      return Boolean(dfs.onboarding);
    }
  });

  const markOnboardingDone = () => {
    try { localStorage.setItem("chp-onboarding-done", "1"); } catch { /* storage unavailable */ }
  };

  /* Wizard "Finish": merge the collected values into settings, persist via the
     same REST endpoint as the normal Save, then close. Saving a WhatsApp number
     also flips the server-side onboarding flag off for future loads. */
  const completeOnboarding = async (collected) => {
    /* The wizard collects the Form Message Template, so default the "Choose
       Your Chat Experience" preset to the Single Form layout. */
    const merged = { ...values, ...collected, chat_layout: "form" };
    setValues(merged);
    try {
      const res = await fetch(`${dfs.restUrl}/settings/${optionKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WP-Nonce": dfs.nonce },
        body: JSON.stringify({ values: merged }),
      });
      const json = await res.json();
      if (res.ok && json.saved) {
        setValues(json.values || merged);
        setInitial(json.values || merged);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        throw new Error();
      }
    } catch {
      toast({
        title: __("Error", "chat-help"),
        description: __("Failed to save settings.", "chat-help"),
        variant: "destructive",
      });
    }
    markOnboardingDone();
    setShowOnboarding(false);
  };

  const skipOnboarding = () => {
    markOnboardingDone();
    setShowOnboarding(false);
  };

  /* Newsletter opt-in: forward the email (plus the WhatsApp number the wizard
     collected, for the webhook's `phone` contact field) to the FluentCRM
     webhook via our own REST proxy (server-side, no CORS). Throws on failure
     so the wizard can ignore it without blocking the rest of setup. */
  const subscribeNewsletter = async (email, collected = {}) => {
    const res = await fetch(`${dfs.restUrl}/onboarding/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": dfs.nonce },
      body: JSON.stringify({ email, phone: collected["opt-number"] || "" }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) throw new Error("subscribe failed");
  };

  // Refetch whenever the option key changes (navigating between settings pages
  // reuses this same component instance, so the empty-deps pattern would leave
  // stale data). Reset local state before each load.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    setActive(null);
    fetch(`${dfs.restUrl}/settings/${optionKey}`, {
      headers: { "X-WP-Nonce": dfs.nonce },
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        setSchema(d.schema || []);
        setCachedSchema(optionKey, d.schema);
        setValues(d.values || {});
        setInitial(d.values || {});
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [optionKey]);

  const { panels: allPanels, rail: allRail } = useMemo(
    () => buildModel(schema),
    [schema],
  );
  // A whole unwrapped tab may hide conditionally (e.g. every tab but General
  // hides while "Disable Chat" is selected) — mirrors SectionTabField's own
  // `tabs.filter(isVisible)`, now applied at the top level since these tabs
  // are unwrapped into real panels/rail items instead of staying nested.
  const panels = useMemo(
    () => allPanels.filter((p) => isVisible(p.dependency, values)),
    [allPanels, values],
  );
  const rail = useMemo(
    () => allRail.filter((r) => isVisible(r.dependency, values)),
    [allRail, values],
  );

  // The URL `?section=` is the source of truth for the active tab. This effect
  // keeps `active` in sync with it — covering initial load, deep links (e.g.
  // Payments → Escrow Settings) and browser back/forward. When the URL has no
  // valid section, fall back to the last-opened (localStorage) or first tab and
  // write it back to the URL so every tab always has its own unique permalink.
  useEffect(() => {
    if (!panels.length) return;
    const resolved = resolveSectionId(
      readSectionParam(searchParams),
      panels,
      rail,
    );
    if (resolved) {
      setActive((cur) => (cur === resolved ? cur : resolved));
      return;
    }
    let stored = null;
    try {
      stored = localStorage.getItem(tabStorageKey(optionKey));
    } catch {
      stored = null;
    }
    const initial =
      stored && panels.some((p) => p.id === stored) ? stored : panels[0].id;
    setActive((cur) => (cur === initial ? cur : initial));
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("section", initial);
        return next;
      },
      { replace: true },
    );
  }, [panels, rail, searchParams, setSearchParams, optionKey]);

  const selectSection = (id) => {
    try {
      localStorage.setItem(tabStorageKey(optionKey), id);
    } catch {
      /* ignore storage failures (private mode, etc.) */
    }
    // Push the tab into the URL (?section=) so each tab has a unique, shareable
    // permalink and browser back/forward steps through tabs. `active` then syncs
    // from the URL via the effect above; set it here too for an instant switch.
    setActive(id);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("section", id);
        return next;
      },
      { replace: false },
    );
  };

  // Collapsible rail groups (FluentCRM-style). All groups start collapsed; an
  // empty set means nothing is expanded on page load.
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());

  const toggleGroup = (id) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Keep the rail group that owns the active section expanded (so a deep-linked
  // or restored sub-section is visible and highlighted in the rail).
  useEffect(() => {
    if (!active || !rail.length) return;
    const group = rail.find(
      (r) => r.type === "group" && r.children?.some((c) => c.id === active),
    );
    if (group) {
      setExpandedGroups((prev) =>
        prev.has(group.id) ? prev : new Set(prev).add(group.id),
      );
    }
  }, [active, rail]);

  const dirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(initial),
    [values, initial],
  );

  const setField = (id, val) => {
    setValues((prev) => ({ ...prev, [id]: val }));
    setSaved(false);
  };

  const saveValues = (vals) => {
    setSaving(true);
    fetch(`${dfs.restUrl}/settings/${optionKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": dfs.nonce },
      body: JSON.stringify({ values: vals }),
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setValues(d.values || vals);
        setInitial(d.values || vals);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
        // The Save button's own "Saved" state is easy to miss — it's the
        // control you just moved the pointer away from. The toast confirms it
        // where the eye actually is (matches Domain For Sale).
        toast({
          title: __("Success", "chat-help"),
          description: __("Setting has been saved.", "chat-help"),
        });
      })
      .catch(() =>
        toast({
          title: __("Error", "chat-help"),
          description: __("Failed to save settings.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => setSaving(false));
  };

  const save = () => saveValues(values);

  // Ctrl/Cmd+S saves from anywhere on the page.
  useSaveShortcut(save, saving);

  const activePanel = panels.find((p) => p.id === active);
  const [activeSectionFields, setActiveSectionFields] = useState([]);
  const resetSection = () => {
    const fieldsToReset = activeSectionFields.length
      ? activeSectionFields
      : activePanel?.fields || [];
    if (!fieldsToReset.length) return;
    if (
      !window.confirm(
        __("Reset this section to its default values?", "chat-help"),
      )
    )
      return;
    const next = { ...values, ...collectFieldDefaults(fieldsToReset) };
    setValues(next);
    saveValues(next);
  };

  /**
   * Every field on this screen back to its schema default — the counterpart to
   * the per-section reset, matching Darkify's kebab menu.
   *
   * Reads `allPanels`, not `panels`: a tab hidden by a dependency (e.g. every
   * tab but General while "Disable Chat" is selected) still holds saved values,
   * and leaving those behind would make "reset all" a lie. Tool panels are
   * skipped (see SELF_CONTAINED).
   */
  const resetAll = () => {
    const fieldsToReset = allPanels
      .filter((p) => !(p.fields || []).some((f) => SELF_CONTAINED.includes(f.type)))
      .flatMap((p) => p.fields || []);
    if (!fieldsToReset.length) return;
    if (
      !window.confirm(
        __(
          "Reset ALL settings on this page to their default values? This cannot be undone.",
          "chat-help",
        ),
      )
    )
      return;
    const next = { ...values, ...collectFieldDefaults(fieldsToReset) };
    setValues(next);
    saveValues(next);
  };

  // Some panels are tools rather than forms — they own their actions and store
  // nothing through this page's Save. A Save button there would promise to
  // persist something that is not being edited.
  const showButtons = !activePanel?.fields?.some((f) =>
    SELF_CONTAINED.includes(f.type),
  );

  const actionButtons = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        onClick={save}
        disabled={saving || (!dirty && !saved)}
        className="min-w-[100px] xl:min-w-[110px] justify-center text-xs xl:text-sm"
      >
        {saved ? <Check /> : <Save />}
        {saving
          ? __("Saving…", "chat-help")
          : saved
            ? __("Saved", "chat-help")
            : __("Save", "chat-help")}
      </Button>
      {/* Reset collapses into a kebab: it is a rare, destructive action, and
          giving it equal weight beside Save made the toolbar read as two
          competing primary buttons. */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={saving}
            aria-label={__("More actions", "chat-help")}
          >
            <EllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem variant="destructive" onSelect={resetSection}>
            <RotateCcw />
            {__("Reset this section", "chat-help")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={resetAll}>
            <Trash2 />
            {__("Reset all settings", "chat-help")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const [collapsed, toggleSidebar] = useResponsiveCollapse(
    sidebarStorageKey(optionKey),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return <SettingsSkeleton />;
  }

  if (error) {
    return (
      <div className="">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="text-sm text-destructive">
            {__(
              "Failed to load settings. Please refresh.",
              "chat-help",
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const railNodes = rail.map((node) => ({
    ...node,
    icon: sectionTabIcon(node.title),
    iconClass: node.icon,
  }));

  // The left section-rail is only meaningful when there is more than one panel.
  // Pages whose schema is a single flat section with no tabs (none currently)
  // would render the content full-width with no rail, mobile drawer, or
  // toggle — every page with a section_tab (Global Chat) now unwraps into
  // multiple panels in buildModel above, so it always takes this branch too.
  const showRail = panels.length > 1;

  // The group owning the active panel, if any — the kicker above the panel's
  // own title ("Floating Chat / General"). A top-level panel that belongs to
  // no group has no kicker of its own.
  const activeGroup = rail.find(
    (r) => r.type === "group" && r.children?.some((c) => c.id === active),
  );

  // A panel that renders its OWN section_tab rail must stay full-bleed: the
  // centred, capped column below is for plain field lists.
  const hasNestedRail = (activePanel?.fields || []).some(
    (f) => f.type === "section_tab",
  );

  return (
    <TooltipProvider>
      <div className="">
        {/* One card holds BOTH the section rail (left) and the content region
            (right), flush against the WP admin chrome — so the rail's header
            sits level with the toolbar rather than below a full-width bar.
            `rounded-none` for the same reason: with no page padding around it,
            rounding would read as a stray curve.

            `overflow-clip`, not `-hidden`: both clip the card, but hidden makes
            it a scroll container, which would anchor the sticky rail/toolbar to
            the card instead of the viewport. `items-start` lets each side be
            exactly as tall as its own content. */}
        <Card className="relative overflow-clip rounded-none p-0">
          {/* `bg-muted`, not the card's own white: the area BEHIND the field
              boxes is the app's grey, so each group reads as a card on a page
              (Darkify / Domain For Sale). Dark mode flips to `--background`,
              which is darker than `--card` there — `--muted` is lighter and
              would invert the relationship. The rail and the toolbar paint
              their own `bg-card` over this. */}
          <div className="ch-settings-row flex items-start bg-muted dark:bg-background">
            {showRail && (
              <SectionSidebar
                title={pageTitle}
                rail={railNodes}
                active={active}
                onSelect={selectSection}
                collapsed={collapsed}
                onToggleCollapsed={toggleSidebar}
                expandedGroups={expandedGroups}
                onToggleGroup={toggleGroup}
                mobileOpen={mobileOpen}
                setMobileOpen={setMobileOpen}
                sticky
                showHelp
              />
            )}

            {/* Content column. The grey ground lives on the ROW above, not
                here: `items-start` lets this column be only as tall as its own
                fields, so a short section used to end its grey mid-page with a
                white band under it. */}
            <div className="min-w-0 flex-1">
              {/* Section header — the content column's title, paired with the
                  rail's own header box to its left. Shows the active
                  section/tab's name only; the page's own name lives in the
                  rail header instead (title={pageTitle} above) — never
                  duplicated here. Aligns with the rail header's own height
                  (60px). Single-panel pages (no rail) fall back to the page
                  title so the header is never left empty. */}
              {activePanel && (
                <div className="ch-below-header flex min-h-15.25 flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-2">
                  <div className="flex items-center gap-2">
                    {showRail && (
                      <button
                        type="button"
                        onClick={() => setMobileOpen((o) => !o)}
                        aria-expanded={mobileOpen}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent md:hidden"
                        aria-label={
                          mobileOpen
                            ? __("Close sections", "chat-help")
                            : __("Open sections", "chat-help")
                        }
                      >
                        <Menu className="size-4" />
                        {__("Menu", "chat-help")}
                      </button>
                    )}
                    {/* Breadcrumb: the group name as a small kicker over the
                        panel title, so "Floating Chat / General" reads as a
                        path rather than two unrelated headings. */}
                    <div className="flex min-w-0 flex-col">
                      {showRail && activeGroup && (
                        <span className="text-[11px] font-medium uppercase leading-none tracking-wide text-muted-foreground">
                          {activeGroup.title}
                        </span>
                      )}
                      <h2 className="m-0 mt-0.5 truncate text-sm font-semibold text-foreground 2xl:text-base">
                        {showRail ? activePanel.title : pageTitle}
                      </h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* The preview control lives in the toolbar beside Save,
                        not floating over the page — the toolbar spans the
                        fields AND the preview column, so toggling it splits
                        the row below without ever moving the bar. */}
                    {showPreview &&
                      (isCompact ? (
                        // Compact: opens the popup. Previously this control was
                        // `hidden lg:inline-flex`, so on a small screen there was
                        // no way to reach the preview at all.
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setPreviewModalOpen(true)}
                        >
                          <Eye />
                          <span className="hidden sm:inline">
                            {__("Live Preview", "chat-help")}
                          </span>
                        </Button>
                      ) : (
                        <LivePreviewToggle
                          visible={previewVisible}
                          onToggle={togglePreviewVisible}
                          variant="outline"
                        />
                      ))}
                    {showButtons && actionButtons}
                  </div>
                </div>
              )}
              {/* Body | preview row, below the toolbar. `relative` anchors
                  StickyColumn's "stop at the bottom" mode; flex (not grid) so
                  the preview's width is a plain animatable number — hiding it
                  collapses it to 0 and lets the body reclaim the space. */}
              {activePanel && (
                <div
                  className={cn(
                    // `pt-5` is unconditional: it is the gap between the sticky
                    // toolbar and the first card, so every panel needs it —
                    // panels with no preview (WooCommerce, Settings, Assign
                    // Layouts) used to open flush against the toolbar because
                    // this whole class string was gated on `showPreview`.
                    "pt-5",
                    // The row itself only exists to sit the fields beside the
                    // preview, and the shared padding above is what puts the
                    // two columns on the same line by construction (rather than
                    // two separate paddings that had drifted by a few px).
                    showPreview && "relative flex flex-col items-start lg:flex-row",
                  )}
                >
                <div className="w-full min-w-0 flex-1">
                <ErrorBoundary resetKey={active}>
                  <SectionTabCollapseContext.Provider
                    value={{
                      collapsed,
                      toggle: toggleSidebar,
                      mobileOpen,
                      setMobileOpen,
                      onActiveFieldsChange: setActiveSectionFields,
                    }}
                  >
                    {/* A Pro-locked panel keeps its fields visible as a dimmed
                        preview and floats the upgrade card over them — the
                        overlay is scoped to this content column, not the page. */}
                    <div className={cn(activePanel.pro && "relative")}>
                      {/* Centred, capped body: the fields read as one
                          comfortable column instead of stretching the full
                          width of the screen. A panel carrying its own
                          section_tab rail stays full-bleed (see
                          `hasNestedRail`). */}
                      <div
                        className={cn(
                          !hasNestedRail && "mx-auto w-full max-w-200 px-5 pb-10",
                        )}
                      >
                        <FieldRenderer
                          fields={activePanel.fields || []}
                          values={values}
                          onChange={setField}
                          variant="row"
                          card
                        />
                      </div>
                      {activePanel.pro && (
                        <UpgradeToProOverlay
                          feature={activePanel.title}
                        />
                      )}
                    </div>
                  </SectionTabCollapseContext.Provider>
                </ErrorBoundary>
                </div>
                {showPreview && !isCompact && (
                // StickyColumn is a *direct* child of the relative flex row (its
                // sticky/"stop at bottom" math measures `placeholder.parentElement`).
                // The width + show/hide collapse animation live on the placeholder
                // itself (via `className`) so it keeps an explicit width even once the
                // overlay goes `fixed` — otherwise, in a flex row, the placeholder
                // would collapse to 0 width on scroll and the preview would vanish.
                <StickyColumn
                  /* Rest below the admin bar (32) + app header (64) + toolbar
                     (61) — 157 — plus the row's own `pt-5` (20). That last 20
                     is what makes the preview and the fields card start on the
                     same line: the row's top (157) already sits above this
                     offset at scroll 0, so the column is `fixed` from the very
                     first paint and this number, not the row padding, decides
                     where the preview's top edge lands. */
                  topOffset={177}
                  className={cn(
                    // Always visible below `lg` (the "Responsive Preview" stacked
                    // block) — the Show/Hide toggle only ever collapses the `lg:`
                    // sticky desktop column, never this base/mobile state.
                    // No padding here: once the column goes `fixed`, the
                    // overlay is positioned from this placeholder's BORDER box
                    // (rect.left/rect.width), so padding on it is ignored and
                    // the preview ran flush to the window edge while scrolled.
                    // It lives on the inner wrapper instead, where it travels
                    // with the overlay in every mode.
                    "shrink-0 w-full overflow-hidden opacity-100 transition-[width,opacity] duration-300 ease-in-out",
                    previewVisible
                      ? "lg:w-[420px] xl:w-[460px] 2xl:w-[520px]"
                      : "lg:w-0 lg:opacity-0",
                  )}
                >
                  {/* Top padding comes from the row above, shared with the
                      fields column, so both start on the same line. */}
                  <div className="pb-5 pr-5">
                    <LiveWidgetPreviewFrame
                      mode="settings"
                      optionKey={optionKey}
                      values={values}
                    />
                  </div>
                </StickyColumn>
                )}

                {/* Compact: the same preview, mounted straight into its own
                    full-screen overlay instead of an inline column. Mounted only
                    while open, so exactly one preview instance ever runs, and it
                    unmounts once the close animation has played. */}
                {showPreview && isCompact && previewModalOpen && (
                  <LiveWidgetPreviewFrame
                    mode="settings"
                    optionKey={optionKey}
                    values={values}
                    autoExpand
                    onExpandedChange={(open) => {
                      if (!open) setPreviewModalOpen(false);
                    }}
                  />
                )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
      {/* First-run setup wizard — Global Chat page only, once values are
          loaded so the wizard's answers merge over the real saved settings. */}
      {showOnboarding && optionKey === "cwp_option" && (
        <OnboardingWizard
          userName={dfs.userName || ""}
          defaultEmail={dfs.adminEmail || ""}
          onComplete={completeOnboarding}
          onSubscribe={subscribeNewsletter}
          onSkip={skipOnboarding}
        />
      )}
    </TooltipProvider>
  );
}
