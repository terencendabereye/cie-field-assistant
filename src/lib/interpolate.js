// Linear interpolation through (x1,y1) and (x2,y2) evaluated at x.
// Returns null when the two reference X values are equal (vertical line).
export function lerp(x1, y1, x2, y2, x) {
  if (x2 === x1) return null
  return y1 + ((x - x1) * (y2 - y1)) / (x2 - x1)
}

export function formatResult(n, decimals = 4) {
  if (!Number.isFinite(n)) return '—'
  if (n !== 0 && (Math.abs(n) < 1e-4 || Math.abs(n) >= 1e9)) return n.toExponential(4)
  return parseFloat(n.toFixed(decimals)).toString()
}
