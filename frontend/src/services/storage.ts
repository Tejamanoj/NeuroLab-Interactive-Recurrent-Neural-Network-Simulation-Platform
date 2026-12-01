import {
  ArchitectureId,
  AuthSession,
  NeuroLabSettings,
  NeuroLabStats,
} from '../types/simulation'

const SETTINGS_KEY = 'neurolab_settings_v1'
const STATS_KEY = 'neurolab_stats_v1'
const AUTH_KEY = 'neurolab_auth_v1'
const GUEST_KEY = 'neurolab_guest_v1'

export const STATS_UPDATED_EVENT = 'neurolab:stats-updated'
export const AUTH_UPDATED_EVENT = 'neurolab:auth-updated'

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

function emitAuthUpdated(): void {
  window.dispatchEvent(new Event(AUTH_UPDATED_EVENT))
}

export function getAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    if (!parsed?.token || !parsed?.user?.username) return null
    return parsed
  } catch {
    return null
  }
}

export function isGuestMode(): boolean {
  try {
    return localStorage.getItem(GUEST_KEY) === '1'
  } catch {
    return false
  }
}

export function isAuthenticatedOrGuest(): boolean {
  return Boolean(getAuthSession()) || isGuestMode()
}

export function getUserStorageSuffix(): string {
  const session = getAuthSession()
  return session ? `user_${session.user.username}` : 'guest'
}

function getStatsKey(): string {
  const session = getAuthSession()
  return session ? `${STATS_KEY}_${session.user.username}` : STATS_KEY
}

function saveStatsLocal(stats: NeuroLabStats): void {
  localStorage.setItem(getStatsKey(), JSON.stringify(stats))
  emitStatsUpdated()
}

function hasAnyProgress(stats: NeuroLabStats): boolean {
  return (
    stats.simulationsRun > 0 ||
    stats.problemsAttempted > 0 ||
    stats.problemsSolved > 0 ||
    stats.completedTopics.length > 0 ||
    stats.recentSimulations.length > 0
  )
}

function normalizeStats(raw: Partial<NeuroLabStats> | null | undefined): NeuroLabStats {
  return {
    simulationsRun: Number(raw?.simulationsRun) || 0,
    problemsSolved: Number(raw?.problemsSolved) || 0,
    problemsAttempted: Number(raw?.problemsAttempted) || 0,
    completedTopics: Array.isArray(raw?.completedTopics) ? raw.completedTopics : [],
    recentSimulations: Array.isArray(raw?.recentSimulations) ? raw.recentSimulations : [],
  }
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
    const raw = localStorage.getItem(getStatsKey())
    if (!raw) return DEFAULT_STATS
    return { ...DEFAULT_STATS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_STATS
  }
}

