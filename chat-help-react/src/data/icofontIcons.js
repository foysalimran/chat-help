/**
 * IcoFont icon class list.
 *
 * Kept in sync with the icon subset actually shipped in
 * src/Frontend/assets/css/icofont.css (a custom-generated font — most of the
 * original ~2,100 IcoFont icons were dropped to cut the font file size, only
 * the icons this plugin actually uses remain). Saved values are full
 * `icofont-*` class strings, keeping existing user data backward-compatible.
 *
 * 53 icons. Generated file — do not edit by hand; regenerate by extracting
 * every `.icofont-*:before` selector from icofont.css.
 */
const ICOFONT_ICONS = [
  "icofont-brand-whatsapp",
  "icofont-close",
  "icofont-close-circled",
  "icofont-close-line",
  "icofont-close-line-circled",
  "icofont-close-line-squared",
  "icofont-close-line-squared-alt",
  "icofont-close-squared",
  "icofont-close-squared-alt",
  "icofont-contact-add",
  "icofont-contacts",
  "icofont-envelope",
  "icofont-envelope-open",
  "icofont-eye-open",
  "icofont-facebook",
  "icofont-facebook-messenger",
  "icofont-headphone-alt",
  "icofont-headphone-alt-2",
  "icofont-headphone-alt-3",
  "icofont-heart",
  "icofont-info-circle",
  "icofont-instagram",
  "icofont-linkedin",
  "icofont-live-messenger",
  "icofont-live-support",
  "icofont-location-arrow",
  "icofont-paper-plane",
  "icofont-question-circle",
  "icofont-speech-comments",
  "icofont-support",
  "icofont-support-faq",
  "icofont-telegram",
  "icofont-tiktok",
  "icofont-toggle-off",
  "icofont-toggle-on",
  "icofont-twitter",
  "icofont-ui-add",
  "icofont-ui-call",
  "icofont-ui-close",
  "icofont-ui-contact-list",
  "icofont-ui-dial-phone",
  "icofont-ui-message",
  "icofont-ui-messaging",
  "icofont-ui-touch-phone",
  "icofont-ui-user",
  "icofont-user-alt-6",
  "icofont-user-male",
  "icofont-users-alt-3",
  "icofont-users-alt-4",
  "icofont-users-alt-6",
  "icofont-waiter",
  "icofont-wechat",
  "icofont-whatsapp",
];

export default ICOFONT_ICONS;

// Fast membership check — used to hide stale `icofont-*` class references
// (e.g. saved field values or PHP schema `icon` settings) that predate the
// font subset above, instead of rendering an empty glyph box for them.
const ICOFONT_ICON_SET = new Set(ICOFONT_ICONS);
export function isValidIcofontIcon(name) {
  return typeof name === "string" && ICOFONT_ICON_SET.has(name);
}
