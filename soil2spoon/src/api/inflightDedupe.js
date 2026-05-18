/** @type {Map<string, Promise<unknown>>} */
const inflight = new Map()

/**
 * Coalesce concurrent identical async work into one underlying promise (per key).
 * Clears the slot when the promise settles so later navigations refetch normally.
 */
export function dedupeInflight(key, factory) {
  let p = inflight.get(key)
  if (!p) {
    p = Promise.resolve(factory()).finally(() => {
      inflight.delete(key)
    })
    inflight.set(key, p)
  }
  return p
}
