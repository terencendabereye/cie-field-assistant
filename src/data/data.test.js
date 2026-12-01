import { describe, it, expect } from 'vitest'
import katex from 'katex'
import { unitCategories, convert } from './units'
import { formulaCategories } from './formulas'

const cat = id => unitCategories.find(c => c.id === id)
const unit = (c, id) => c.units.find(u => u.id === id)
const conv = (v, c, a, b) => convert(v, unit(cat(c), a), unit(cat(c), b), cat(c))

describe('unit conversions', () => {
  it('pressure', () => {
    expect(conv(1, 'pressure', 'bar', 'kpa')).toBeCloseTo(100)
    expect(conv(1, 'pressure', 'atm', 'psi')).toBeCloseTo(14.696, 2)
    expect(conv(1, 'pressure', 'bar', 'mwc')).toBeCloseTo(10.197, 2)
    expect(conv(1, 'pressure', 'kgcm2', 'bar')).toBeCloseTo(0.980665, 5)
    expect(conv(100, 'pressure', 'inh2o', 'mbar')).toBeCloseTo(249.089, 2)
  })
  it('temperature', () => {
    expect(conv(100, 'temperature', 'c', 'f')).toBeCloseTo(212)
    expect(conv(-40, 'temperature', 'c', 'f')).toBeCloseTo(-40)
    expect(conv(0, 'temperature', 'k', 'c')).toBeCloseTo(-273.15)
  })
  it('flow, power, energy, length', () => {
    expect(conv(3600, 'flow', 'm3h', 'm3s')).toBeCloseTo(1)
    expect(conv(60, 'flow', 'lm', 'ls')).toBeCloseTo(1)
    expect(conv(1, 'power', 'hp', 'kw')).toBeCloseTo(0.7457, 4)
    expect(conv(1, 'energy', 'kwh', 'kj')).toBeCloseTo(3600)
    expect(conv(1, 'length', 'ft', 'in')).toBeCloseTo(12)
  })
  it('every category has >=2 units with unique ids and finite factors, and round-trips', () => {
    for (const c of unitCategories) {
      expect(c.units.length).toBeGreaterThanOrEqual(2)
      expect(new Set(c.units.map(u => u.id)).size).toBe(c.units.length)
      for (const u of c.units) {
        if (!c.special) expect(u.factor).toBeGreaterThan(0)
        const back = convert(convert(123.4, u, c.units[0], c), c.units[0], u, c)
        expect(back).toBeCloseTo(123.4, 6)
      }
    }
  })
})

describe('formula library', () => {
  it('has unique ids and every expression is valid LaTeX', () => {
    const ids = new Set()
    for (const c of formulaCategories) for (const f of c.formulas) {
      expect(ids.has(f.id)).toBe(false); ids.add(f.id)
      expect(() => katex.renderToString(f.expr, { throwOnError: true }), f.id).not.toThrow()
    }
  })
})
