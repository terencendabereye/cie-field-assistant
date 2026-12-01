import { describe, it, expect } from 'vitest'
import {
  calcError, calcPctError, isPass, getSpan, buildRows, calcOverallError,
  rowsPass, switchPass, validateSetup, parsePoints,
} from './calc'

describe('error maths', () => {
  it('calcError handles strings and blanks', () => {
    expect(calcError('12.1', '12')).toBeCloseTo(0.1)
    expect(calcError('', '12')).toBeNull()
    expect(calcError('abc', '12')).toBeNull()
  })
  it('calcPctError is relative to span', () => {
    expect(calcPctError(0.16, 16)).toBeCloseTo(1)
    expect(calcPctError(null, 16)).toBeNull()
  })
  it('getSpan is absolute and never zero', () => {
    expect(getSpan('0', '100')).toBe(100)
    expect(getSpan('100', '0')).toBe(100)
    expect(getSpan('5', '5')).toBe(1)
  })
})

describe('isPass', () => {
  it('% mode uses the output span, boundary inclusive', () => {
    expect(isPass(0.32, 2, 'pct', 16)).toBe(true)   // exactly 2 %
    expect(isPass(0.33, 2, 'pct', 16)).toBe(false)
    expect(isPass(-0.33, 2, 'pct', 16)).toBe(false)
  })
  it('abs mode on a direct instrument compares in engineering units', () => {
    expect(isPass(0.5, 0.5, 'abs', 10, 10)).toBe(true)
    expect(isPass(0.6, 0.5, 'abs', 10, 10)).toBe(false)
  })
  it('abs mode on a 4-20 mA instrument converts mA error to engineering units', () => {
    // 0–10 bar, 0.1 mA error = 0.1/16*10 = 0.0625 bar
    expect(isPass(0.1, 0.1, 'abs', 16, 10)).toBe(true)   // 0.0625 bar <= 0.1 bar
    expect(isPass(0.2, 0.1, 'abs', 16, 10)).toBe(false)  // 0.125 bar  > 0.1 bar
  })
  it('returns null when there is no reading', () => {
    expect(isPass(null, 2, 'pct', 16)).toBeNull()
  })
})

describe('buildRows', () => {
  it('builds mA rows for 0–10 bar', () => {
    const rows = buildRows([0, 50, 100], '0', '10', 'mA')
    expect(rows.map(r => r.input)).toEqual(['0.000', '5.000', '10.000'])
    expect(rows.map(r => r.expected)).toEqual(['4.000', '12.000', '20.000'])
  })
  it('builds direct rows where expected equals input', () => {
    const rows = buildRows([0, 25], '10', '20', 'direct')
    expect(rows[1]).toEqual({ input: '12.500', expected: '12.500', measured: '' })
  })
  it('supports reverse-acting ranges', () => {
    const rows = buildRows([0, 100], '10', '0', 'mA')
    expect(rows.map(r => r.input)).toEqual(['10.000', '0.000'])
  })
})

describe('overall error / pass', () => {
  const rows = () => buildRows([0, 50, 100], '0', '100', 'mA')
  it('flags a failing point', () => {
    const r = rows(); r[0].measured = '4.00'; r[1].measured = '12.40'; r[2].measured = '20.00'
    const o = calcOverallError(r, 2, 'pct', '0', '100', 'mA')
    expect(o.maxAbsErr).toBe('0.4000')
    expect(o.maxPctErr).toBe('2.50')
    expect(o.allPass).toBe(false)
    expect(rowsPass(r, 2, 'pct', '0', '100', 'mA')).toBe(false)
  })
  it('passes when within tolerance and ignores unread rows', () => {
    const r = rows(); r[0].measured = '4.05'
    expect(rowsPass(r, 2, 'pct', '0', '100', 'mA')).toBe(true)
  })
})

describe('switch', () => {
  it('passes within tolerance of the deadband', () => {
    expect(switchPass({ tripUp: '10.1', resetUp: '8.05' }, '10', '8', 5, 'pct')).toBe(true)
  })
  it('fails outside tolerance', () => {
    expect(switchPass({ tripUp: '11', resetUp: '8' }, '10', '8', 5, 'pct')).toBe(false)
  })
  it('does not divide by zero when trip equals reset', () => {
    expect(switchPass({ tripUp: '10.1' }, '10', '10', 2, 'pct')).toBe(true)
  })
})

describe('validateSetup', () => {
  const ok = { isSwitch: false, lo: '0', hi: '100', tol: '2', setpoint: '', resetPoint: '', customPoints: '' }
  it('accepts a valid setup', () => expect(validateSetup(ok)).toEqual([]))
  it('rejects equal range and bad tolerance', () => {
    expect(validateSetup({ ...ok, hi: '0' })).toHaveLength(1)
    expect(validateSetup({ ...ok, tol: '0' })).toHaveLength(1)
    expect(validateSetup({ ...ok, tol: '' })).toHaveLength(1)
  })
  it('rejects junk custom points', () => {
    expect(validateSetup({ ...ok, customPoints: 'a,b' })).toHaveLength(1)
  })
  it('requires switch points', () => {
    expect(validateSetup({ ...ok, isSwitch: true })).toHaveLength(2)
  })
  it('parsePoints falls back and filters', () => {
    expect(parsePoints('', [1])).toEqual([1])
    expect(parsePoints('0, 50,x,100', [1])).toEqual([0, 50, 100])
  })
})
