// Shared localStorage helpers + backup/restore.

export const DATA_KEYS = {
  notes: 'cie_notes_v1',
  schedule: 'cie_schedule_v1',
  calibrations: 'cie_calibrations_v1',
  formulas: 'cie_custom_formulas_v1',
}

export const BACKUP_APP = 'cie-field-assistant'

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function loadJSON(key, fallback = []) {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return v ?? fallback
  } catch { return fallback }
}

export function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true }
  catch (e) { console.error(`Saving "${key}" failed (storage full?)`, e); return false }
}

export function buildBackup(storage = localStorage) {
  const data = {}
  for (const [name, key] of Object.entries(DATA_KEYS)) {
    try { data[name] = JSON.parse(storage.getItem(key)) ?? [] } catch { data[name] = [] }
  }
  return { app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), data }
}

/** Parses and validates backup text. Throws Error with a user-readable message. */
export function parseBackup(text) {
  let obj
  try { obj = JSON.parse(text) } catch { throw new Error('File is not valid JSON') }
  if (!obj || obj.app !== BACKUP_APP || typeof obj.data !== 'object' || obj.data === null)
    throw new Error('Not a CIE Field Assistant backup file')
  const clean = {}
  for (const name of Object.keys(DATA_KEYS)) {
    const v = obj.data[name]
    if (v === undefined) continue
    if (!Array.isArray(v)) throw new Error(`Backup section "${name}" is malformed`)
    clean[name] = v
  }
  if (Object.keys(clean).length === 0) throw new Error('Backup contains no data')
  return clean
}

/** Merge (by id) or replace each section present in `data`. Returns counts. */
export function applyBackup(data, mode = 'merge', storage = localStorage) {
  const counts = {}
  for (const [name, incoming] of Object.entries(data)) {
    const key = DATA_KEYS[name]
    let result = incoming
    if (mode === 'merge') {
      let current = []
      try { current = JSON.parse(storage.getItem(key)) ?? [] } catch { current = [] }
      const ids = new Set(incoming.map(i => i?.id))
      result = [...incoming, ...current.filter(c => !ids.has(c?.id))]
    }
    storage.setItem(key, JSON.stringify(result))
    counts[name] = incoming.length
  }
  return counts
}

export function clearData(names, storage = localStorage) {
  names.forEach(n => storage.removeItem(DATA_KEYS[n]))
}
