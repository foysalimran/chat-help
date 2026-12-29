import { useState } from "react";

const STORAGE_KEY = "chp_live_preview_visible";

function readStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === null ? false : v === "1";
  } catch {
    return false;
  }
}

/**
 * Whether this build serves the `/preview/*` REST routes that back the Live
 * Preview iframe. The Pro plugin renders the widget through a single
 * `Template::content()` entry point that the preview controller can reuse
 * verbatim; the free plugin has no such unified render path (its templates are
 * dispatched inline by `Frontend::render_chat_template()`), so it ships without
 * `PreviewRest` and reports `livePreview: false` in `window.chatHelpAdmin`.
 * Callers hide the toggle and the preview column entirely rather than render a
 * pane that would 404.
 */
export function isLivePreviewSupported() {
  return window.chatHelpAdmin?.livePreview !== false;
}

/**
 * Show/Hide Preview toggle state, persisted across reloads and shared by
 * every page that renders the Live Preview column (Global Chat settings,
 * per-widget layout editor) — hidden by default until the admin opts in; the
 * choice is then remembered from then on.
 *
 * Returns `[visible, toggle, supported]`. When the build has no preview
 * endpoint, `visible` is pinned to `false` and `toggle` is a no-op.
 */
export function useLivePreviewVisible() {
  const supported = isLivePreviewSupported();
  const [visible, setVisible] = useState(() => supported && readStored());

  const toggle = () => {
    if (!supported) return;
    setVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore storage failures (private mode, etc.) */
      }
      return next;
    });
  };

  return [visible, toggle, supported];
}
