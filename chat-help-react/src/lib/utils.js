import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// "YYYY-MM-DD" <-> Date helpers that avoid UTC/local timezone drift. Shared by
// the date-range filters (Domains list, Offers) so they stay consistent.
export function parseDateStr(str) {
  if (!str) return undefined;
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateStr(date) {
  return format(date, "yyyy-MM-dd");
}

/**
 * Build a REST endpoint URL that is correct for any permalink structure.
 *
 * With pretty permalinks, `window.chatHelp.restUrl` looks like
 * `https://site/wp-json/chat-help/v1`, but with the "Plain" permalink setting
 * it is `https://site/?rest_route=/chat-help/v1` — it already contains a `?`.
 * Naively appending `/widgets?status=publish` then produces a URL with two `?`,
 * which WordPress cannot route, so every list/fetch fails ("Failed to load
 * layouts."). This joins the base, path, and query params using the right
 * separator (`?` vs `&`) so it works before and after a permalink change.
 *
 * @param {string} base   The restUrl base from the config global.
 * @param {string} [path] Path to append, e.g. "/widgets" (leading slash ok).
 * @param {Object|URLSearchParams} [params] Query params to append.
 * @returns {string}
 */
export function restUrl(base, path = "", params) {
  let url = String(base || "");
  if (path) {
    url += path.startsWith("/") ? path : `/${path}`;
  }
  const qs =
    params instanceof URLSearchParams
      ? params.toString()
      : new URLSearchParams(params || {}).toString();
  if (qs) {
    url += (url.includes("?") ? "&" : "?") + qs;
  }
  return url;
}

/**
 * Parse JSON from a fetch Response, tolerating PHP notices/warnings that other
 * plugins may prepend to the body. Returns the parsed object, or null if the
 * body cannot be salvaged.
 */
export async function safeJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    const idx = text.search(/[\[{]/);
    if (idx > 0) {
      try {
        return JSON.parse(text.slice(idx));
      } catch { /* still invalid */ }
    }
    return null;
  }
}
