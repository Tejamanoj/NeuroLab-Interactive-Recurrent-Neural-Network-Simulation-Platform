import { useEffect, useState } from 'react'
import { Play, GitBranch, Info, ArrowRight } from 'lucide-react'
import { getSettings, formatNum, loadPageState, recordSimulation, savePageState } from '../services/storage'

interface EncoderStep {
  t: number
  token: string
  embedding: number[]
  h_prev: number[]
  h_curr: number[]
}

interface DecoderStep {
  t: number
  input_token: string
  predicted_token: string
  confidence: number
  s_prev: number[]
  s_curr: number[]
  context_used: number[]
  attention_weights: number[]
}

interface Seq2SeqResponse {
  mode: string
  tokens: string[]
  encoder_steps: EncoderStep[]
  context_vector: number[]
  decoder_steps: DecoderStep[]
  attention_matrix: number[][]
  output_sequence: string[]
  use_attention: boolean
  teacher_forcing: boolean
}

interface PersistedSeq2SeqState {
  text: string
  targetText: string
  useAttention: boolean
  teacherForcing: boolean
  result: Seq2SeqResponse | null
}

export default function Seq2SeqSimulator() {
  const [saved] = useState<Partial<PersistedSeq2SeqState>>(() =>
    loadPageState<PersistedSeq2SeqState>('seq2seq')
  )
  const [text, setText] = useState(saved.text ?? 'I love artificial intelligence')
  const [targetText, setTargetText] = useState(saved.targetText ?? 'I love artificial intelligence')
  const [useAttention, setUseAttention] = useState(saved.useAttention ?? true)
  const [teacherForcing, setTeacherForcing] = useState(saved.teacherForcing ?? false)
  const [result, setResult] = useState<Seq2SeqResponse | null>(saved.result ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    savePageState<PersistedSeq2SeqState>('seq2seq', {
      text,
      targetText,
      useAttention,
      teacherForcing,
      result,
    })
  }, [text, targetText, useAttention, teacherForcing, result])

  const runSeq2Seq = async () => {
    setLoading(true)
    setError(null)
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/seq2seq/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          target_text: teacherForcing ? targetText : null,
          use_attention: useAttention,
          teacher_forcing: teacherForcing,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: Seq2SeqResponse = await resp.json()
      setResult(data)
      recordSimulation(
        'seq2seq',
        `Seq2Seq (${data.tokens.length} tokens)`,
        `Attention: ${data.use_attention ? 'ON' : 'OFF'} | ${data.teacher_forcing ? 'Teacher Forcing' : 'Greedy'}`
      )
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Seq2Seq simulation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <GitBranch size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              Seq2Seq Encoder–Decoder Simulator
            </h1>
            <p className="text-xs text-slate-400">
              Tokenization, 4D PyTorch Encoder States, Context Vector, Attention &amp; Decoding
            </p>
          </div>
        </div>

        <button onClick={runSeq2Seq} disabled={loading} className="neuro-btn-primary">
          <Play size={16} />
          {loading ? 'Running…' : 'Run Encoder–Decoder'}
        </button>
      </div>

      {/* Educational Simulation Notice */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
        <Info size={16} className="shrink-0 mt-0.5 text-amber-400" />
        <div>
          <span className="font-semibold">Educational Mathematical Simulation:</span>{' '}
          Computations use real PyTorch tensor operations (4D hidden states, tanh recurrence, and Softmax dot-product attention) with deterministic untrained weights to illustrate exact Encoder–Decoder mechanics.
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Configuration Panel */}
      <div className="bg-glass p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Input Sequence</span>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="I love artificial intelligence"
              className="neuro-input !font-sans"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">
              Target Reference (used when Teacher Forcing is ON)
            </span>
            <input
              type="text"
              value={targetText}
              onChange={(e) => setTargetText(e.target.value)}
              disabled={!teacherForcing}
              className="neuro-input !font-sans disabled:opacity-40"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={useAttention}
              onChange={(e) => setUseAttention(e.target.checked)}
              className="accent-accentCyan w-4 h-4"
            />
            Enable Attention Mechanism (Dynamic Context)
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={teacherForcing}
              onChange={(e) => setTeacherForcing(e.target.checked)}
              className="accent-accentViolet w-4 h-4"
            />
            Teacher Forcing (vs Greedy Decoding)
          </label>
        </div>
      </div>

      {result && (
        <div className="space-y-6">
          {/* Pipeline Overview: Tokens -> Context -> Output */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-glass p-5 space-y-2">
              <div className="text-xs uppercase tracking-wider text-blue-400 font-semibold">
                1. Tokenization
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {result.tokens.map((tok, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-md bg-blue-500/15 border border-blue-500/30 text-xs font-mono text-blue-200"
                  >
                    {tok}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-glass p-5 space-y-2">
              <div className="text-xs uppercase tracking-wider text-violet-400 font-semibold">
                2. Encoder Final Context Vector c
              </div>
              <div className="font-mono text-xs text-violet-200 bg-white/[0.04] p-2.5 rounded-lg">
                [{result.context_vector.map((v) => formatNum(v)).join(', ')}]
              </div>
            </div>

            <div className="bg-glass p-5 space-y-2">
              <div className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
                3. Decoded Sequence ({result.teacher_forcing ? 'Teacher Forcing' : 'Greedy'})
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {result.output_sequence.map((tok, i) => (
                  <span key={i} className="inline-flex items-center gap-1">
                    <span className="px-2.5 py-1 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-xs font-mono text-cyan-200">
                      {tok}
                    </span>
                    {i < result.output_sequence.length - 1 && (
                      <ArrowRight size={12} className="text-slate-500" />
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Encoder & Decoder Step Tables */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-glass p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Encoder Hidden-State Transitions
              </h2>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {result.encoder_steps.map((step) => (
                  <div
                    key={step.t}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-mono space-y-1"
                  >
                    <div className="flex justify-between">
                      <span className="text-blue-300 font-semibold">
                        t={step.t}: &quot;{step.token}&quot;
                      </span>
                      <span className="text-slate-400">
                        emb: [{step.embedding.map((v) => v.toFixed(2)).join(', ')}]
                      </span>
                    </div>
                    <div className="text-slate-300">
                      h_enc({step.t}) = [{step.h_curr.map((v) => formatNum(v)).join(', ')}]
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-glass p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Decoder Processing Steps
              </h2>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {result.decoder_steps.map((step) => (
                  <div
                    key={step.t}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-mono space-y-1"
                  >
                    <div className="flex justify-between">
                      <span className="text-cyan-300 font-semibold">
                        step {step.t}: in=&quot;{step.input_token}&quot; → out=&quot;{step.predicted_token}&quot;
                      </span>
                      <span className="text-emerald-400">
                        conf: {(step.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-slate-300">
                      s({step.t}) = [{step.s_curr.map((v) => formatNum(v)).join(', ')}]
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Attention Heatmap */}
          {result.use_attention && result.attention_matrix.length > 0 && (
            <div className="bg-glass p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Attention Alignment Weights α(t, s)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-slate-400">Decoder \ Encoder</th>
                      {result.tokens.map((tok, i) => (
                        <th key={i} className="p-2 text-center text-blue-300">
                          {tok}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.decoder_steps.map((dec, rIdx) => (
                      <tr key={dec.t} className="border-t border-white/[0.06]">
                        <td className="p-2 text-cyan-300 font-semibold">
                          t={dec.t} ({dec.predicted_token})
                        </td>
                        {result.attention_matrix[rIdx].map((w, cIdx) => (
                          <td key={cIdx} className="p-1.5 text-center">
                            <div
                              className="rounded py-1.5 px-2 text-white"
                              style={{
                                backgroundColor: `rgba(6, 182, 212, ${Math.max(0.08, w)})`,
                              }}
                            >
                              {w.toFixed(3)}
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
