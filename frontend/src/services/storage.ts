import { ArchitectureId, NeuroLabSettings, NeuroLabStats } from '../types/simulation'

const SETTINGS_KEY = 'neurolab_settings_v1'
const STATS_KEY = 'neurolab_stats_v1'
const PAGE_STATE_PREFIX = 'neurolab_page_state_v1_'

export const STATS_UPDATED_EVENT = 'neurolab:stats-updated'

const envApiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export const DEFAULT_SETTINGS: NeuroLabSettings = {
  precision: 4,
  defaultSpeedMs: 900,
  apiBaseUrl: envApiBaseUrl || 'http://127.0.0.1:8000',
  showIntermediateTerms: true,
}

export const DEFAULT_STATS: NeuroLabStats = {
  simulationsRun: 0,
  problemsSolved: 0,
  problemsAttempted: 0,
  completedTopics: [],
  recentSimulations: [],
}

function emitStatsUpdated(): void {
  window.dispatchEvent(new Event(STATS_UPDATED_EVENT))
}

export function getSettings(): NeuroLabSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<NeuroLabSettings>
    const storedUrl = (parsed.apiBaseUrl ?? '').trim().replace(/\/+$/, '')
    const resolvedUrl =
      envApiBaseUrl && (!storedUrl || storedUrl === 'http://127.0.0.1:8000')
        ? envApiBaseUrl
        : storedUrl || DEFAULT_SETTINGS.apiBaseUrl
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      apiBaseUrl: resolvedUrl,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: NeuroLabSettings): void {
  const cleaned: NeuroLabSettings = {
    ...settings,
    apiBaseUrl: settings.apiBaseUrl.trim().replace(/\/+$/, '') || DEFAULT_SETTINGS.apiBaseUrl,
  }
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(cleaned))
}

export function getStats(): NeuroLabStats {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (!raw) return DEFAULT_STATS
    return { ...DEFAULT_STATS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_STATS
  }
}

function saveStats(stats: NeuroLabStats): void {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats))
  emitStatsUpdated()
}

export function recordSimulation(arch: ArchitectureId, title: string, summary: string): void {
  const stats = getStats()
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    arch,
    title,
    summary,
    timestamp: new Date().toISOString(),
  }
  const updated: NeuroLabStats = {
    ...stats,
    simulationsRun: stats.simulationsRun + 1,
    recentSimulations: [entry, ...stats.recentSimulations].slice(0, 8),
  }
  saveStats(updated)
}

export function recordPracticeAttempt(correct: boolean): void {
  const stats = getStats()
  const updated: NeuroLabStats = {
    ...stats,
    problemsAttempted: stats.problemsAttempted + 1,
    problemsSolved: stats.problemsSolved + (correct ? 1 : 0),
  }
  saveStats(updated)
}

export function toggleTopicCompleted(topicId: string): NeuroLabStats {
  const stats = getStats()
  const exists = stats.completedTopics.includes(topicId)
  const completedTopics = exists
    ? stats.completedTopics.filter((id) => id !== topicId)
    : [...stats.completedTopics, topicId]
  const updated: NeuroLabStats = { ...stats, completedTopics }
  saveStats(updated)
  return updated
}

export function resetAllProgress(): void {
  localStorage.removeItem(STATS_KEY)
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (k && (k.startsWith(PAGE_STATE_PREFIX) || k.startsWith('neurolab_practice_state_v1'))) {
        localStorage.removeItem(k)
      }
    }
  } catch {
    // ignore storage errors
  }
  emitStatsUpdated()
}

export function loadPageState<T>(pageId: string): Partial<T> {
  try {
    const raw = localStorage.getItem(`${PAGE_STATE_PREFIX}${pageId}`)
    return raw ? (JSON.parse(raw) as Partial<T>) : {}
  } catch {
    return {}
  }
}

export function savePageState<T>(pageId: string, state: T): void {
  try {
    localStorage.setItem(`${PAGE_STATE_PREFIX}${pageId}`, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
}

export function formatNum(val: number, precision?: number): string {
  const p = precision ?? getSettings().precision
  if (!Number.isFinite(val)) return '—'
  return val.toFixed(p)
}
