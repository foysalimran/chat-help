import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import SettingsPage from "./pages/SettingsPage";
import WooCommerceSettings from "./pages/WooCommerceSettings";
import WidgetsList from "./pages/WidgetsList";
import WidgetEditor from "./pages/WidgetEditor";
import Shortcodes from "./pages/Shortcodes";
import Help from "./pages/Help";

/**
 * Central route table for the admin SPA.
 *
 * Each entry ties together the identifiers the app needs to translate between
 * React Router and WordPress:
 *   - path:      the React Router (hash) path
 *   - slug:      the WordPress `?page=` slug (maps WP menu links ↔ routes)
 *   - Component: the React component to render
 *   - optionKey: (settings pages only) the WP option the page reads/writes
 *   - title:     (settings pages only) the page heading
 *
 * The slug is extracted from WordPress menu item hrefs by pageSlugFromHref(),
 * so it must match what WordPress puts in the page= query parameter.
 *
 * Every schema-driven settings page reuses the single SettingsPage component;
 * only the option key + title differ, and the field schema is served per key by
 * the REST layer (SchemaRegistry → /settings/{key}).
 */
export const ROUTES = [
  { path: "/", slug: "chat-help", Component: Dashboard },
  { path: "/leads", slug: "chat-help-leads", Component: Leads },
  {
    path: "/widgets",
    slug: "edit.php?post_type=floating_widget",
    Component: WidgetsList,
  },
  {
    path: "/widgets/new",
    slug: "post-new.php?post_type=floating_widget",
    Component: WidgetEditor,
  },
  {
    path: "/widgets/:id",
    slug: "post.php?post_type=floating_widget",
    Component: WidgetEditor,
  },
  {
    path: "/global",
    slug: "floating-chat",
    Component: SettingsPage,
    optionKey: "cwp_option",
    // Combined with the active section_tab sub-tab's own title in
    // SettingsPage's header (e.g. "Global Chat / General") — see
    // hasSectionTab / activeSectionTitle in SettingsPage.jsx.
    title: "Global Chat",
  },
  {
    path: "/woocommerce",
    slug: "chat-help-woo",
    // SettingsPage behind a gate: with WooCommerce missing the fields have
    // nothing to configure, so the route offers to install it instead.
    Component: WooCommerceSettings,
    optionKey: "ch_wooCommerce",
    title: "WooCommerce",
  },
  {
    path: "/shortcode",
    slug: "chat-help-shortcode",
    Component: Shortcodes,
    title: "Shortcode",
  },
  {
    path: "/settings",
    slug: "chat-help-settings",
    Component: SettingsPage,
    optionKey: "ch_settings",
    title: "Settings",
  },
  {
    path: "/assign-widget",
    slug: "assign-widget",
    Component: SettingsPage,
    optionKey: "assign_widget",
    title: "Assign Chats",
  },
  {
    path: "/help",
    slug: "chat-help-help",
    Component: Help,
    title: "Get Help",
  },
];

/** Map a WordPress `?page=` slug to its route path (null if not one of ours). */
export function slugToPath(slug) {
  return ROUTES.find((r) => r.slug === slug)?.path ?? null;
}

/** Map a route path to its WordPress `?page=` slug. */
export function pathToSlug(path) {
  // Try exact match first
  let match = ROUTES.find((r) => r.path === path);
  if (match) return match.slug;

  // For parameterized routes (e.g. /widgets/:id), match by prefix. Sort by path
  // length (descending) to match more specific routes first.
  const sorted = [...ROUTES].sort((a, b) => b.path.length - a.path.length);
  for (const route of sorted) {
    if (route.path === "/" || !route.path.includes(":")) continue;
    const basePath = route.path.split("/:")[0];
    if (path.startsWith(basePath)) {
      return route.slug;
    }
  }

  return "chat-help";
}

/** Extract the relevant slug/identifier from a WordPress admin href. */
export function pageSlugFromHref(href) {
  try {
    const url = new URL(href, window.location.origin);
    const hash = url.hash;

    // First, check for the ?page= parameter (most common for our routes).
    const pageParam = url.searchParams.get("page");
    if (pageParam) {
      return hash ? `${pageParam}${hash}` : pageParam;
    }

    // Direct admin references (edit.php / post-new.php / post.php) for the CPT.
    const pathname = url.pathname;
    const postType = url.searchParams.get("post_type");
    if (pathname.includes("edit.php") && postType) {
      return `edit.php?post_type=${postType}`;
    }
    if (pathname.includes("post-new.php") && postType) {
      return `post-new.php?post_type=${postType}`;
    }
    if (pathname.includes("post.php") && postType) {
      return `post.php?post_type=${postType}`;
    }

    return null;
  } catch {
    return null;
  }
}
