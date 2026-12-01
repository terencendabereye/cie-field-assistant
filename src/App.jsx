import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StatusBar } from './components/StatusBar'
import { BottomNav } from './components/BottomNav'
import { ToolsPage } from './modules/tools/ToolsPage'
import { InterpolationTool } from './modules/tools/InterpolationTool'
import { UnitConverter } from './modules/tools/UnitConverter'
const NotesPage = lazy(() => import('./modules/notes/NotesPage').then(m => ({ default: m.NotesPage })))
import { SchedulePage } from './modules/schedule/SchedulePage'
const FormulasPage = lazy(() => import('./modules/FormulasPage').then(m => ({ default: m.FormulasPage })))
const SettingsPage = lazy(() => import('./modules/settings/SettingsPage').then(m => ({ default: m.SettingsPage })))
const CalibrationPage = lazy(() => import('./modules/calibration/CalibrationPage').then(m => ({ default: m.CalibrationPage })))

export default function App() {
  return (
    <HashRouter>
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        maxWidth: '480px',
        margin: '0 auto',
      }}>
        <StatusBar />
        <main className="flex-1 overflow-hidden">
          <Suspense fallback={<div className="p-4 text-sm" style={{ color: 'var(--text-faint)' }}>Loading…</div>}>
          <Routes>
            <Route path="/" element={<Navigate to="/tools/interpolation" replace />} />
            <Route path="/tools" element={<ToolsPage />}>
              <Route path="interpolation" element={<InterpolationTool />} />
              <Route path="units"         element={<UnitConverter />} />
            </Route>
            <Route path="/notes"       element={<NotesPage />} />
            <Route path="/schedule"    element={<SchedulePage />} />
            <Route path="/formulas"    element={<FormulasPage />} />
            <Route path="/calibration" element={<CalibrationPage />} />
            <Route path="/settings"    element={<SettingsPage />} />
            <Route path="*"            element={<Navigate to="/tools/interpolation" replace />} />
          </Routes>
          </Suspense>
        </main>
        <BottomNav />
      </div>
    </HashRouter>
  )
}