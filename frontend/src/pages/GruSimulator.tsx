import { useEffect, useState } from 'react'
import { Play, Zap, RotateCcw, Shuffle } from 'lucide-react'
import { getSettings, formatNum, loadPageState, recordSimulation, savePageState } from '../services/storage'
import { tokenizeAndEncode } from '../utils/textEncoding'

interface GruResult {
  t: number
  x: number
  h_prev: number
  z_update_sum: number
  z: number
  z_reset_sum: number
  r: number
  reset_applied: number
  z_cand_sum: number
  h_tilde: number
  prev_contrib: number
  cand_contrib: number
  h: number
}

interface PersistedGruState {
  inputMode: 'numeric' | 'text'
  textInput: string
  textGranularity: 'word' | 'char'
  selectedTokenIdx: number
  x: number
  hPrev: number
  wzX: number
  wzH: number
  bz: number
  wrX: number
  wrH: number
  br: number
  whX: number
  whH: number
  bh: number
  activeGate: 'all' | 'update' | 'reset' | 'candidate'
  result: GruResult | null
}

export default function GruSimulator() {
  const [saved] = useState<Partial<PersistedGruState>>(() => loadPageState<PersistedGruState>('gru'))
  const [inputMode, setInputMode] = useState<'numeric' | 'text'>(saved.inputMode ?? 'numeric')
  const [textInput, setTextInput] = useState(saved.textInput ?? 'sequence')
  const [textGranularity, setTextGranularity] = useState<'word' | 'char'>(saved.textGranularity ?? 'word')
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(saved.selectedTokenIdx ?? 0)

  const [x, setX] = useState(saved.x ?? 0.5)
  const [hPrev, setHPrev] = useState(saved.hPrev ?? 0.3)

  const [wzX, setWzX] = useState(saved.wzX ?? 0.6)
  const [wzH, setWzH] = useState(saved.wzH ?? 0.4)
  const [bz, setBz] = useState(saved.bz ?? 0.0)

  const [wrX, setWrX] = useState(saved.wrX ?? 0.5)
  const [wrH, setWrH] = useState(saved.wrH ?? 0.5)
  const [br, setBr] = useState(saved.br ?? 0.0)

  const [whX, setWhX] = useState(saved.whX ?? 0.7)
  const [whH, setWhH] = useState(saved.whH ?? 0.3)
  const [bh, setBh] = useState(saved.bh ?? 0.1)

  const [activeGate, setActiveGate] = useState<'all' | 'update' | 'reset' | 'candidate'>(
    saved.activeGate ?? 'all'
  )
  const [result, setResult] = useState<GruResult | null>(saved.result ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    savePageState<PersistedGruState>('gru', {
      inputMode,
      textInput,
      textGranularity,
      selectedTokenIdx,
      x,
      hPrev,
      wzX,
      wzH,
      bz,
      wrX,
      wrH,
      br,
      whX,
      whH,
      bh,
      activeGate,
      result,
    })
  }, [
    inputMode,
    textInput,
    textGranularity,
    selectedTokenIdx,
    x,
    hPrev,
    wzX,
    wzH,
    bz,
    wrX,
    wrH,
    br,
    whX,
    whH,
    bh,
    activeGate,
    result,
  ])

  const randVal = (min = -1, max = 1) =>
    Number((Math.random() * (max - min) + min).toFixed(2))

  const randomizeAll = () => {
    setX(randVal(-1, 1))
    setHPrev(randVal(-0.8, 0.8))
    setWzX(randVal(0.1, 1.0))
    setWzH(randVal(0.1, 1.0))
    setBz(randVal(-0.3, 0.3))
    setWrX(randVal(0.1, 1.0))
    setWrH(randVal(0.1, 1.0))
    setBr(randVal(-0.3, 0.3))
    setWhX(randVal(0.1, 1.0))
    setWhH(randVal(0.1, 1.0))
    setBh(randVal(-0.3, 0.3))
  }

  const runGru = async (gate: typeof activeGate = 'all') => {
    setActiveGate(gate)
    setLoading(true)
    setError(null)
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/gru/step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x,
          h_prev: hPrev,
          wz_x: wzX,
          wz_h: wzH,
          bz,
          wr_x: wrX,
          wr_h: wrH,
          br,
          wh_x: whX,
          wh_h: whH,
          bh,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: GruResult = await resp.json()
      setResult(data)
      if (gate === 'all') {
        recordSimulation(
          'gru',
          'GRU Cell Step',
          `z(t) = ${data.z.toFixed(4)}, r(t) = ${data.r.toFixed(4)}, h(t) = ${data.h.toFixed(4)}`
        )
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'GRU calculation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Zap size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              GRU Mathematical Simulator
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              h(t) = (1 - z(t))·h(t-1) + z(t)·h~(t)
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={randomizeAll} className="neuro-btn-secondary">
            <Shuffle size={15} className="text-accentCyan" />
            Randomize
          </button>
          <button onClick={() => runGru('all')} disabled={loading} className="neuro-btn-primary">
            <Play size={16} />
            {loading ? 'Computing…' : 'Execute Full GRU'}
          </button>
          <button
            onClick={() => {
              setResult(null)
              setActiveGate('all')
            }}
            className="neuro-btn-secondary"
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-glass p-5 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">State &amp; Input</h2>
              <div className="flex items-center rounded-lg bg-[#070b16] border border-white/10 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setInputMode('numeric')}
                  className={`px-2 py-0.5 rounded-md ${
                    inputMode === 'numeric' ? 'bg-accentBlue text-white' : 'text-slate-400'
                  }`}
                >
                  Numeric
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('text')
                    const encoded = tokenizeAndEncode(textInput, textGranularity)
                    if (encoded.length > 0) {
                      setSelectedTokenIdx(0)
                      setX(encoded[0].value)
                    }
                  }}
                  className={`px-2 py-0.5 rounded-md ${
                    inputMode === 'text' ? 'bg-accentViolet text-white' : 'text-slate-400'
                  }`}
                >
                  Text → Num
                </button>
              </div>
            </div>

            {inputMode === 'text' && (
              <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Text to x(t)</span>
                  <div className="flex gap-1">
                    {(['word', 'char'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setTextGranularity(g)
                          const encoded = tokenizeAndEncode(textInput, g)
                          if (encoded.length > 0) {
                            setSelectedTokenIdx(0)
                            setX(encoded[0].value)
                          }
                        }}
                        className={`px-2 py-0.5 rounded border ${
                          textGranularity === g
                            ? 'border-accentCyan text-accentCyan bg-accentCyan/10'
                            : 'border-white/10 text-slate-400'
                        }`}
                      >
                        {g === 'word' ? 'Words' : 'Chars'}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => {
                    const val = e.target.value
                    setTextInput(val)
                    const encoded = tokenizeAndEncode(val, textGranularity)
                    if (encoded.length > 0) {
                      setSelectedTokenIdx(0)
                      setX(encoded[0].value)
                    }
                  }}
                  placeholder="Type a word or sentence..."
                  className="neuro-input !font-sans !py-1.5"
                />
                <div className="flex flex-wrap gap-1.5">
                  {tokenizeAndEncode(textInput, textGranularity).map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedTokenIdx(idx)
                        setX(item.value)
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                        selectedTokenIdx === idx
                          ? 'border-accentCyan bg-accentCyan/15 text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-300'
                      }`}
                    >
                      &quot;{item.token}&quot; → {item.value}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">x(t)</span>
                <input type="number" step="0.1" value={x} onChange={(e) => setX(Number(e.target.value))} className="neuro-input" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">h(t-1)</span>
                <input type="number" step="0.1" value={hPrev} onChange={(e) => setHPrev(Number(e.target.value))} className="neuro-input" />
              </label>
            </div>
          </div>

          {[
            {
              title: 'Update Gate z(t)',
              gate: 'update' as const,
              color: 'text-cyan-400',
              vals: [wzX, wzH, bz],
              setters: [setWzX, setWzH, setBz],
              labels: ['Wz_x', 'Wz_h', 'bz'],
            },
            {
              title: 'Reset Gate r(t)',
              gate: 'reset' as const,
              color: 'text-violet-400',
              vals: [wrX, wrH, br],
              setters: [setWrX, setWrH, setBr],
              labels: ['Wr_x', 'Wr_h', 'br'],
            },
            {
              title: 'Candidate State h~(t)',
              gate: 'candidate' as const,
              color: 'text-amber-400',
              vals: [whX, whH, bh],
              setters: [setWhX, setWhH, setBh],
              labels: ['Wh_x', 'Wh_h', 'bh'],
            },
          ].map((g) => (
            <div key={g.title} className="pt-3 border-t border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${g.color}`}>{g.title}</span>
                <button
                  onClick={() => runGru(g.gate)}
                  className="text-[11px] px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-slate-200"
                >
                  Run Gate
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {g.labels.map((lbl, idx) => (
                  <label key={lbl} className="space-y-1">
                    <span className="text-[11px] font-mono text-slate-400">{lbl}</span>
                    <input
                      type="number"
                      step="0.1"
                      value={g.vals[idx]}
                      onChange={(e) => g.setters[idx](Number(e.target.value))}
                      className="neuro-input !py-1.5"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="xl:col-span-7 space-y-6">
          <div className="bg-glass p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Interactive GRU Architecture Diagram
              </h2>
              {result && (
                <div className="text-xs font-mono text-slate-300">
                  Prev weight: <span className="text-violet-300">{Math.round((1 - result.z) * 100)}%</span> | New weight:{' '}
                  <span className="text-cyan-300">{Math.round(result.z * 100)}%</span>
                </div>
              )}
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 640 270" className="w-full min-w-[520px] h-auto select-none">
                {/* Top hidden state line h(t-1) -> h(t) */}
                <line x1="30" y1="55" x2="600" y2="55" stroke="#8b5cf6" strokeWidth="2.5" />
                <text x="35" y="42" className="fill-violet-300 text-[11px] font-mono">
                  h(t-1)={formatNum(hPrev)}
                </text>
                <text x="530" y="42" className="fill-cyan-300 text-[11px] font-mono font-bold">
                  h(t)={result ? formatNum(result.h) : '—'}
                </text>

                {/* (1 - z) multiply & + add */}
                <circle cx="430" cy="55" r="15" fill="#0f172a" stroke="#8b5cf6" strokeWidth="2" />
                <text x="430" y="59" textAnchor="middle" className="fill-violet-300 text-xs font-mono">×</text>
                <circle cx="500" cy="55" r="15" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />
                <text x="500" y="59" textAnchor="middle" className="fill-cyan-300 text-xs font-mono">+</text>

                {/* Reset Gate r(t) */}
                <rect
                  x="110"
                  y="135"
                  width="100"
                  height="54"
                  rx="10"
                  fill={activeGate === 'reset' || activeGate === 'all' ? '#1c1230' : '#0f172a'}
                  stroke="#8b5cf6"
                  strokeWidth={activeGate === 'reset' ? 2.5 : 1.5}
                />
                <text x="160" y="157" textAnchor="middle" className="fill-violet-300 text-[11px] font-semibold">
                  Reset r(t)
                </text>
                <text x="160" y="176" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.r) : '—'}
                </text>

                {/* Update Gate z(t) */}
                <rect
                  x="250"
                  y="135"
                  width="100"
                  height="54"
                  rx="10"
                  fill={activeGate === 'update' || activeGate === 'all' ? '#0b2533' : '#0f172a'}
                  stroke="#06b6d4"
                  strokeWidth={activeGate === 'update' ? 2.5 : 1.5}
                />
                <text x="300" y="157" textAnchor="middle" className="fill-cyan-300 text-[11px] font-semibold">
                  Update z(t)
                </text>
                <text x="300" y="176" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.z) : '—'}
                </text>
                <path d="M 300 135 L 300 95 L 430 95 L 430 70" fill="none" stroke="#06b6d4" strokeWidth="1.5" />

                {/* Candidate h~(t) */}
                <rect
                  x="395"
                  y="135"
                  width="110"
                  height="54"
                  rx="10"
                  fill={activeGate === 'candidate' || activeGate === 'all' ? '#2b200c' : '#0f172a'}
                  stroke="#f59e0b"
                  strokeWidth={activeGate === 'candidate' ? 2.5 : 1.5}
                />
                <text x="450" y="157" textAnchor="middle" className="fill-amber-300 text-[11px] font-semibold">
                  Cand h~(t)
                </text>
                <text x="450" y="176" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.h_tilde) : '—'}
                </text>
                <path d="M 500 135 L 500 70" fill="none" stroke="#f59e0b" strokeWidth="1.5" />

                {/* Bottom Input Bus */}
                <line x1="30" y1="225" x2="450" y2="225" stroke="#475569" strokeWidth="2" />
                <line x1="160" y1="225" x2="160" y2="189" stroke="#475569" strokeWidth="1.5" />
                <line x1="300" y1="225" x2="300" y2="189" stroke="#475569" strokeWidth="1.5" />
                <line x1="450" y1="225" x2="450" y2="189" stroke="#475569" strokeWidth="1.5" />
                <text x="35" y="248" className="fill-slate-400 text-[11px] font-mono">
                  x(t) = {formatNum(x)}
                </text>
              </svg>
            </div>
          </div>

          {result && (
            <div className="bg-glass p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Step Calculations</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-cyan-400 font-semibold mb-1">1. Update Gate z(t)</div>
                  <div>sum = {formatNum(result.z_update_sum)}</div>
                  <div>z(t) = sigmoid(sum) = {formatNum(result.z)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-violet-400 font-semibold mb-1">2. Reset Gate r(t)</div>
                  <div>sum = {formatNum(result.z_reset_sum)}</div>
                  <div>r(t) = sigmoid(sum) = {formatNum(result.r)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-amber-400 font-semibold mb-1">3. Candidate h~(t)</div>
                  <div>r(t)·h(t-1) = {formatNum(result.reset_applied)}</div>
                  <div>h~(t) = tanh({formatNum(result.z_cand_sum)}) = {formatNum(result.h_tilde)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-emerald-400 font-semibold mb-1">4. Final State h(t)</div>
                  <div>(1-z)·h_prev = {formatNum(result.prev_contrib)} | z·h~ = {formatNum(result.cand_contrib)}</div>
                  <div className="font-bold text-accentCyan">h(t) = {formatNum(result.h)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
