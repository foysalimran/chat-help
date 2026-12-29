import { useEffect, useRef, useState } from "react";

// Below this width the Chat Settings tab rail has no room to sit expanded
// beside the field column, so it's forced collapsed regardless of the
// user's stored preference — mirrors how the Live Preview column itself
// stacks below `lg` (1024px), just at a wider threshold since the rail sits
// inside the already-narrower left column.
const NARROW_QUERY = "(max-width: 1200px)";

function readStored(storageKey) {
  try {
    return localStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

/**
 * Sidebar-collapse state that auto-collapses the moment the viewport crosses
 * down past 1200px, and restores the user's stored preference the moment it
 * crosses back up — a one-shot nudge on each crossing, not a constraint that
 * fights every later click. The user can freely expand again while still
 * narrow; toggling always works and persists, exactly like the pre-1200px
 * behavior.
 */
export function useResponsiveCollapse(storageKey) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return (
        window.matchMedia(NARROW_QUERY).matches || readStored(storageKey)
      );
    } catch {
      return readStored(storageKey);
    }
  });
  const narrowRef = useRef(false);

  useEffect(() => {
    const mql = window.matchMedia(NARROW_QUERY);
    narrowRef.current = mql.matches;

    const apply = (e) => {
      narrowRef.current = e.matches;
      setCollapsed(e.matches ? true : readStored(storageKey));
    };
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, [storageKey]);

  const toggleCollapsed = () => {
    setCollapsed((p) => {
      const next = !p;
      try {
        localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        /* ignore storage failures (private mode, etc.) */
      }
      return next;
    });
  };

  return [collapsed, toggleCollapsed];
}
