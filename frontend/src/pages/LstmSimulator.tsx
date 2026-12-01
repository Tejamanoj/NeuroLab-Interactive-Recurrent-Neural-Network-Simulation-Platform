import { useEffect, useState } from 'react'
import { Play, Layers, RotateCcw, Shuffle } from 'lucide-react'
import { motion } from 'framer-motion'
import { getSettings, formatNum, loadPageState, recordSimulation, savePageState } from '../services/storage'
import { tokenizeAndEncode } from '../utils/textEncoding'

interface LstmResult {
  t: number
  x: number
  h_prev: number
  c_prev: number
  z_f: number
  f: number
  z_i: number
  i: number
  z_c: number
  c_tilde: number
  retained_c: number
  added_c: number
  c: number
  z_o: number
  o: number
  tanh_c: number
  h: number
}

interface PersistedLstmState {
  inputMode: 'numeric' | 'text'
  textInput: string
  textGranularity: 'word' | 'char'
  selectedTokenIdx: number
  x: number
  hPrev: number
  cPrev: number
  wfX: number
  wfH: number
  bf: number
  wiX: number
  wiH: number
  bi: number
  wcX: number
  wcH: number
  bc: number
  woX: number
  woH: number
  bo: number
  activeGate: 'all' | 'forget' | 'input' | 'candidate' | 'cell' | 'output'
  result: LstmResult | null
}

