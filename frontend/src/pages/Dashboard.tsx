import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Cpu,
  Layers,
  Zap,
  GitBranch,
  Play,
  BookOpen,
  Activity,
  CheckCircle2,
  GraduationCap,
  Clock,
  ArrowRight,
  Calculator,
  Scale,
} from 'lucide-react'
import {
  AUTH_UPDATED_EVENT,
  STATS_UPDATED_EVENT,
  getAuthSession,
  getSettings,
  getStats,
} from '../services/storage'
import { NeuroLabStats } from '../types/simulation'

interface ArchCard {
  id: 'rnn' | 'lstm' | 'gru' | 'seq2seq'
  name: string
  fullName: string
  description: string
  characteristics: string[]
  icon: typeof Cpu
  accent: string
  simulatePath: string
  learnTopic: string
}

const ARCHITECTURES: ArchCard[] = [
  {
    id: 'rnn',
    name: 'RNN',
    fullName: 'Recurrent Neural Network',
    description:
      'Processes sequential data by maintaining a hidden state updated via tanh activation at every time step.',
    characteristics: ['Single tanh state', 'Shared weights across time', 'Susceptible to vanishing gradients'],
    icon: Cpu,
    accent: 'from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-400',
    simulatePath: '/rnn',
    learnTopic: 'intro-rnn',
  },
  {
    id: 'lstm',
    name: 'LSTM',
    fullName: 'Long Short-Term Memory',
    description:
      'Introduces an explicit cell state highway and three multiplicative gates to preserve long-range dependencies.',
    characteristics: ['Forget, Input & Output gates', 'Dedicated Cell State C(t)', 'Mitigates vanishing gradients'],
    icon: Layers,
    accent: 'from-violet-500/20 to-purple-500/10 border-violet-500/30 text-violet-400',
    simulatePath: '/lstm',
    learnTopic: 'lstm-arch',
  },
  {
    id: 'gru',
    name: 'GRU',
    fullName: 'Gated Recurrent Unit',
    description:
      'Streamlines gated recurrence with Update and Reset gates, merging cell and hidden state into one vector.',
    characteristics: ['Update z(t) & Reset r(t) gates', 'Fewer parameters than LSTM', 'Fast convergence'],
    icon: Zap,
    accent: 'from-cyan-500/20 to-teal-500/10 border-cyan-500/30 text-cyan-400',
    simulatePath: '/gru',
    learnTopic: 'gru-arch',
  },
  {
    id: 'seq2seq',
    name: 'Seq2Seq',
    fullName: 'Sequence-to-Sequence',
    description:
      'Maps variable-length input sequences to target sequences using an Encoder, Context Vector, and Decoder.',
    characteristics: ['Encoder-Decoder paradigm', 'Teacher forcing & greedy decoding', 'Optional Attention weights'],
    icon: GitBranch,
    accent: 'from-indigo-500/20 to-blue-500/10 border-indigo-500/30 text-indigo-400',
    simulatePath: '/seq2seq',
    learnTopic: 'seq2seq-arch',
  },
]

