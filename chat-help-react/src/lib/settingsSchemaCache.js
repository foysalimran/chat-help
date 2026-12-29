/**
 * The last settings schema each option key returned, kept for the life of the
 * page.
 *
 * The settings screens and Get Help both mount the same section rail, and each
 * fetches the schema it is built from. Without a cache, moving between them
 * unmounted a rail that was already on screen and left the shell railless until
 * the new request landed — the sidebar visibly flickered on every trip to Get
 * Help and back.
 *
 * Deliberately a plain module variable, not storage: it is a within-session
 * paint optimisation, and every reader still refetches to pick up changes. A
 * stale rail for one request is invisible; a missing one is not.
 */
const cache = new Map();

export function getCachedSchema(key) {
  return cache.get(key) || null;
}

export function setCachedSchema(key, schema) {
  if (Array.isArray(schema) && schema.length > 0) cache.set(key, schema);
}