export default function LstmSimulator() {
  const [saved] = useState<Partial<PersistedLstmState>>(() => loadPageState<PersistedLstmState>('lstm'))
  const [inputMode, setInputMode] = useState<'numeric' | 'text'>(saved.inputMode ?? 'numeric')
  const [textInput, setTextInput] = useState(saved.textInput ?? 'memory')
  const [textGranularity, setTextGranularity] = useState<'word' | 'char'>(saved.textGranularity ?? 'word')
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(saved.selectedTokenIdx ?? 0)

  const [x, setX] = useState(saved.x ?? 0.5)
  const [hPrev, setHPrev] = useState(saved.hPrev ?? 0.2)
  const [cPrev, setCPrev] = useState(saved.cPrev ?? 0.4)

  const [wfX, setWfX] = useState(saved.wfX ?? 0.5)
  const [wfH, setWfH] = useState(saved.wfH ?? 0.5)
  const [bf, setBf] = useState(saved.bf ?? 0.2)

  const [wiX, setWiX] = useState(saved.wiX ?? 0.6)
  const [wiH, setWiH] = useState(saved.wiH ?? 0.4)
  const [bi, setBi] = useState(saved.bi ?? 0.0)

  const [wcX, setWcX] = useState(saved.wcX ?? 0.7)
  const [wcH, setWcH] = useState(saved.wcH ?? 0.3)
  const [bc, setBc] = useState(saved.bc ?? 0.0)

  const [woX, setWoX] = useState(saved.woX ?? 0.5)
  const [woH, setWoH] = useState(saved.woH ?? 0.5)
  const [bo, setBo] = useState(saved.bo ?? 0.1)

  const [activeGate, setActiveGate] = useState<'all' | 'forget' | 'input' | 'candidate' | 'cell' | 'output'>(
    saved.activeGate ?? 'all'
  )
  const [result, setResult] = useState<LstmResult | null>(saved.result ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    savePageState<PersistedLstmState>('lstm', {
      inputMode,
      textInput,
      textGranularity,
      selectedTokenIdx,
      x,
      hPrev,
      cPrev,
      wfX,
      wfH,
      bf,
      wiX,
      wiH,
      bi,
      wcX,
      wcH,
      bc,
      woX,
      woH,
      bo,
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
    cPrev,
    wfX,
    wfH,
    bf,
    wiX,
    wiH,
    bi,
    wcX,
    wcH,
    bc,
    woX,
    woH,
    bo,
    activeGate,
    result,
  ])

  const randVal = (min = -1, max = 1) =>
    Number((Math.random() * (max - min) + min).toFixed(2))

  const randomizeAll = () => {
    setX(randVal(-1, 1))
    setHPrev(randVal(-0.8, 0.8))
    setCPrev(randVal(-0.8, 0.8))
    setWfX(randVal(0.1, 1.0))
    setWfH(randVal(0.1, 1.0))
    setBf(randVal(-0.3, 0.3))
    setWiX(randVal(0.1, 1.0))
    setWiH(randVal(0.1, 1.0))
    setBi(randVal(-0.3, 0.3))
    setWcX(randVal(0.1, 1.0))
    setWcH(randVal(0.1, 1.0))
    setBc(randVal(-0.3, 0.3))
    setWoX(randVal(0.1, 1.0))
    setWoH(randVal(0.1, 1.0))
    setBo(randVal(-0.3, 0.3))
  }

  const runLstm = async (gate: typeof activeGate = 'all') => {
    setActiveGate(gate)
    setLoading(true)
    setError(null)
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/lstm/step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x,
          h_prev: hPrev,
          c_prev: cPrev,
          wf_x: wfX,
          wf_h: wfH,
          bf,
          wi_x: wiX,
          wi_h: wiH,
          bi,
          wc_x: wcX,
          wc_h: wcH,
          bc,
          wo_x: woX,
          wo_h: woH,
          bo,
        }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: LstmResult = await resp.json()
      setResult(data)
      if (gate === 'all') {
        recordSimulation(
          'lstm',
          'LSTM Cell Step',
          `C(t) = ${data.c.toFixed(4)}, h(t) = ${data.h.toFixed(4)}`
        )
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'LSTM calculation failed')
    } finally {
      setLoading(false)
    }
  }

  const retainedPct = result ? Math.round(result.f * 100) : 0
  const addedPct = result ? Math.round(result.i * 100) : 0

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Layers size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              LSTM Cell Simulator
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              C(t) = f(t)·C(t-1) + i(t)·C~(t) &nbsp;|&nbsp; h(t) = o(t)·tanh(C(t))
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={randomizeAll} className="neuro-btn-secondary">
            <Shuffle size={15} className="text-accentCyan" />
            Randomize
          </button>
          <button
            onClick={() => runLstm('all')}
            disabled={loading}
            className="neuro-btn-primary"
          >
            <Play size={16} />
            {loading ? 'Computing…' : 'Execute Full LSTM'}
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
        {/* Left: Inputs & Gate Weights */}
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

            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">x(t)</span>
                <input type="number" step="0.1" value={x} onChange={(e) => setX(Number(e.target.value))} className="neuro-input" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">h(t-1)</span>
                <input type="number" step="0.1" value={hPrev} onChange={(e) => setHPrev(Number(e.target.value))} className="neuro-input" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">C(t-1)</span>
                <input type="number" step="0.1" value={cPrev} onChange={(e) => setCPrev(Number(e.target.value))} className="neuro-input" />
              </label>
            </div>
          </div>

          {/* Gate Parameter Groups */}
          {[
            {
              title: 'Forget Gate f(t)',
              gate: 'forget' as const,
              color: 'text-rose-400',
              vals: [wfX, wfH, bf],
              setters: [setWfX, setWfH, setBf],
              labels: ['Wf_x', 'Wf_h', 'bf'],
            },
            {
              title: 'Input Gate i(t)',
              gate: 'input' as const,
              color: 'text-emerald-400',
              vals: [wiX, wiH, bi],
              setters: [setWiX, setWiH, setBi],
              labels: ['Wi_x', 'Wi_h', 'bi'],
            },
            {
              title: 'Candidate State C~(t)',
              gate: 'candidate' as const,
              color: 'text-amber-400',
              vals: [wcX, wcH, bc],
              setters: [setWcX, setWcH, setBc],
              labels: ['Wc_x', 'Wc_h', 'bc'],
            },
            {
              title: 'Output Gate o(t)',
              gate: 'output' as const,
              color: 'text-cyan-400',
              vals: [woX, woH, bo],
              setters: [setWoX, setWoH, setBo],
              labels: ['Wo_x', 'Wo_h', 'bo'],
            },
          ].map((g) => (
            <div key={g.title} className="pt-3 border-t border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${g.color}`}>{g.title}</span>
                <button
                  onClick={() => runLstm(g.gate)}
                  className="text-[11px] px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 transition-colors"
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

        {/* Right: LSTM Cell Diagram & Calculations */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-glass p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Interactive LSTM Cell Architecture
              </h2>
              {result && (
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-rose-300">Retained: {retainedPct}%</span>
                  <span className="text-emerald-300">New Input: {addedPct}%</span>
                </div>
              )}
            </div>

            {/* SVG LSTM Cell */}
            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 680 300" className="w-full min-w-[560px] h-auto select-none">
                {/* Cell State Highway C(t-1) -> C(t) */}
                <line x1="30" y1="55" x2="640" y2="55" stroke="#8b5cf6" strokeWidth="3" />
                <text x="35" y="42" className="fill-violet-300 text-[11px] font-mono">
                  C(t-1) = {formatNum(cPrev)}
                </text>
                <text x="560" y="42" className="fill-violet-300 text-[11px] font-mono font-bold">
                  C(t) = {result ? formatNum(result.c) : '—'}
                </text>

                {/* Forget Gate Multiply Node */}
                <circle cx="150" cy="55" r="16" fill="#0f172a" stroke="#f43f5e" strokeWidth="2" />
                <text x="150" y="59" textAnchor="middle" className="fill-rose-300 text-xs font-mono">×</text>
                <line x1="150" y1="155" x2="150" y2="71" stroke="#f43f5e" strokeWidth="2" />

                {/* Input + Candidate Add Node */}
                <circle cx="340" cy="55" r="16" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                <text x="340" y="59" textAnchor="middle" className="fill-emerald-300 text-xs font-mono">+</text>
                <circle cx="340" cy="115" r="14" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
                <text x="340" y="119" textAnchor="middle" className="fill-emerald-300 text-xs font-mono">×</text>
                <line x1="340" y1="99" x2="340" y2="71" stroke="#10b981" strokeWidth="2" />

                {/* Forget Gate Box */}
                <motion.rect
                  x="105"
                  y="155"
                  width="90"
                  height="54"
                  rx="10"
                  fill={activeGate === 'forget' || activeGate === 'all' ? '#2a121e' : '#0f172a'}
                  stroke="#f43f5e"
                  strokeWidth={activeGate === 'forget' ? 2.5 : 1.5}
                />
                <text x="150" y="177" textAnchor="middle" className="fill-rose-300 text-[11px] font-semibold">
                  Forget f(t)
                </text>
                <text x="150" y="196" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.f) : '—'}
                </text>

                {/* Input Gate Box */}
                <rect
                  x="230"
                  y="155"
                  width="90"
                  height="54"
                  rx="10"
                  fill={activeGate === 'input' || activeGate === 'all' ? '#0b2920' : '#0f172a'}
                  stroke="#10b981"
                  strokeWidth={activeGate === 'input' ? 2.5 : 1.5}
                />
                <text x="275" y="177" textAnchor="middle" className="fill-emerald-300 text-[11px] font-semibold">
                  Input i(t)
                </text>
                <text x="275" y="196" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.i) : '—'}
                </text>
                <path d="M 275 155 L 275 115 L 326 115" fill="none" stroke="#10b981" strokeWidth="1.5" />

                {/* Candidate Cell State Box */}
                <rect
                  x="355"
                  y="155"
                  width="96"
                  height="54"
                  rx="10"
                  fill={activeGate === 'candidate' || activeGate === 'all' ? '#2b200c' : '#0f172a'}
                  stroke="#f59e0b"
                  strokeWidth={activeGate === 'candidate' ? 2.5 : 1.5}
                />
                <text x="403" y="177" textAnchor="middle" className="fill-amber-300 text-[11px] font-semibold">
                  Cand C~(t)
                </text>
                <text x="403" y="196" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.c_tilde) : '—'}
                </text>
                <path d="M 403 155 L 403 115 L 354 115" fill="none" stroke="#f59e0b" strokeWidth="1.5" />

                {/* Output Gate Box */}
                <rect
                  x="485"
                  y="155"
                  width="90"
                  height="54"
                  rx="10"
                  fill={activeGate === 'output' || activeGate === 'all' ? '#0b2533' : '#0f172a'}
                  stroke="#06b6d4"
                  strokeWidth={activeGate === 'output' ? 2.5 : 1.5}
                />
                <text x="530" y="177" textAnchor="middle" className="fill-cyan-300 text-[11px] font-semibold">
                  Output o(t)
                </text>
                <text x="530" y="196" textAnchor="middle" className="fill-white text-xs font-mono">
                  {result ? formatNum(result.o) : '—'}
                </text>

                {/* Output Multiply & tanh(C(t)) */}
                <circle cx="595" cy="115" r="16" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />
                <text x="595" y="119" textAnchor="middle" className="fill-cyan-300 text-xs font-mono">×</text>
                <path d="M 595 55 L 595 99" fill="none" stroke="#8b5cf6" strokeWidth="2" />
                <path d="M 530 155 L 530 115 L 579 115" fill="none" stroke="#06b6d4" strokeWidth="1.5" />
                <line x1="611" y1="115" x2="660" y2="115" stroke="#06b6d4" strokeWidth="2.5" />
                <text x="635" y="102" textAnchor="middle" className="fill-cyan-300 text-[11px] font-mono font-bold">
                  h(t)={result ? formatNum(result.h) : '—'}
                </text>

                {/* Bottom Input Bus */}
                <line x1="30" y1="255" x2="530" y2="255" stroke="#475569" strokeWidth="2" />
                <line x1="150" y1="255" x2="150" y2="209" stroke="#475569" strokeWidth="1.5" />
                <line x1="275" y1="255" x2="275" y2="209" stroke="#475569" strokeWidth="1.5" />
                <line x1="403" y1="255" x2="403" y2="209" stroke="#475569" strokeWidth="1.5" />
                <line x1="530" y1="255" x2="530" y2="209" stroke="#475569" strokeWidth="1.5" />
                <text x="35" y="278" className="fill-slate-400 text-[11px] font-mono">
                  [h(t-1)={formatNum(hPrev)}, x(t)={formatNum(x)}]
                </text>
              </svg>
            </div>
          </div>

          {/* Intermediate Math Breakdown */}
          {result && (
            <div className="bg-glass p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                Intermediate Mathematical Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-rose-400 font-semibold mb-1">1. Forget Gate</div>
                  <div>z_f = {formatNum(result.z_f)}</div>
                  <div>f(t) = sigmoid(z_f) = {formatNum(result.f)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-emerald-400 font-semibold mb-1">2. Input Gate</div>
                  <div>z_i = {formatNum(result.z_i)}</div>
                  <div>i(t) = sigmoid(z_i) = {formatNum(result.i)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-amber-400 font-semibold mb-1">3. Candidate Cell State</div>
                  <div>z_c = {formatNum(result.z_c)}</div>
                  <div>C~(t) = tanh(z_c) = {formatNum(result.c_tilde)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-violet-400 font-semibold mb-1">4. Cell State Update</div>
                  <div>Retained: {formatNum(result.retained_c)} | Added: {formatNum(result.added_c)}</div>
                  <div className="font-bold text-white">C(t) = {formatNum(result.c)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-cyan-400 font-semibold mb-1">5. Output Gate</div>
                  <div>z_o = {formatNum(result.z_o)}</div>
                  <div>o(t) = sigmoid(z_o) = {formatNum(result.o)}</div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-blue-400 font-semibold mb-1">6. Final Hidden State</div>
                  <div>tanh(C(t)) = {formatNum(result.tanh_c)}</div>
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
