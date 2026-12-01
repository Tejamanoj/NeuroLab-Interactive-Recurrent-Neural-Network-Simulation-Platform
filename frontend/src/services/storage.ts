import { ArchitectureId, NeuroLabSettings, NeuroLabStats } from '../types/simulation'

const SETTINGS_KEY = 'neurolab_settings_v1'
const STATS_KEY = 'neurolab_stats_v1'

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

export function getSettings(): NeuroLabSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: NeuroLabSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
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
  localStorage.setItem(STATS_KEY, JSON.stringify(updated))
}

export function recordPracticeAttempt(correct: boolean): void {
  const stats = getStats()
  const updated: NeuroLabStats = {
    ...stats,
    problemsAttempted: stats.problemsAttempted + 1,
    problemsSolved: stats.problemsSolved + (correct ? 1 : 0),
  }
  localStorage.setItem(STATS_KEY, JSON.stringify(updated))
}

export function toggleTopicCompleted(topicId: string): NeuroLabStats {
  const stats = getStats()
  const exists = stats.completedTopics.includes(topicId)
  const completedTopics = exists
    ? stats.completedTopics.filter((id) => id !== topicId)
    : [...stats.completedTopics, topicId]
  const updated: NeuroLabStats = { ...stats, completedTopics }
  localStorage.setItem(STATS_KEY, JSON.stringify(updated))
  return updated
}

export function resetAllProgress(): void {
  localStorage.removeItem(STATS_KEY)
}

export function formatNum(val: number, precision?: number): string {
  const p = precision ?? getSettings().precision
  if (!Number.isFinite(val)) return '—'
  return val.toFixed(p)
}
