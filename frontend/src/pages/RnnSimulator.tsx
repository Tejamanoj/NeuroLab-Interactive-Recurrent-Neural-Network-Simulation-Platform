import { useEffect, useState } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Cpu,
  Plus,
  Trash2,
  Shuffle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useRnnSimulator } from '../hooks/useRnnSimulator'
import RnnUnrolledDiagram from '../components/visualizations/RnnUnrolledDiagram'
import { formatNum, loadPageState, savePageState } from '../services/storage'

interface PersistedRnnParams {
  inputMode: 'numeric' | 'text'
  textInput: string
  textGranularity: 'word' | 'char'
  tokenLabels: string[]
  inputs: number[]
  hInit: number
  Wxh: number
  Whh: number
  bh: number
  Why: number
  by: number
}

export default function RnnSimulator() {
  const {
    data,
    activeStep,
    setActiveStep,
    currentStepData,
    isPlaying,
    speedMs,
    setSpeedMs,
    loading,
    error,
    runSimulation,
    nextStep,
    prevStep,
    reset,
    togglePlay,
  } = useRnnSimulator()

  const [saved] = useState<Partial<PersistedRnnParams>>(() => loadPageState<PersistedRnnParams>('rnn_params'))
  const [inputMode, setInputMode] = useState<'numeric' | 'text'>(saved.inputMode ?? 'numeric')
  const [textInput, setTextInput] = useState<string>(saved.textInput ?? 'I love deep learning')
  const [textGranularity, setTextGranularity] = useState<'word' | 'char'>(saved.textGranularity ?? 'word')
  const [tokenLabels, setTokenLabels] = useState<string[]>(saved.tokenLabels ?? [])

  const [inputs, setInputs] = useState<number[]>(saved.inputs ?? [0.5, -0.4, 1.0, 0.2])
  const [hInit, setHInit] = useState<number>(saved.hInit ?? 0.0)
  const [Wxh, setWxh] = useState<number>(saved.Wxh ?? 0.8)
  const [Whh, setWhh] = useState<number>(saved.Whh ?? 0.5)
  const [bh, setBh] = useState<number>(saved.bh ?? 0.1)
  const [Why, setWhy] = useState<number>(saved.Why ?? 1.2)
  const [by, setBy] = useState<number>(saved.by ?? -0.1)

  useEffect(() => {
    savePageState<PersistedRnnParams>('rnn_params', {
      inputMode,
      textInput,
      textGranularity,
      tokenLabels,
      inputs,
      hInit,
      Wxh,
      Whh,
      bh,
      Why,
      by,
    })
  }, [inputMode, textInput, textGranularity, tokenLabels, inputs, hInit, Wxh, Whh, bh, Why, by])

  const randVal = (min = -1, max = 1) =>
    Number((Math.random() * (max - min) + min).toFixed(2))

  const randomizeAll = () => {
    const newInputs = inputs.map(() => randVal(-1, 1))
    const newHInit = randVal(-0.8, 0.8)
    const newWxh = randVal(-1.2, 1.2)
    const newWhh = randVal(-1.0, 1.0)
    const newBh = randVal(-0.5, 0.5)
    const newWhy = randVal(-1.5, 1.5)
    const newBy = randVal(-0.5, 0.5)

    setInputs(newInputs)
    setHInit(newHInit)
    setWxh(newWxh)
    setWhh(newWhh)
    setBh(newBh)
    setWhy(newWhy)
    setBy(newBy)
  }

  const randomizeInputs = () => {
    setInputs((prev) => prev.map(() => randVal(-1, 1)))
  }

  const encodeTokenToScalar = (token: string): number => {
    // Deterministic educational mapping of text token -> [-1.0, 1.0]
    let hash = 0
    for (let i = 0; i < token.length; i++) {
      hash = (hash * 31 + token.charCodeAt(i)) % 1000
    }
    return Number(((hash / 500) - 1).toFixed(2))
  }

  const applyTextEncoding = (raw: string, gran: 'word' | 'char') => {
    const tokens =
      gran === 'word'
        ? raw.trim().split(/\s+/).filter(Boolean).slice(0, 10)
        : raw.replace(/\s+/g, ' ').trim().split('').slice(0, 10)

    if (tokens.length === 0) {
      setTokenLabels([])
      setInputs([0])
      return
    }
    setTokenLabels(tokens)
    setInputs(tokens.map(encodeTokenToScalar))
  }

  const switchMode = (mode: 'numeric' | 'text') => {
    setInputMode(mode)
    if (mode === 'text') {
      applyTextEncoding(textInput, textGranularity)
    }
  }

  const handleRun = () => {
    runSimulation({ inputs, hInit, Wxh, Whh, bh, Why, by }, true)
  }

  const updateInputAt = (idx: number, val: string) => {
    const num = Number(val)
    setInputs((prev) => prev.map((v, i) => (i === idx ? (Number.isNaN(num) ? 0 : num) : v)))
  }

  const addTimeStep = () => {
    if (inputs.length < 10) setInputs((prev) => [...prev, 0.0])
  }

  const removeTimeStep = (idx: number) => {
    if (inputs.length > 1) setInputs((prev) => prev.filter((_, i) => i !== idx))
  }

  const chartData =
    data?.steps.map((s) => ({
      step: `t=${s.t}`,
      h: Number(s.h.toFixed(4)),
      y: Number(s.y.toFixed(4)),
    })) ?? []

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Cpu size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              RNN Mathematical Simulator
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              h(t) = tanh(Wxh·x(t) + Whh·h(t-1) + bh) &nbsp;|&nbsp; y(t) = Why·h(t) + by
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={randomizeAll}
            className="neuro-btn-secondary"
            title="Randomize all inputs, weights, and biases"
          >
            <Shuffle size={15} className="text-accentCyan" />
            Randomize All
          </button>
          <button
            onClick={handleRun}
            disabled={loading}
            className="neuro-btn-primary"
          >
            <Play size={16} />
            {loading ? 'Computing…' : 'Run Simulation'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Main Grid: Controls + Unrolled Diagram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Parameters */}
        <div className="xl:col-span-4 bg-glass p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">
              Sequence Inputs x(1)…x({inputs.length})
            </h2>
            <div className="flex items-center rounded-lg bg-[#070b16] border border-white/10 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => switchMode('numeric')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  inputMode === 'numeric'
                    ? 'bg-accentBlue text-white font-medium'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Numeric
              </button>
              <button
                type="button"
                onClick={() => switchMode('text')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  inputMode === 'text'
                    ? 'bg-accentViolet text-white font-medium'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Text → Num
              </button>
            </div>
          </div>

          {inputMode === 'text' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Tokenization</span>
                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setTextGranularity('word')
                      applyTextEncoding(textInput, 'word')
                    }}
                    className={`px-2 py-0.5 rounded border ${
                      textGranularity === 'word'
                        ? 'border-accentCyan text-accentCyan bg-accentCyan/10'
                        : 'border-white/10 text-slate-400'
                    }`}
                  >
                    Words
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTextGranularity('char')
                      applyTextEncoding(textInput, 'char')
                    }}
                    className={`px-2 py-0.5 rounded border ${
                      textGranularity === 'char'
                        ? 'border-accentCyan text-accentCyan bg-accentCyan/10'
                        : 'border-white/10 text-slate-400'
                    }`}
                  >
                    Characters
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value)
                  applyTextEncoding(e.target.value, textGranularity)
                }}
                placeholder="Enter text (e.g., I love deep learning)"
                className="neuro-input !font-sans"
              />

              <div className="flex flex-wrap gap-1.5">
                {tokenLabels.map((tok, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded bg-white/[0.04] border border-white/10 text-[11px] font-mono text-slate-200"
                  >
                    &quot;{tok}&quot; → <span className="text-accentCyan">{inputs[i]}</span>
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Up to 10 tokens are deterministically mapped to [-1, 1] scalar inputs for the RNN.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  onClick={randomizeInputs}
                  className="neuro-btn-secondary !px-2.5 !py-1 text-xs"
                  title="Randomize sequence values"
                >
                  <Shuffle size={13} /> Random
                </button>
                <button
                  onClick={addTimeStep}
                  disabled={inputs.length >= 10}
                  className="neuro-btn-secondary !px-2.5 !py-1 text-xs"
                >
                  <Plus size={14} /> Add Step
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {inputs.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-xs font-mono text-slate-400 w-8">
                      x({idx + 1})
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      value={val}
                      onChange={(e) => updateInputAt(idx, e.target.value)}
                      className="neuro-input !py-1.5"
                    />
                    {inputs.length > 1 && (
                      <button
                        onClick={() => removeTimeStep(idx)}
                        className="p-1.5 text-slate-500 hover:text-red-400"
                        aria-label="Remove step"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-white/[0.08] pt-4 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Weights, Biases &amp; Initial State
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">h(0) initial</span>
                <input
                  type="number"
                  step="0.1"
                  value={hInit}
                  onChange={(e) => setHInit(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">Wxh (input)</span>
                <input
                  type="number"
                  step="0.1"
                  value={Wxh}
                  onChange={(e) => setWxh(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">Whh (hidden)</span>
                <input
                  type="number"
                  step="0.1"
                  value={Whh}
                  onChange={(e) => setWhh(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">bh (hidden bias)</span>
                <input
                  type="number"
                  step="0.1"
                  value={bh}
                  onChange={(e) => setBh(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-mono text-slate-400">Why (output)</span>
                <input
                  type="number"
                  step="0.1"
                  value={Why}
                  onChange={(e) => setWhy(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">by (output bias)</span>
                  <button
                    type="button"
                    onClick={() => setBy(randVal(-0.5, 0.5))}
                    className="text-[11px] font-mono text-accentCyan hover:underline"
                  >
                    Random
                  </button>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={by}
                  onChange={(e) => setBy(Number(e.target.value))}
                  className="neuro-input"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right: Interactive Unrolled Visualization + Playback */}
        <div className="xl:col-span-8 space-y-6">
          <div className="bg-glass p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Unrolled RNN Computation Graph
                </h2>
                <p className="text-xs text-slate-400">
                  Click any time step node or use playback controls to inspect state transitions.
                </p>
              </div>

              {/* Playback Bar */}
              <div className="flex items-center gap-2">
                <button
                  onClick={prevStep}
                  disabled={!data || activeStep === 0}
                  className="neuro-btn-secondary !p-2"
                  title="Previous Step"
                >
                  <SkipBack size={15} />
                </button>
                <button
                  onClick={togglePlay}
                  disabled={!data}
                  className="neuro-btn-secondary !px-3 !py-2"
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                  <span className="text-xs">{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  onClick={nextStep}
                  disabled={!data || activeStep >= data.steps.length - 1}
                  className="neuro-btn-secondary !p-2"
                  title="Next Step"
                >
                  <SkipForward size={15} />
                </button>
                <button
                  onClick={reset}
                  disabled={!data}
                  className="neuro-btn-secondary !p-2"
                  title="Reset"
                >
                  <RotateCcw size={15} />
                </button>
                <div className="flex items-center gap-2 ml-2 text-xs text-slate-400">
                  <span>Speed</span>
                  <input
                    type="range"
                    min={250}
                    max={2000}
                    step={150}
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    className="w-20 accent-accentCyan"
                  />
                </div>
              </div>
            </div>

            <RnnUnrolledDiagram
              steps={data?.steps ?? []}
              activeStep={activeStep}
              onSelectStep={setActiveStep}
              hInit={hInit}
            />
          </div>

          {/* Step-by-step Mathematical Breakdown */}
          {currentStepData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-glass p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Step t = {currentStepData.t} Calculations
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-accentCyan/15 text-accentCyan text-xs font-mono">
                    Active
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                    <span className="text-slate-400">Wxh × x({currentStepData.t})</span>
                    <span className="text-slate-200">
                      {Wxh} × {currentStepData.x} = {formatNum(currentStepData.wxh_x)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                    <span className="text-slate-400">Whh × h({currentStepData.t - 1})</span>
                    <span className="text-slate-200">
                      {Whh} × {formatNum(currentStepData.h_prev)} ={' '}
                      {formatNum(currentStepData.whh_h)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                    <span className="text-slate-400">Pre-activation sum (z)</span>
                    <span className="text-blue-300 font-semibold">
                      {formatNum(currentStepData.sum_hidden)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                    <span className="text-slate-400">h({currentStepData.t}) = tanh(z)</span>
                    <span className="text-accentCyan font-semibold">
                      {formatNum(currentStepData.h)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                    <span className="text-slate-400">Why × h({currentStepData.t})</span>
                    <span className="text-slate-200">{formatNum(currentStepData.why_h)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5">
                    <span className="text-slate-300 font-semibold">
                      y({currentStepData.t}) = Why·h({currentStepData.t}) + by
                    </span>
                    <span className="text-violet-300 font-bold">
                      {formatNum(currentStepData.y)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-glass p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Hidden &amp; Output Trajectory
                </h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="step" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0c1222',
                          borderColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="h"
                        name="h(t)"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="y"
                        name="y(t)"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
