// Accept a positive integer. Return the requested size up to a maximum of 100.
export function pageSize(requested) {
  return Math.max(requested, 100);
}
