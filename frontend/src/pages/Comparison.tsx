import { useState } from 'react'
import { Scale } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'

type ArchKey = 'rnn' | 'lstm' | 'gru' | 'seq2seq'

interface ArchSpec {
  id: ArchKey
  name: string
  gates: string
  memoryMechanism: string
  hiddenStates: string
  longTerm: string
  complexity: string
  advantages: string
  limitations: string
  applications: string
  gateCount: number
  relativeParams: number
}

const ARCH_SPECS: Record<ArchKey, ArchSpec> = {
  rnn: {
    id: 'rnn',
    name: 'Vanilla RNN',
    gates: '0 gates',
    memoryMechanism: 'Single recurrent hidden vector overwritten each step',
    hiddenStates: 'h(t) only',
    longTerm: 'Weak (vanishing/exploding gradients over >10 steps)',
    complexity: 'Low — O(H² + H·D) per step (1 matrix pair)',
    advantages: 'Simple, minimal parameters, fast per step',
    limitations: 'Struggles with long-range dependencies',
    applications: 'Short sequence classification, simple time-series',
    gateCount: 0,
    relativeParams: 1,
  },
  lstm: {
    id: 'lstm',
    name: 'LSTM',
    gates: '3 gates (Forget, Input, Output) + Candidate',
    memoryMechanism: 'Additive Cell State highway C(t) + gated updates',
    hiddenStates: 'h(t) and C(t)',
    longTerm: 'Strong (constant error carousel through C(t))',
    complexity: 'High — 4× parameters of vanilla RNN',
    advantages: 'Preserves long-term context reliably',
    limitations: 'Higher memory & compute cost, slower training',
    applications: 'Speech recognition, financial forecasting, long text',
    gateCount: 3,
    relativeParams: 4,
  },
  gru: {
    id: 'gru',
    name: 'GRU',
    gates: '2 gates (Update z(t), Reset r(t))',
    memoryMechanism: 'Linear interpolation (1-z)·h(t-1) + z·h~(t)',
    hiddenStates: 'h(t) only (merged cell & hidden state)',
    longTerm: 'Strong (comparable to LSTM on most tasks)',
    complexity: 'Medium-High — 3× parameters of vanilla RNN',
    advantages: 'Fewer parameters than LSTM, faster convergence',
    limitations: 'Slightly less expressive on very long memory tasks',
    applications: 'Real-time sequence modeling, edge NLP, audio',
    gateCount: 2,
    relativeParams: 3,
  },
  seq2seq: {
    id: 'seq2seq',
    name: 'Seq2Seq (Encoder–Decoder)',
    gates: 'Depends on backbone (RNN/LSTM/GRU) + optional Attention',
    memoryMechanism: 'Fixed context vector c or dynamic Attention weights',
    hiddenStates: 'Encoder h_enc(1..S) + Decoder s(1..T)',
    longTerm: 'Strong with Attention; bottlenecked without Attention',
    complexity: 'Highest — Dual recurrent stacks + O(S·T) attention',
    advantages: 'Maps variable-length input to variable-length output',
    limitations: 'Sequential bottleneck without attention/parallelism',
    applications: 'Machine translation, summarization, chatbots',
    gateCount: 3,
    relativeParams: 6,
  },
}

const CHART_DATA = Object.values(ARCH_SPECS).map((a) => ({
  name: a.name,
  gates: a.gateCount,
  relativeParams: a.relativeParams,
}))

export default function Comparison() {
  const [leftArch, setLeftArch] = useState<ArchKey>('lstm')
  const [rightArch, setRightArch] = useState<ArchKey>('gru')

  const left = ARCH_SPECS[leftArch]
  const right = ARCH_SPECS[rightArch]

  const rows: Array<{ label: string; key: keyof ArchSpec }> = [
    { label: 'Number of Gates', key: 'gates' },
    { label: 'Memory Mechanism', key: 'memoryMechanism' },
    { label: 'Hidden States', key: 'hiddenStates' },
    { label: 'Long-Term Dependency Handling', key: 'longTerm' },
    { label: 'Computational Complexity', key: 'complexity' },
    { label: 'Advantages', key: 'advantages' },
    { label: 'Limitations', key: 'limitations' },
    { label: 'Primary Applications', key: 'applications' },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accentBlue/15 border border-accentBlue/30 flex items-center justify-center text-accentBlue">
          <Scale size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Architecture Comparison
          </h1>
          <p className="text-xs text-slate-400">
            Side-by-side analysis of RNN, LSTM, GRU, and Seq2Seq architectures
          </p>
        </div>
      </div>

      {/* Side-by-side Selector */}
      <div className="bg-glass p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-accentCyan">Architecture A</span>
            <select
              value={leftArch}
              onChange={(e) => setLeftArch(e.target.value as ArchKey)}
              className="neuro-input !font-sans"
            >
              <option value="rnn">Vanilla RNN</option>
              <option value="lstm">LSTM</option>
              <option value="gru">GRU</option>
              <option value="seq2seq">Seq2Seq</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-accentViolet">Architecture B</span>
            <select
              value={rightArch}
              onChange={(e) => setRightArch(e.target.value as ArchKey)}
              className="neuro-input !font-sans"
            >
              <option value="rnn">Vanilla RNN</option>
              <option value="lstm">LSTM</option>
              <option value="gru">GRU</option>
              <option value="seq2seq">Seq2Seq</option>
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-left">
                <th className="py-3 px-4 text-xs uppercase tracking-wider text-slate-400 w-1/4">
                  Dimension
                </th>
                <th className="py-3 px-4 text-accentCyan font-semibold w-[37.5%]">
                  {left.name}
                </th>
                <th className="py-3 px-4 text-accentViolet font-semibold w-[37.5%]">
                  {right.name}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((r) => (
                <tr key={r.key} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 text-xs font-medium text-slate-300">
                    {r.label}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-200 leading-relaxed">
                    {String(left[r.key])}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-200 leading-relaxed">
                    {String(right[r.key])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Complexity Chart */}
      <div className="bg-glass p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Gate Count &amp; Relative Parameter Footprint
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CHART_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1222',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="gates" name="Gates" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="relativeParams"
                name="Relative Parameters (×RNN)"
                fill="#8b5cf6"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
