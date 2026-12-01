import { useEffect, useState } from 'react'
import { RnnRunParams, RnnRunResponse, RnnStepOutput } from '../types/simulation'
import { getSettings, loadPageState, recordSimulation, savePageState } from '../services/storage'

interface PersistedRnnRun {
  data: RnnRunResponse | null
  activeStep: number
}

export function useRnnSimulator() {
  const [savedRun] = useState<Partial<PersistedRnnRun>>(() => loadPageState<PersistedRnnRun>('rnn_run'))
  const [data, setData] = useState<RnnRunResponse | null>(savedRun.data ?? null)
  const [activeStep, setActiveStep] = useState<number>(savedRun.activeStep ?? 0) // 0-indexed into steps
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [speedMs, setSpeedMs] = useState<number>(() => getSettings().defaultSpeedMs)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    savePageState<PersistedRnnRun>('rnn_run', { data, activeStep })
  }, [data, activeStep])

  async function runSimulation(params: RnnRunParams, autoPlay = true) {
    setLoading(true)
    setError(null)
    setIsPlaying(false)
    try {
      const { apiBaseUrl } = getSettings()
      const resp = await fetch(`${apiBaseUrl}/api/v1/rnn/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputs: params.inputs,
          h_init: params.hInit,
          Wxh: params.Wxh,
          Whh: params.Whh,
          bh: params.bh,
          Why: params.Why,
          by: params.by,
        }),
      })
      if (!resp.ok) {
        const text = await resp.text()
        throw new Error(`HTTP ${resp.status}: ${text}`)
      }
      const json: RnnRunResponse = await resp.json()
      setData(json)
      setActiveStep(0)
      if (autoPlay && json.steps.length > 1) {
        setIsPlaying(true)
      }
      recordSimulation(
        'rnn',
        `RNN Sequence (${json.steps.length} steps)`,
        `final h(${json.steps.length}) = ${json.final_h.toFixed(4)}, y = ${json.final_y.toFixed(4)}`
      )
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to run RNN simulation')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isPlaying || !data) return
    if (activeStep >= data.steps.length - 1) {
      setIsPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setActiveStep((prev) => Math.min(prev + 1, data.steps.length - 1))
    }, speedMs)
    return () => window.clearTimeout(timer)
  }, [isPlaying, activeStep, data, speedMs])

  const nextStep = () => {
    if (!data) return
    setIsPlaying(false)
    setActiveStep((prev) => Math.min(prev + 1, data.steps.length - 1))
  }

  const prevStep = () => {
    if (!data) return
    setIsPlaying(false)
    setActiveStep((prev) => Math.max(prev - 1, 0))
  }

  const reset = () => {
    setIsPlaying(false)
    setActiveStep(0)
  }

  const togglePlay = () => {
    if (!data) return
    if (activeStep >= data.steps.length - 1) {
      setActiveStep(0)
      setIsPlaying(true)
    } else {
      setIsPlaying((p) => !p)
    }
  }

  const currentStepData: RnnStepOutput | null =
    data && data.steps[activeStep] ? data.steps[activeStep] : null

  return {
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
  }
}
