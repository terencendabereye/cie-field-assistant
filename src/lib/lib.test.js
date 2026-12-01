import { describe, it, expect } from 'vitest'
import { lerp, formatResult } from './interpolate'
import { buildBackup, parseBackup, applyBackup, clearData, newId, DATA_KEYS } from './storage'

function memStorage(init = {}) {
  const m = new Map(Object.entries(init))
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

describe('interpolate', () => {
  it('interpolates, extrapolates and handles reversed ranges', () => {
    expect(lerp(0, 4, 100, 20, 50)).toBe(12)
    expect(lerp(0, 4, 100, 20, 150)).toBe(28)
    expect(lerp(0, 20, 100, 4, 25)).toBe(16)
  })
  it('returns null for a vertical line', () => expect(lerp(1, 2, 1, 5, 1)).toBeNull())
  it('formats sensibly', () => {
    expect(formatResult(12)).toBe('12')
    expect(formatResult(1 / 3)).toBe('0.3333')
    expect(formatResult(0.00001234)).toBe('1.2340e-5')
    expect(formatResult(NaN)).toBe('—')
    expect(formatResult(0)).toBe('0')
  })
})

describe('storage / backup', () => {
  it('generates unique ids', () => {
    expect(new Set(Array.from({ length: 1000 }, newId)).size).toBe(1000)
  })
  it('round-trips a backup', () => {
    const s = memStorage({ [DATA_KEYS.notes]: JSON.stringify([{ id: 1, title: 'a' }]) })
    const b = buildBackup(s)
    expect(b.data.notes).toHaveLength(1)
    expect(b.data.calibrations).toEqual([])
    const data = parseBackup(JSON.stringify(b))
    const t = memStorage()
    applyBackup(data, 'replace', t)
    expect(JSON.parse(t.getItem(DATA_KEYS.notes))).toEqual([{ id: 1, title: 'a' }])
  })
  it('merge keeps existing items and prefers incoming on id clash', () => {
    const s = memStorage({ [DATA_KEYS.schedule]: JSON.stringify([{ id: 1, v: 'old' }, { id: 2, v: 'keep' }]) })
    applyBackup({ schedule: [{ id: 1, v: 'new' }, { id: 3, v: 'add' }] }, 'merge', s)
    expect(JSON.parse(s.getItem(DATA_KEYS.schedule))).toEqual([{ id: 1, v: 'new' }, { id: 3, v: 'add' }, { id: 2, v: 'keep' }])
  })
  it('rejects bad files', () => {
    expect(() => parseBackup('nope')).toThrow(/JSON/)
    expect(() => parseBackup('{"app":"other","data":{}}')).toThrow(/Not a CIE/)
    expect(() => parseBackup('{"app":"cie-field-assistant","data":{"notes":"x"}}')).toThrow(/malformed/)
    expect(() => parseBackup('{"app":"cie-field-assistant","data":{}}')).toThrow(/no data/)
  })
  it('clearData removes only requested sections', () => {
    const s = memStorage({ [DATA_KEYS.notes]: '[1]', [DATA_KEYS.schedule]: '[2]' })
    clearData(['notes'], s)
    expect(s.getItem(DATA_KEYS.notes)).toBeNull()
    expect(s.getItem(DATA_KEYS.schedule)).toBe('[2]')
  })
})
