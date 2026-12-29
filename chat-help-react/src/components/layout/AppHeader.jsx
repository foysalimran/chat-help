import { memo, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  Save,
  Check,
  RotateCcw,
  ChevronDown,
  EllipsisVertical,
  Settings,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useHeaderActions } from "@/components/header-actions";
import { __ } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ModeToggle } from "../mode-toggle";

/**
 * Single source of truth for the top-level nav, shared by the desktop bar and
 * the mobile sheet so the two never drift apart. Parent items with `children`
 * render as dropdowns; the grouping mirrors the WordPress admin submenu
 * ("Floating Chat" → Global Chat / Custom Chats / Leads). Assign Chats now
 * lives inside the Custom Chats section as a header sub-tab (see `SubNav` /
 * `LAYOUTS_SUBNAV` below) instead of its own nav entry, but `/assign-widget`
 * still counts as part of the Floating Chat group for active-state purposes
 * — see `extraActive` below.
 */
/**
 * Sub-nav shown as a second row under the main header while inside the "Chat
 * Layouts" section (Custom Chats list + Assign Chats). Assign Chats has
 * no nav entry of its own (see NAV above) — this is the only way to reach it,
 * matching the "grouped under Custom Chats" requirement.
 */
const LAYOUTS_SUBNAV = [
  { to: "/widgets", label: __("Custom Chats", "chat-help") },
  { to: "/assign-widget", label: __("Assign Chats", "chat-help") },
];

/**
 * The editor is a screen about ONE chat, not a place in the section: its own
 * toolbar already carries the way back to the list, and a sub-tab row offering
 * to jump to Assign Chats mid-edit only competed with it. The main nav stays —
 * the editor's chrome is now one toolbar INSIDE the settings card (the Global
 * Chat arrangement), not a bar of its own above it, so the three-bar stack
 * that made hiding the nav tempting is gone. Matched on the routes below the
 * list, never on the list itself.
 */
function inEditor(pathname) {
  return /^\/widgets\/[^/]+$/.test(pathname);
}

const NAV = [
  { to: "/", end: true, label: __("Dashboard", "chat-help") },
  {
    label: __("Floating Chat", "chat-help"),
    extraActive: ["/assign-widget"],
    children: [
      { to: "/global", label: __("Global Chat", "chat-help") },
      { to: "/widgets", label: __("Custom Chats", "chat-help") },
      { to: "/leads", label: __("Leads", "chat-help") },
    ],
  },
  { to: "/woocommerce", label: __("WooCommerce", "chat-help") },
  { to: "/shortcode", label: __("Shortcode", "chat-help") },
  { to: "/help", label: __("Get Help", "chat-help") },
];

/**
 * The nav as the mobile sheet lists it. Settings has no entry in the desktop
 * bar — it lives in the gear button on the right, where people look for it —
 * but a slide-in menu has no fixed corner to put an icon in, so it is folded
 * back in ahead of "Get Help".
 */
const MOBILE_NAV = [
  ...NAV.slice(0, -1),
  { to: "/settings", label: __("Settings", "chat-help") },
  NAV[NAV.length - 1],
];

/** Nav item: a pill that fills on hover and on the active route — the same
 *  item Domain For Sale and Darkify use, so the three share one header.
 *
 *  A pill rather than an underlined tab, because `SubNav` below uses underlines
 *  for the views of a single section: two underline strips stacked on one
 *  screen read as one nav that has lost track of where it is. */
const navItemClass = (active) =>
  cn(
    "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-transparent bg-transparent px-3 py-2.5 text-sm font-medium leading-none tracking-wide no-underline transition-colors focus:outline-none",
    active
      ? "bg-accent text-accent-foreground"
      : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
  );

/** Vertical, pill-style item used inside the mobile slide-in menu. */
const mobileItemClass = (active) =>
  cn(
    "block rounded-md px-3 py-2.5 text-sm font-medium no-underline transition-colors",
    active
      ? "bg-accent text-accent-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );

/** True when `to` matches the current pathname (exact when `end`, else prefix). */
function isActive(pathname, to, end) {
  if (!to) return false;
  if (end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
}

function IconWhatsApp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
    </svg>
  );
}

