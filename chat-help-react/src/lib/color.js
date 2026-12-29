/**
 * Pure colour maths and parsing, shared by the `ColorPicker` primitive and by
 * the field wrappers that validate or preview a colour.
 *
 * Split out of `components/ui/color-picker.jsx` so that file exports components
 * and nothing else: a module mixing component and non-component exports breaks
 * Fast Refresh for everything importing from it (react-refresh/only-export-
 * components), and these are plain functions with no React in them anyway.
 *
 * A colour string may be HEX (`#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`),
 * RGB (`rgb()` / `rgba()`) or HSL (`hsl()` / `hsla()`). Internally everything
 * is HSVA — `{ h: 0-360, s: 0-100, v: 0-100, a: 0-1 }`.
 */

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/** Round to `p` decimals, dropping trailing zeros (0.5, not 0.50). */
function round(n, p = 2) {
  const f = Math.pow(10, p);
  return Math.round(n * f) / f;
}

function hsvToRgb(h, s, v) {
  s /= 100;
  v /= 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  return [h, s, max * 100];
}

/** RGB (0–255) → HSL parts [h(0–360), s%(0–100), l%(0–100)]. */
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s * 100, l * 100];
}

/** HSL parts (h 0–360, s/l 0–100) → RGB (0–255). */
function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function toHex2(n) {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
}

/**
 * Parse any supported CSS color string into HSVA, or `null` if it isn't one.
 *
 * Handles `#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`, `rgb()` / `rgba()` and
 * `hsl()` / `hsla()` (comma-separated). `hasAlpha` records whether the string
 * carried an explicit alpha channel, so a caller editing only the base color
 * can leave the current opacity untouched.
 */
function parseColor(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const str = input.trim();
  let r, g, b, a, hasAlpha;

  const hexMatch = str.match(
    /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i,
  );
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    r = parseInt(hex.slice(0, 2), 16);
    g = parseInt(hex.slice(2, 4), 16);
    b = parseInt(hex.slice(4, 6), 16);
    hasAlpha = hex.length === 8;
    a = hasAlpha ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    const [h, s, v] = rgbToHsv(r, g, b);
    return { h, s, v, a: clamp(a, 0, 1), hasAlpha };
  }

  const rgbMatch = str.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/i,
  );
  if (rgbMatch) {
    r = clamp(Number(rgbMatch[1]), 0, 255);
    g = clamp(Number(rgbMatch[2]), 0, 255);
    b = clamp(Number(rgbMatch[3]), 0, 255);
    hasAlpha = rgbMatch[4] !== undefined;
    a = hasAlpha ? Number(rgbMatch[4]) : 1;
    const [h, s, v] = rgbToHsv(r, g, b);
    return { h, s, v, a: clamp(a, 0, 1), hasAlpha };
  }

  const hslMatch = str.match(
    /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*(?:,\s*([\d.]+)\s*)?\)$/i,
  );
  if (hslMatch) {
    const H = ((Number(hslMatch[1]) % 360) + 360) % 360;
    const S = clamp(Number(hslMatch[2]), 0, 100);
    const L = clamp(Number(hslMatch[3]), 0, 100);
    hasAlpha = hslMatch[4] !== undefined;
    a = hasAlpha ? Number(hslMatch[4]) : 1;
    [r, g, b] = hslToRgb(H, S, L);
    const [h, s, v] = rgbToHsv(r, g, b);
    return { h, s, v, a: clamp(a, 0, 1), hasAlpha };
  }

  return null;
}

/** Whether a string is a color this admin can parse (empty string counts as
 *  "no color", i.e. a valid cleared field). */
function isValidColor(input) {
  if (typeof input !== "string" || input.trim() === "") return true;
  return parseColor(input) !== null;
}

/** Same as parseColor but never null — unparseable input yields opaque black. */
function parseColorSafe(input) {
  return parseColor(input) || { h: 0, s: 0, v: 0, a: 1, hasAlpha: false };
}

const FALLBACK_HSVA = { h: 0, s: 0, v: 0, a: 1 };

/** HSVA → "#rrggbb" (or "#rrggbbaa" when alpha < 1). */
function hsvaToHex({ h, s, v, a }) {
  const [r, g, b] = hsvToRgb(h, s, v);
  const hex = `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
  return a >= 1 ? hex : `${hex}${toHex2(a * 255)}`;
}

/** HSVA → "rgb(r, g, b)" (or "rgba(r, g, b, a)" when alpha < 1). */
function hsvaToRgb({ h, s, v, a }) {
  const [r, g, b] = hsvToRgb(h, s, v);
  return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${round(a)})`;
}

/** HSVA → "hsl(h, s%, l%)" (or "hsla(…, a)" when alpha < 1). */
function hsvaToHsl({ h, s, v, a }) {
  const [r, g, b] = hsvToRgb(h, s, v);
  const [hh, ss, ll] = rgbToHsl(r, g, b);
  const H = Math.round(hh);
  const S = Math.round(ss);
  const L = Math.round(ll);
  return a >= 1
    ? `hsl(${H}, ${S}%, ${L}%)`
    : `hsla(${H}, ${S}%, ${L}%, ${round(a)})`;
}

/** Emit an HSVA color in the requested output format. */
function formatColor(hsva, format) {
  if (format === "rgb") return hsvaToRgb(hsva);
  if (format === "hsl") return hsvaToHsl(hsva);
  return hsvaToHex(hsva);
}

/** Which output format an incoming value is written in (HEX by default). */
function detectFormat(value) {
  if (typeof value !== "string") return "hex";
  const s = value.trim().toLowerCase();
  if (s.startsWith("hsl")) return "hsl";
  if (s.startsWith("rgb")) return "rgb";
  return "hex";
}

export {
  clamp,
  round,
  hsvToRgb,
  rgbToHsv,
  rgbToHsl,
  hslToRgb,
  toHex2,
  parseColor,
  isValidColor,
  parseColorSafe,
  FALLBACK_HSVA,
  hsvaToHex,
  hsvaToRgb,
  hsvaToHsl,
  formatColor,
  detectFormat,
};
