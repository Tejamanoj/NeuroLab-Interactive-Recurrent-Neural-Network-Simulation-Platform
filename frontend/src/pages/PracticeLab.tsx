import { useEffect, useState } from 'react'
import {
  Calculator,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react'
import {
  STATS_UPDATED_EVENT,
  getSettings,
  getStats,
  getUserStorageSuffix,
  recordPracticeAttempt,
} from '../services/storage'

interface ParamItem {
  name: string
  value: number | string
}

interface ProblemData {
  problem_id: string
  arch: string
  difficulty: string
  prompt: string
  parameters: ParamItem[]
}

interface EvaluationResult {
  problem_id: string
  correct: boolean
  user_answer: number
  expected_answer: number
  absolute_error: number
  tolerance: number
  feedback: string
  steps: string[]
}

interface PersistedPracticeState {
  arch: 'rnn' | 'lstm' | 'gru' | 'seq2seq'
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'challenge'
  tolerance: number
  problem: ProblemData | null
  hint: string | null
  answerInput: string
  evaluation: EvaluationResult | null
}

function getPracticeStorageKey(): string {
  return `neurolab_practice_state_v1_${getUserStorageSuffix()}`
}

function loadPracticeState(): Partial<PersistedPracticeState> {
  try {
    const raw = localStorage.getItem(getPracticeStorageKey())
    return raw ? (JSON.parse(raw) as Partial<PersistedPracticeState>) : {}
  } catch {
    return {}
  }
}

export default function PracticeLab() {
  const [initial] = useState<Partial<PersistedPracticeState>>(() => loadPracticeState())
  const [arch, setArch] = useState<'rnn' | 'lstm' | 'gru' | 'seq2seq'>(initial.arch ?? 'rnn')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced' | 'challenge'>(
    initial.difficulty ?? 'beginner'
  )
  const [tolerance, setTolerance] = useState<number>(initial.tolerance ?? 0.02)

  const [problem, setProblem] = useState<ProblemData | null>(initial.problem ?? null)
  const [hint, setHint] = useState<string | null>(initial.hint ?? null)
  const [answerInput, setAnswerInput] = useState<string>(initial.answerInput ?? '')
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(initial.evaluation ?? null)
  const [stats, setStats] = useState(() => getStats())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onStatsChange = () => setStats(getStats())
    window.addEventListener(STATS_UPDATED_EVENT, onStatsChange)
    return () => window.removeEventListener(STATS_UPDATED_EVENT, onStatsChange)
  }, [])

  useEffect(() => {
    try {
      const state: PersistedPracticeState = {
        arch,
        difficulty,
        tolerance,
        problem,
        hint,
        answerInput,
        evaluation,
      }
      localStorage.setItem(getPracticeStorageKey(), JSON.stringify(state))
    } catch {
      // ignore storage quota errors
    }
  }, [arch, difficulty, tolerance, problem, hint, answerInput, evaluation])

  const generateProblem = async () => {
    setLoading(true)
    setError(null)
    setHint(null)
    setEvaluation(null)
    setAnswerInput('')
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/practice/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ arch, difficulty }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: ProblemData = await resp.json()
      setProblem(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to generate problem')
    } finally {
      setLoading(false)
    }
  }

  const requestHint = async () => {
    if (!problem) return
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/practice/hint/${problem.problem_id}`)
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data = await resp.json()
      setHint(data.hint)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not fetch hint')
    }
  }

  const submitAnswer = async () => {
    if (!problem || answerInput.trim() === '') return
    const num = Number(answerInput)
    if (Number.isNaN(num)) {
      setError('Please enter a valid number.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/practice/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem_id: problem.problem_id,
          user_answer: num,
          tolerance,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: EvaluationResult = await resp.json()
      setEvaluation(data)
      recordPracticeAttempt(data.correct)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Submission failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Calculator size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              Numerical Practice Lab
            </h1>
            <p className="text-xs text-slate-400">
              Randomized numerical problems with tolerance validation and step-by-step solutions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-300">
            <CheckCircle2 size={14} className="text-emerald-400" />
            <span>
              {stats.problemsSolved} Solved / {stats.problemsAttempted} Attempted
            </span>
          </div>

          <button onClick={generateProblem} disabled={loading} className="neuro-btn-primary">
            <Sparkles size={16} />
            Generate Problem
          </button>
        </div>
      </div>

      {/* Mode & Category Controls */}
      <div className="bg-glass p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-slate-300">Architecture</span>
          <select
            value={arch}
            onChange={(e) => setArch(e.target.value as typeof arch)}
            className="neuro-input !font-sans"
          >
            <option value="rnn">RNN</option>
            <option value="lstm">LSTM</option>
            <option value="gru">GRU</option>
            <option value="seq2seq">Seq2Seq / Attention</option>
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="text-xs font-medium text-slate-300">Practice Mode</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="neuro-input !font-sans"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="challenge">Challenge Mode (Hidden Formula)</option>
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="text-xs font-medium text-slate-300">Tolerance (±)</span>
          <select
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
            className="neuro-input"
          >
            <option value={0.005}>± 0.005 (Strict)</option>
            <option value={0.02}>± 0.02 (Standard)</option>
            <option value={0.05}>± 0.05 (Relaxed)</option>
          </select>
        </label>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {!problem ? (
        <div className="bg-glass p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            Select an architecture and difficulty mode, then click{' '}
            <span className="text-accentCyan font-semibold">Generate Problem</span> to begin.
          </p>
        </div>
      ) : (
        <div className="bg-glass p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-accentBlue/15 text-accentCyan text-xs font-mono uppercase">
                {problem.arch}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-white/[0.06] text-slate-300 text-xs font-mono uppercase">
                {problem.difficulty}
              </span>
            </div>

            <button
              onClick={requestHint}
              className="neuro-btn-secondary !py-1.5 !px-3 text-xs"
            >
              <Lightbulb size={14} className="text-amber-400" />
              Show Formula Hint
            </button>
          </div>

          <p className="text-base font-medium text-white">{problem.prompt}</p>

          {/* Given Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {problem.parameters.map((p, i) => (
              <div
                key={i}
                className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-2"
              >
                <span className="text-xs text-slate-400">{p.name}</span>
                <span className="text-sm font-mono font-semibold text-slate-100">
                  {String(p.value)}
                </span>
              </div>
            ))}
          </div>

          {hint && (
            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-200">
              Hint: {hint}
            </div>
          )}

          {/* Answer Input */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <input
              type="number"
              step="any"
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Enter your numerical answer (e.g. 0.3185)"
              className="neuro-input flex-1"
            />
            <button onClick={submitAnswer} disabled={loading} className="neuro-btn-primary">
              Check Answer
            </button>
            {evaluation && !evaluation.correct && (
              <button
                onClick={() => {
                  setEvaluation(null)
                  setAnswerInput('')
                }}
                className="neuro-btn-secondary"
              >
                <RotateCcw size={15} />
                Retry
              </button>
            )}
          </div>

          {/* Evaluation & Step-by-step Solution */}
          {evaluation && (
            <div
              className={`p-5 rounded-xl border space-y-3 ${
                evaluation.correct
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-rose-500/10 border-rose-500/30'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                {evaluation.correct ? (
                  <CheckCircle2 size={18} className="text-emerald-400" />
                ) : (
                  <XCircle size={18} className="text-rose-400" />
                )}
                <span className={evaluation.correct ? 'text-emerald-300' : 'text-rose-300'}>
                  {evaluation.feedback}
                </span>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Step-by-Step Solution
                </div>
                {evaluation.steps.map((s, idx) => (
                  <div key={idx} className="text-xs font-mono text-slate-200">
                    {s}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
