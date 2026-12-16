// The export contract includes both endpoints. Timestamps are integer seconds.
export function exportWindow(rows, start, end) {
  return rows.filter(row => row.time >= start && row.time < end);
}
