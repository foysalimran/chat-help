import { createContext } from "react";

/**
 * Lets a host page (SettingsPage, WidgetEditor) own the section_tab rail's
 * collapse toggle itself — e.g. rendered once in the page's own header, to
 * the left of the page title — instead of `SectionTabField` showing its own
 * separate toggle bar above the tab list. When no provider is present (or a
 * page renders more than one section_tab, which none currently do),
 * `SectionTabField` falls back to managing its own local/localStorage state.
 *
 * Also carries `mobileOpen`/`setMobileOpen` so the host page's header can
 * render the mobile hamburger button (below `md`, alongside the desktop-only
 * collapse toggle) that opens the section_tab rail's mobile drawer.
 */
export const SectionTabCollapseContext = createContext(null);