/**
 * The product mark: icon badge, name and installed version.
 *
 * The version sits under the name rather than nowhere: the header is the one
 * piece of chrome present on every screen, so it is where people look to answer
 * "which build am I on" before reporting anything.
 */
function Brand() {
  const version = (window.chatHelpAdmin || {}).version;
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 no-underline">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
        <IconWhatsApp />
      </span>
      <span className="flex min-w-0 flex-col items-start text-left leading-tight">
        <span className="text-base font-semibold text-foreground">
          {__("ChatHelp", "chat-help")}
        </span>
        {version && (
          <span className="text-[11px] font-medium text-muted-foreground">
            v{version}
          </span>
        )}
      </span>
    </Link>
  );
}

/** A plain top-level nav link. */
function NavItem({ to, end, label, pathname }) {
  const active = isActive(pathname, to, end);
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={navItemClass(active)}
    >
      {label}
    </Link>
  );
}

/**
 * A parent nav item rendered as a dropdown of child links, built on the shared
 * DropdownMenu (Radix, portaled → never clipped). It opens on hover AND click,
 * uses a short close-delay so the pointer can travel from the trigger onto the
 * panel without it closing (hover bridge), keeps only itself open at a time, and
 * closes on navigation. `modal={false}` keeps hover from locking page scroll.
 */
