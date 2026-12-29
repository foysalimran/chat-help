import { memo, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { pathToSlug, pageSlugFromHref, slugToPath } from "../routes";

/**
 * Bridges the WordPress admin sidebar with the React SPA.
 *
 * It is the single source of truth for the menu's dynamic state:
 *   1. Intercepts clicks on the plugin's WP menu links and routes them through
 *      React Router (no page reload). The "Floating Chat" parent always opens
 *      Global Chat.
 *   2. On every route change — including the initial mount (refresh / direct URL)
 *      and browser Back/Forward — it syncs the active child highlight and the
 *      collapsible "Floating Chat" group (Global Chat / Custom Chats / Leads —
 *      expanded + parent highlighted while any of its child pages is active).
 *      Assign Chats counts as part of the group for the parent's highlight
 *      (it's conceptually still "Floating Chat") but its own menu item is
 *      always hidden via CSS (see Admin::admin_menu_styles) since it's reached
 *      via a tab on the Custom Chats page instead.
 *
 * The PHP side only ships static CSS + a one-time structure tag, so there is no
 * second system mutating the menu and therefore no race condition.
 */

const MENU_ID = "toplevel_page_chat-help";
const FLOATING_PARENT_SLUG = "chat-help-floating";
const FLOATING_CHILD_PATHS = ["/global", "/widgets", "/assign-widget", "/leads"];
// Group membership (for the parent's active highlight) intentionally includes
// /assign-widget even though its menu item is registered non-contiguously and
// always hidden — see the module docblock above.

/** True when the current route belongs to the Floating Chat section. */
function isFloatingChild(pathname) {
  return FLOATING_CHILD_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function LayoutComponent({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Keep the latest navigate in a ref so the click listener can be registered
  // exactly once — re-registering it on every render could drop a click that
  // lands during the teardown/re-add window (the "needs two clicks" symptom).
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const onClick = (e) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const menu = document.getElementById(MENU_ID);
      if (!menu) return;

      const link = e.target.closest("a");
      if (!link || !menu.contains(link)) return;

      const slug = pageSlugFromHref(link.getAttribute("href") || "");
      if (!slug) return;

      // The "Floating Chat" parent has no page of its own — it always opens
      // Global Chat (its first child).
      const path =
        slug === FLOATING_PARENT_SLUG ? "/global" : slugToPath(slug);
      if (!path) return;

      e.preventDefault();
      navigateRef.current(path);
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const menu = document.getElementById(MENU_ID);
    if (!menu) return;

    const items = Array.from(menu.querySelectorAll(".wp-submenu > li"));
    const currentSlug = pathToSlug(location.pathname);

    // Tag the Floating Chat group structure (idempotent — mirrors the PHP tag).
    const parent = items.find((li) =>
      (li.querySelector("a")?.getAttribute("href") || "").includes(
        `page=${FLOATING_PARENT_SLUG}`,
      ),
    );
    let groupChildren = [];
    if (parent) {
      parent.classList.add("chp-parent");
      const pIndex = items.indexOf(parent);
      groupChildren = items.slice(pIndex + 1, pIndex + 4);
      groupChildren.forEach((li) => li.classList.add("chp-child"));
    }

    items.forEach((li) => li.classList.remove("current"));
    items.forEach((li) => {
      const a = li.querySelector("a");
      const menuSlug = a ? pageSlugFromHref(a.getAttribute("href") || "") : null;
      if (!menuSlug) return;
      if (menuSlug === currentSlug) {
        li.classList.add("current");
        return;
      }
      // Editing a widget (/widgets/123) and Assign Chats (/assign-widget,
      // whose own item is always hidden — see Admin::admin_menu_styles) both
      // have no visible dedicated item → highlight the "Custom Chats" list,
      // keeping the user "inside" Custom Chats from the sidebar's perspective.
      if (
        (location.pathname.startsWith("/widgets/") ||
          location.pathname === "/assign-widget" ||
          location.pathname.startsWith("/assign-widget/")) &&
        menuSlug === "edit.php?post_type=floating_widget"
      ) {
        li.classList.add("current");
      }
    });

    // Floating Chat group: expanded + parent highlighted whenever a child route
    // is active — so it stays open across navigation, refresh and back/forward,
    // and collapses only when the user moves to a different parent menu.
    if (parent) {
      const active = isFloatingChild(location.pathname);
      parent.classList.toggle("chp-parent-active", active);
      parent.classList.toggle("chp-expanded", active);
      groupChildren.forEach((li) => li.classList.toggle("chp-visible", active));
    }

    // The plugin menu is always the active top-level menu while the SPA is open.
    menu.classList.add("wp-has-current-submenu", "wp-menu-open");
    menu.classList.remove("wp-not-current-submenu");
  }, [location.pathname]);

  return <>{children}</>;
}

export default memo(LayoutComponent);