const TOTAL_THEORY_TOPICS = 15

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<NeuroLabStats>(getStats())
  const [session, setSession] = useState(() => getAuthSession())
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null)

  useEffect(() => {
    const refreshStats = () => setStats(getStats())
    const refreshAuth = () => {
      setSession(getAuthSession())
      setStats(getStats())
    }
    refreshStats()
    window.addEventListener(STATS_UPDATED_EVENT, refreshStats)
    window.addEventListener(AUTH_UPDATED_EVENT, refreshAuth)

    const { apiBaseUrl } = getSettings()
    fetch(`${apiBaseUrl}/`)
      .then((res) => setBackendOnline(res.ok))
      .catch(() => setBackendOnline(false))

    return () => {
      window.removeEventListener(STATS_UPDATED_EVENT, refreshStats)
      window.removeEventListener(AUTH_UPDATED_EVENT, refreshAuth)
    }
  }, [])

  const learningPercent = Math.round(
    (stats.completedTopics.length / TOTAL_THEORY_TOPICS) * 100
  )

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-glass p-6 sm:p-8 relative overflow-hidden"
      >
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-accentBlue/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 w-72 h-72 rounded-full bg-accentViolet/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-medium text-accentCyan">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendOnline === true
                    ? 'bg-emerald-400'
                    : backendOnline === false
                    ? 'bg-amber-400'
                    : 'bg-slate-400 animate-pulse'
                }`}
              />
              {backendOnline === true
                ? 'Simulation Engine Online (FastAPI + NumPy)'
                : backendOnline === false
                ? 'Backend Offline — Start uvicorn on port 8000'
                : 'Checking simulation engine...'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {session ? `Welcome back, ${session.user.displayName}` : 'Welcome to NeuroLab'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Interactive Recurrent Neural Network Simulation Platform. Inspect every
              matrix product, gate activation, and hidden-state transition in real time.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/rnn')}
              className="neuro-btn-primary"
            >
              <Play size={16} />
              Launch RNN Simulator
            </button>
            <button
              onClick={() => navigate('/practice')}
              className="neuro-btn-secondary"
            >
              <Calculator size={16} />
              Practice Lab
            </button>
          </div>
        </div>
      </motion.section>

      {/* Metrics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-glass p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-accentBlue/15 border border-accentBlue/30 flex items-center justify-center text-accentBlue">
            <Activity size={22} />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">
              Simulations Run
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-0.5">
              {stats.simulationsRun}
            </div>
          </div>
        </div>

        <div className="bg-glass p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">
              Problems Solved
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-0.5">
              {stats.problemsSolved}
              <span className="text-sm font-normal text-slate-400 ml-1">
                / {stats.problemsAttempted} attempted
              </span>
            </div>
          </div>
        </div>

        <div className="bg-glass p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-accentViolet/15 border border-accentViolet/30 flex items-center justify-center text-accentViolet">
            <GraduationCap size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
              <span>Learning Progress</span>
              <span className="font-mono text-slate-200">{learningPercent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accentBlue to-accentCyan transition-all duration-300"
                style={{ width: `${learningPercent}%` }}
              />
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {stats.completedTopics.length} of {TOTAL_THEORY_TOPICS} theory modules
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Neural Network Architectures
            </h2>
            <p className="text-xs text-slate-400">
              Choose an architecture to simulate mathematically or study its theory.
            </p>
          </div>
          <button
            onClick={() => navigate('/comparison')}
            className="text-xs font-medium text-accentCyan hover:underline inline-flex items-center gap-1"
          >
            <Scale size={14} />
            Compare Architectures
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ARCHITECTURES.map((arch, idx) => {
            const Icon = arch.icon
            return (
              <motion.div
                key={arch.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.05 }}
                className="bg-glass card-hover p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center ${arch.accent}`}
                      >
                        <Icon size={22} />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          {arch.name}
                        </h3>
                        <p className="text-xs text-slate-400">{arch.fullName}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {arch.description}
                  </p>

                  <ul className="space-y-1.5">
                    {arch.characteristics.map((c) => (
                      <li
                        key={c}
                        className="flex items-center gap-2 text-xs text-slate-400"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-accentCyan/80" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
                  <button
                    onClick={() => navigate(arch.simulatePath)}
                    className="neuro-btn-primary flex-1"
                  >
                    <Play size={15} />
                    Simulate
                  </button>
                  <button
                    onClick={() => navigate(`/theory?topic=${arch.learnTopic}`)}
                    className="neuro-btn-secondary flex-1"
                  >
                    <BookOpen size={15} />
                    Learn
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Recently Used & Quick Access */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Clock size={17} className="text-accentCyan" />
              Recently Used Simulations
            </h2>
          </div>

          {stats.recentSimulations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/10 p-6 text-center">
              <p className="text-sm text-slate-400">
                No simulations recorded yet. Run your first simulation in RNN, LSTM, GRU, or Seq2Seq to see it here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {stats.recentSimulations.map((sim) => (
                <div
                  key={sim.id}
                  onClick={() => navigate(`/${sim.arch}`)}
                  className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded bg-accentBlue/15 text-accentCyan border border-accentBlue/30">
                        {sim.arch}
                      </span>
                      <span className="text-sm font-medium text-slate-200">
                        {sim.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 font-mono">
                      {sim.summary}
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-500 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-glass p-6 space-y-3">
          <h2 className="text-base font-semibold text-white">Quick Access</h2>
          <div className="space-y-2">
            {[
              { label: 'RNN Step & Unrolled View', to: '/rnn' },
              { label: 'LSTM Gate Inspector', to: '/lstm' },
              { label: 'GRU Update/Reset Lab', to: '/gru' },
              { label: 'Seq2Seq Encoder-Decoder', to: '/seq2seq' },
              { label: 'Numerical Practice Lab', to: '/practice' },
              { label: 'Architecture Comparison', to: '/comparison' },
              { label: 'Theory & Interview Prep', to: '/theory' },
            ].map((q) => (
              <button
                key={q.to}
                onClick={() => navigate(q.to)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-xs font-medium text-slate-200 transition-colors"
              >
                <span>{q.label}</span>
                <ArrowRight size={14} className="text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
