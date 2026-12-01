import { useState, useRef } from 'react'
import { Sun, Moon, Type, Trash2, Info, ChevronRight, Download, Upload } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { useFontSize } from '../../hooks/useFontSize'
import { buildBackup, parseBackup, applyBackup, clearData } from '../../lib/storage'

const VERSION = __APP_VERSION__

function Section({ title, children }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold uppercase tracking-widest px-1 mb-1"
         style={{ color: 'var(--text-faint)', fontFamily: "'JetBrains Mono', monospace" }}>
        {title}
      </p>
      <div className="rounded-xl overflow-hidden"
           style={{ border: '1px solid var(--border)', background: 'var(--bg-light)' }}>
        {children}
      </div>
    </div>
  )
}

function Row({ icon: Icon, label, children, danger, onClick, last }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}
      className={`flex items-center gap-3 px-4 py-3.5 ${onClick ? 'cursor-pointer active:opacity-70' : ''}`}
      style={{ borderBottom: last ? 'none' : '1px solid var(--border)' }}
    >
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
           style={{ background: danger ? 'rgba(239,68,68,0.12)' : 'var(--bg-mid)' }}>
        <Icon size={14} style={{ color: danger ? '#ef4444' : 'var(--amber)' }} />
      </div>
      <span className="flex-1 text-sm font-medium" style={{ color: danger ? '#ef4444' : 'var(--text)' }}>
        {label}
      </span>
      {children}
      {onClick && !children && <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />}
    </div>
  )
}

function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4"
         style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="w-full max-w-sm rounded-2xl p-5 flex flex-col gap-4"
           style={{ background: 'var(--bg-light)', border: '1px solid var(--border)' }}>
        <p className="text-sm text-center" style={{ color: 'var(--text)' }}>{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold"
                  style={{ background: 'var(--bg-mid)', color: 'var(--text)' }}>
            Cancel
          </button>
          <button onClick={onConfirm}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold"
                  style={{ background: '#ef4444', color: '#fff' }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { dark, toggle } = useTheme()
  const { size, setSize } = useFontSize()
  const [confirm, setConfirm] = useState(null) // 'notes' | 'tasks' | 'calibrations' | null
  const [msg, setMsg] = useState(null) // { ok, text }
  const fileRef = useRef(null)

  const clearAndReload = (name) => {
    clearData([name])
    setConfirm(null)
    window.location.reload() // pages read storage on mount; reload so open state can't re-save old data
  }

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cie-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg({ ok: true, text: 'Backup downloaded' })
  }

  const importBackup = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      const counts = applyBackup(data, 'merge')
      const total = Object.values(counts).reduce((a, b) => a + b, 0)
      setMsg({ ok: true, text: `Imported ${total} items. Reloading…` })
      setTimeout(() => window.location.reload(), 800)
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-4 py-4 flex flex-col gap-5">

        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Settings</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-faint)' }}>App preferences and data management</p>
        </div>

        {/* Appearance */}
        <Section title="Appearance">
          <Row icon={dark ? Moon : Sun} label={dark ? 'Dark Mode' : 'Light Mode'} last>
            <button
              onClick={toggle}
              role="switch" aria-checked={dark} aria-label="Dark mode"
              className="relative w-11 h-6 rounded-full transition-colors duration-200"
              style={{ background: dark ? 'var(--amber)' : 'var(--bg-mid)' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full transition-transform duration-200"
                style={{
                  background: '#fff',
                  left: '2px',
                  transform: dark ? 'translateX(20px)' : 'translateX(0)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                }}
              />
            </button>
          </Row>
        </Section>

        {/* Text Size */}
        <Section title="Text Size">
          <Row icon={Type} label="Font Size" last>
            <div className="flex items-center gap-2">
              <span className="text-xs mono" style={{ color: 'var(--text-faint)' }}>A</span>
              <input
                type="range" aria-label="Font size"
                min={12}
                max={22}
                value={size}
                onChange={e => setSize(parseInt(e.target.value))}
                style={{ width: '120px', accentColor: 'var(--amber)' }}
              />
              <span className="text-base mono font-bold" style={{ color: 'var(--text-faint)' }}>A</span>
              <span className="mono text-xs" style={{ color: 'var(--amber)', minWidth: '32px' }}>{size}px</span>
            </div>
          </Row>
        </Section>

        {/* Data Management */}
        <Section title="Data">
          <Row icon={Download} label="Export backup (JSON)" onClick={exportBackup} />
          <Row icon={Upload} label="Import backup (merge)" onClick={() => fileRef.current?.click()} />
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={importBackup} style={{ display: 'none' }} />
          <Row icon={Trash2} label="Clear all notes" danger onClick={() => setConfirm('notes')} />
          <Row icon={Trash2} label="Clear all tasks" danger onClick={() => setConfirm('tasks')} />
          <Row icon={Trash2} label="Clear all calibrations" danger onClick={() => setConfirm('calibrations')} last />
        </Section>
        <p className="text-xs px-1" role="status" style={{ color: msg ? (msg.ok ? '#4ade80' : '#f87171') : 'var(--text-faint)' }}>
          {msg ? msg.text : 'Data lives only on this device. Export a backup regularly.'}
        </p>

        {/* App Info */}
        <Section title="About">
          <Row icon={Info} label="Version" last>
            <span className="text-xs mono" style={{ color: 'var(--text-faint)' }}>v{VERSION}</span>
          </Row>
        </Section>

        <p className="text-center text-xs pb-2" style={{ color: 'var(--text-faint)' }}>
          CIE Field Assistant · Built for power plant teams
        </p>
      </div>

      {/* Confirm dialogs */}
      {confirm && (
        <ConfirmDialog
          message={`Delete all ${confirm}? This cannot be undone.`}
          onConfirm={() => clearAndReload(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
