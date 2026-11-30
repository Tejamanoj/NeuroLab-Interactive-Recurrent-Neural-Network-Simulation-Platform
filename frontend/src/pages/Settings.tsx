import { useState } from 'react'
import { Settings as SettingsIcon, Save, Trash2, Check } from 'lucide-react'
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  resetAllProgress,
} from '../services/storage'

export default function Settings() {
  const [settings, setSettings] = useState(getSettings)
  const [saved, setSaved] = useState(false)
  const [cleared, setCleared] = useState(false)

  const handleSave = () => {
    saveSettings(settings)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  const handleResetProgress = () => {
    resetAllProgress()
    setCleared(true)
    window.setTimeout(() => setCleared(false), 2000)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center text-slate-200">
          <SettingsIcon size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Settings</h1>
          <p className="text-xs text-slate-400">
            Configure numerical precision, animation timing, and backend connection
          </p>
        </div>
      </div>

      <div className="bg-glass p-6 space-y-5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-300">
            Display Rounding Precision (decimal places)
          </span>
          <select
            value={settings.precision}
            onChange={(e) =>
              setSettings({ ...settings, precision: Number(e.target.value) })
            }
            className="neuro-input"
          >
            <option value={2}>2 decimal places</option>
            <option value={4}>4 decimal places (Recommended)</option>
            <option value={6}>6 decimal places</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-300">
            Default Playback Step Interval (ms)
          </span>
          <input
            type="number"
            min={200}
            max={3000}
            step={100}
            value={settings.defaultSpeedMs}
            onChange={(e) =>
              setSettings({ ...settings, defaultSpeedMs: Number(e.target.value) })
            }
            className="neuro-input"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-300">
            FastAPI Backend Base URL
          </span>
          <input
            type="text"
            value={settings.apiBaseUrl}
            onChange={(e) =>
              setSettings({ ...settings, apiBaseUrl: e.target.value })
            }
            className="neuro-input"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
          <div className="flex gap-2">
            <button onClick={handleSave} className="neuro-btn-primary">
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saved ? 'Saved!' : 'Save Settings'}
            </button>
            <button
              onClick={() => setSettings(DEFAULT_SETTINGS)}
              className="neuro-btn-secondary"
            >
              Restore Defaults
            </button>
          </div>

          <button
            onClick={handleResetProgress}
            className="neuro-btn-secondary !text-rose-300 !border-rose-500/30 hover:!bg-rose-500/10"
          >
            <Trash2 size={15} />
            {cleared ? 'Progress Cleared' : 'Reset Learning Progress'}
          </button>
        </div>
      </div>
    </div>
  )
}
