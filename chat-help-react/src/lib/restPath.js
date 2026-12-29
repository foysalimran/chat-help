/**
 * Guards for record IDs that end up in REST URLs.
 *
 * IDs such as a chat's `:id` come from the admin page's URL hash, which any
 * site can link an administrator to. React Router decodes the hash, so
 * `#/widgets/1%26rest_route%3D%2Fwp%2Fv2%2Fusers%26_method%3DPOST…` reaches
 * the editor as `1&rest_route=/wp/v2/users&_method=POST…`. On plain
 * permalinks `restUrl` is `index.php?rest_route=/chat-help/v1`, so pasting that
 * value into the URL swaps the route for a core endpoint and the request goes
 * out with the admin's REST nonce (CSRF → arbitrary admin account creation).
 *
 * Only plain positive integers are accepted, and they are still encoded.
 */

/** True for a positive integer ID (number or all-digit string). */
export function isRecordId(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0;
  return typeof value === "string" && /^[1-9]\d{0,18}$/.test(value);
}

/**
 * A record ID as a URL path segment. Throws on anything that is not a positive
 * integer so a crafted value can never be sent.
 */
export function idSegment(value) {
  if (!isRecordId(value)) throw new Error("Invalid record ID");
  return encodeURIComponent(String(value));
}
