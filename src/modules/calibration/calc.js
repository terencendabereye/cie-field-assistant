// Pure calibration maths — kept free of React so it can be unit-tested.

export const MA_SPAN = 16 // 4–20 mA

export function calcError(measured, expected) {
  const m = parseFloat(measured), e = parseFloat(expected)
  if (isNaN(m) || isNaN(e)) return null
  return m - e
}

export function calcPctError(err, span) {
  if (err === null || !span) return null
  return (err / span) * 100
}

/**
 * Pass/fail for one reading.
 *  err     – measured − expected, in the *output* units (mA for mA types)
 *  span    – output span (16 for mA types, engineering span otherwise)
 *  engSpan – engineering span; lets an absolute tolerance given in engineering
 *            units be compared correctly with an error measured in mA.
 */
export function isPass(err, tol, tolMode, span, engSpan) {
  if (err === null) return null
  if (tolMode === 'pct') return Math.abs(calcPctError(err, span)) <= tol
  const errEng = engSpan && span ? err * (engSpan / span) : err
  return Math.abs(errEng) <= tol
}

export function getSpan(lo, hi) { return Math.abs(parseFloat(hi) - parseFloat(lo)) || 1 }

export function outputSpanFor(outputMode, lo, hi) {
  return outputMode === 'mA' ? MA_SPAN : getSpan(lo, hi)
}

export function calcOverallError(rows, tol, tolMode, lo, hi, outputMode) {
  const span = getSpan(lo, hi)
  const outputSpan = outputMode === 'mA' ? MA_SPAN : span
  let maxAbsErr = 0, maxPctErr = 0, allPass = true
  rows.forEach(row => {
    const err = calcError(row.measured, row.expected)
    if (err !== null) {
      maxAbsErr = Math.max(maxAbsErr, Math.abs(err))
      maxPctErr = Math.max(maxPctErr, Math.abs(calcPctError(err, outputSpan)))
      if (!isPass(err, tol, tolMode, outputSpan, span)) allPass = false
    }
  })
  return { maxAbsErr: maxAbsErr.toFixed(4), maxPctErr: maxPctErr.toFixed(2), allPass }
}

export function parsePoints(text, fallback) {
  if (text && text.trim()) {
    return text.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n))
  }
  return fallback
}

/** Test-point table: pts are % of span (0–100). */
export function buildRows(pts, lo, hi, outputMode) {
  const loN = parseFloat(lo), hiN = parseFloat(hi)
  const span = hiN - loN
  return pts.map(pt => {
    const inputVal = (loN + (pt / 100) * span).toFixed(3)
    if (outputMode === 'mA') {
      return { input: inputVal, expected: (4 + (pt / 100) * MA_SPAN).toFixed(3), measured: '' }
    }
    return { input: inputVal, expected: inputVal, measured: '' }
  })
}

export function rowsPass(rows, tol, tolMode, lo, hi, outputMode) {
  const span = getSpan(lo, hi)
  const outputSpan = outputMode === 'mA' ? MA_SPAN : span
  return rows.every(r =>
    isPass(calcError(r.measured, r.expected), tol, tolMode, outputSpan, span) !== false)
}

export function switchSpan(setpoint, reset) {
  const sp = parseFloat(setpoint), rp = parseFloat(reset)
  return Math.abs(sp - rp) || Math.abs(sp) || 1
}

export function switchPass(sw, setpoint, reset, tol, tolMode) {
  const sp = parseFloat(setpoint), rp = parseFloat(reset)
  const span = switchSpan(sp, rp)
  const expected = { tripUp: sp, resetUp: rp, tripDown: sp, resetDown: rp }
  return Object.entries(expected).every(([k, exp]) => {
    const err = sw?.[k] ? parseFloat(sw[k]) - exp : null
    return err === null || isNaN(err) || isPass(err, tol, tolMode, span) !== false
  })
}

/** Returns a list of human-readable problems with the setup step (empty = valid). */
export function validateSetup({ isSwitch, lo, hi, tol, setpoint, resetPoint, customPoints }) {
  const problems = []
  const t = parseFloat(tol)
  if (isNaN(t) || t <= 0) problems.push('Tolerance must be greater than 0')
  if (isSwitch) {
    if (isNaN(parseFloat(setpoint))) problems.push('Enter a trip setpoint')
    if (isNaN(parseFloat(resetPoint))) problems.push('Enter a reset point')
  } else {
    const l = parseFloat(lo), h = parseFloat(hi)
    if (isNaN(l) || isNaN(h)) problems.push('Enter lower and upper range')
    else if (l === h) problems.push('Upper range must differ from lower range')
    if (customPoints && customPoints.trim() && parsePoints(customPoints, []).length === 0)
      problems.push('Custom test points must be numbers separated by commas')
  }
  return problems
}
