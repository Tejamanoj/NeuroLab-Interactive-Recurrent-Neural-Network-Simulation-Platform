export type ArchitectureId = 'rnn' | 'lstm' | 'gru' | 'seq2seq'

export interface RnnRunParams {
  inputs: number[]
  hInit: number
  Wxh: number
  Whh: number
  bh: number
  Why: number
  by: number
}

export interface RnnStepOutput {
  t: number
  x: number
  h_prev: number
  wxh_x: number
  whh_h: number
  sum_hidden: number
  h: number
  why_h: number
  y: number
}

export interface RnnRunResponse {
  steps: RnnStepOutput[]
  final_h: number
  final_y: number
}

export interface RecentSimulation {
  id: string
  arch: ArchitectureId
  title: string
  summary: string
  timestamp: string
}

export interface NeuroLabSettings {
  precision: number
  defaultSpeedMs: number
  apiBaseUrl: string
  showIntermediateTerms: boolean
}

export interface AuthUser {
  id: number
  username: string
  email?: string | null
  displayName: string
}

export interface AuthSession {
  token: string
  user: AuthUser
}

export interface NeuroLabStats {
  simulationsRun: number
  problemsSolved: number
  problemsAttempted: number
  completedTopics: string[]
  recentSimulations: RecentSimulation[]
}