function NavDropdown({ item, pathname }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const { pathname: currentPath } = useLocation();
  const active =
    item.children.some((c) => isActive(pathname, c.to, c.end)) ||
    (item.extraActive || []).some((to) => isActive(pathname, to));

  const cancel = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const openNow = () => {
    cancel();
    setOpen(true);
  };
  const closeSoon = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(false), 160);
  };

  // Close after a navigation (e.g. a child link was clicked) and clean up.
  useEffect(() => setOpen(false), [currentPath]);
  useEffect(() => cancel, []);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
          className={cn(navItemClass(active), "gap-1")}
        >
          {item.label}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={0}
        onMouseEnter={openNow}
        onMouseLeave={closeSoon}
        onCloseAutoFocus={(e) => e.preventDefault()}
        className="w-48"
      >
        {item.children.map((child) => {
          const childActive = isActive(pathname, child.to, child.end);
          return (
            <DropdownMenuItem
              key={child.to}
              asChild
              className={cn(
                "text-muted-foreground",
                childActive && "bg-accent font-medium text-foreground",
              )}
            >
              <Link to={child.to} aria-current={childActive ? "page" : undefined}>
                {child.label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Desktop nav bar (≥1024px). Hidden on mobile, where the sheet takes over.
 *
 *  `flex-1 justify-center`: this fills the space between the brand and the
 *  right-hand icons and centres its links within it, rather than sitting
 *  wherever `justify-between` leaves it — which drifts off-centre whenever the
 *  brand and the icon cluster are not the same width. */
function DesktopNav() {
  const { pathname } = useLocation();
  return (
    <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex">
      {NAV.map((item) =>
        item.children ? (
          <NavDropdown key={item.label} item={item} pathname={pathname} />
        ) : (
          <NavItem
            key={item.to}
            to={item.to}
            end={item.end}
            label={item.label}
            pathname={pathname}
          />
        ),
      )}
    </nav>
  );
}

/** Mobile nav (≤1023px): a hamburger opening a slide-in sheet with the same
 *  structure — parent items become labelled groups of links. */
function MobileNav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label={__("Open menu", "chat-help")}
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="dfs-mobile-nav w-72 gap-0 p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle asChild>
            <Brand />
          </SheetTitle>
          <SheetDescription className="sr-only">
            {__("Main navigation", "chat-help")}
          </SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col gap-1 p-3">
          {MOBILE_NAV.map((item) =>
            item.children ? (
              <div key={item.label} className="mt-1">
                <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {item.label}
                </div>
                {item.children.map((child) => (
                  <SheetClose asChild key={child.to}>
                    <Link
                      to={child.to}
                      aria-current={
                        isActive(pathname, child.to, child.end) ? "page" : undefined
                      }
                      className={mobileItemClass(
                        isActive(pathname, child.to, child.end),
                      )}
                    >
                      {child.label}
                    </Link>
                  </SheetClose>
                ))}
              </div>
            ) : (
              <SheetClose asChild key={item.to}>
                <Link
                  to={item.to}
                  aria-current={
                    isActive(pathname, item.to, item.end) ? "page" : undefined
                  }
                  className={mobileItemClass(isActive(pathname, item.to, item.end))}
                >
                  {item.label}
                </Link>
              </SheetClose>
            ),
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

/** Save / Reset buttons published by the active settings page (via context). */
function HeaderActions() {
  const actions = useHeaderActions();
  if (!actions) return null;

  // A list page publishes its own primary buttons (Add Chat) rather than the
  // settings Save/Reset pair.
  if (actions.kind === "buttons") {
    return (
      <div className="flex items-center gap-2">
        {actions.buttons.map(({ key, label, Icon, onClick }) => (
          <Button key={key} type="button" onClick={onClick}>
            {Icon ? <Icon /> : null}
            {label}
          </Button>
        ))}
      </div>
    );
  }

  const { save, reset, saving, saved, dirty } = actions;
  return (
    <div className="flex items-center gap-2">
      <Button type="button" onClick={save} disabled={saving || (!dirty && !saved)}>
        {saved ? <Check /> : <Save />}
        <span className="hidden sm:inline">
          {saving
            ? __("Saving…", "chat-help")
            : saved
              ? __("Changes", "chat-help")
              : __("Save", "chat-help")}
        </span>
      </Button>
      {/* Reset collapses into a kebab: it is a rare, destructive action, and
          giving it equal weight beside Save made the row read as two competing
          primary buttons. */}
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
          <DropdownMenuItem variant="destructive" onSelect={reset}>
            <RotateCcw />
            {__("Reset this section", "chat-help")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Plain underlined sub-tabs (FluentCRM-style), shown below the main header
 *  only on the routes listed in `tabs`. A page's lifted Save/Reset ride along
 *  on the right of this row, so a single-panel page (Assign Chats) needs no
 *  bar of its own underneath. */
function SubNav({ tabs, actions }) {
  const { pathname } = useLocation();
  const inSection = tabs.some((t) => isActive(pathname, t.to));
  if (!inSection || inEditor(pathname)) return null;

  return (
    <div className="ch-subnav flex items-center gap-6 overflow-x-auto border-b bg-card px-4 sm:px-6">
      {tabs.map((tab) => {
        const active = isActive(pathname, tab.to);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center whitespace-nowrap py-3 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors",
              active
                ? "text-foreground after:bg-foreground"
                : "text-muted-foreground hover:text-foreground after:bg-transparent",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
      {actions && <div className="ml-auto py-2 pl-6">{actions}</div>}
    </div>
  );
}

const MemoNav = memo(DesktopNav);

function AppHeaderContent() {
  const { pathname } = useLocation();
  const settingsActive = isActive(pathname, "/settings");

  // The sub-tab row sits directly above the page, so a page's lifted actions
  // belong there whenever it is on screen; elsewhere they stay in the header.
  const inSubNav =
    LAYOUTS_SUBNAV.some((t) => isActive(pathname, t.to)) && !inEditor(pathname);

  return (
    <>
      <header className="dfs-app-header sticky z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 shrink-0 items-center">
          <Brand />
        </div>
        <MemoNav />
        <div className="flex shrink-0 items-center gap-1">
          {!inSubNav && <HeaderActions />}
          {/* Settings as an icon, not a nav item: it is a destination people
              look for in a fixed corner rather than scan a menu for. */}
          <Button
            asChild
            variant="ghost"
            size="icon"
            className={cn("hidden lg:inline-flex", settingsActive && "bg-accent")}
            title={__("Settings", "chat-help")}
          >
            <Link to="/settings" aria-label={__("Settings", "chat-help")}>
              <Settings />
            </Link>
          </Button>
          <ModeToggle />
          <MobileNav />
        </div>
      </header>
      <SubNav tabs={LAYOUTS_SUBNAV} actions={inSubNav ? <HeaderActions /> : null} />
    </>
  );
}

export default memo(AppHeaderContent);
