/**
 * Count distinct source IDs without changing their case.
 *
 * @param {string[]} ids Verified source IDs for one component.
 * @returns {number} Number of distinct sources.
 */
export function count(ids) {
  return new Set(ids).size;
}