async function pushProgressToServer(stats: NeuroLabStats): Promise<void> {
  const session = getAuthSession()
  if (!session) return
  try {
    const { apiBaseUrl } = getSettings()
    const resp = await fetch(`${apiBaseUrl}/api/v1/auth/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(stats),
    })
    if (resp.status === 401) {
      localStorage.removeItem(AUTH_KEY)
      emitAuthUpdated()
    }
  } catch {
    // Local cache preserves stats if backend is temporarily offline/sleeping
  }
}

export async function syncProgressFromServer(): Promise<NeuroLabStats | null> {
  const session = getAuthSession()
  if (!session) return null
  try {
    const { apiBaseUrl } = getSettings()
    const resp = await fetch(`${apiBaseUrl}/api/v1/auth/progress`, {
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    })
    if (resp.status === 401) {
      localStorage.removeItem(AUTH_KEY)
      emitAuthUpdated()
      return null
    }
    if (!resp.ok) return null
    const remote = normalizeStats(await resp.json())
    const local = getStats()

    // If remote is empty (e.g. ephemeral disk restart) while browser kept progress for this user, restore it upstream
    if (!hasAnyProgress(remote) && hasAnyProgress(local)) {
      void pushProgressToServer(local)
      return local
    }

    saveStatsLocal(remote)
    return remote
  } catch {
    return null
  }
}

async function handleAuthSuccess(data: {
  token: string
  user: AuthSession['user']
  progress?: Partial<NeuroLabStats>
}): Promise<AuthSession> {
  const session: AuthSession = { token: data.token, user: data.user }
  localStorage.setItem(AUTH_KEY, JSON.stringify(session))
  localStorage.removeItem(GUEST_KEY)

  const remote = normalizeStats(data.progress)
  const existingUserLocal = getStats()
  if (hasAnyProgress(remote) || !hasAnyProgress(existingUserLocal)) {
    saveStatsLocal(remote)
  } else {
    void pushProgressToServer(existingUserLocal)
  }

  emitAuthUpdated()
  return session
}

async function parseErrorMessage(resp: Response, fallback: string): Promise<string> {
  try {
    const body = await resp.json()
    if (typeof body?.detail === 'string') return body.detail
  } catch {
    // ignore non-JSON body
  }
  return `${fallback} (HTTP ${resp.status})`
}

export async function registerUser(
  username: string,
  email: string,
  password: string,
  displayName?: string
): Promise<AuthSession> {
  const { apiBaseUrl } = getSettings()
  const resp = await fetch(`${apiBaseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: username.trim(),
      email: email.trim(),
      password,
      display_name: displayName?.trim() || undefined,
    }),
  })
  if (!resp.ok) {
    throw new Error(await parseErrorMessage(resp, 'Registration failed'))
  }
  const data = await resp.json()
  return handleAuthSuccess(data)
}

export async function loginUser(identifier: string, password: string): Promise<AuthSession> {
  const { apiBaseUrl } = getSettings()
  const cleaned = identifier.trim()
  const resp = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: cleaned,
      username: cleaned,
      password,
    }),
  })
  if (!resp.ok) {
    throw new Error(await parseErrorMessage(resp, 'Login failed'))
  }
  const data = await resp.json()
  return handleAuthSuccess(data)
}

export function continueAsGuest(): void {
  localStorage.removeItem(AUTH_KEY)
  localStorage.setItem(GUEST_KEY, '1')
  emitAuthUpdated()
  emitStatsUpdated()
}

export function logoutUser(): void {
  localStorage.removeItem(AUTH_KEY)
  localStorage.removeItem(GUEST_KEY)
  emitAuthUpdated()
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
  saveStatsLocal(updated)
  void pushProgressToServer(updated)
}

export function recordPracticeAttempt(correct: boolean): void {
  const stats = getStats()
  const updated: NeuroLabStats = {
    ...stats,
    problemsAttempted: stats.problemsAttempted + 1,
    problemsSolved: stats.problemsSolved + (correct ? 1 : 0),
  }
  saveStatsLocal(updated)
  void pushProgressToServer(updated)
}

export function toggleTopicCompleted(topicId: string): NeuroLabStats {
  const stats = getStats()
  const exists = stats.completedTopics.includes(topicId)
  const completedTopics = exists
    ? stats.completedTopics.filter((id) => id !== topicId)
    : [...stats.completedTopics, topicId]
  const updated: NeuroLabStats = { ...stats, completedTopics }
  saveStatsLocal(updated)
  void pushProgressToServer(updated)
  return updated
}

export function resetAllProgress(): void {
  saveStatsLocal(DEFAULT_STATS)
  const session = getAuthSession()
  if (session) {
    const { apiBaseUrl } = getSettings()
    void fetch(`${apiBaseUrl}/api/v1/auth/progress/reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}` },
    }).catch(() => {})
  }
}

export function formatNum(val: number, precision?: number): string {
  const p = precision ?? getSettings().precision
  if (!Number.isFinite(val)) return '—'
  return val.toFixed(p)
}
