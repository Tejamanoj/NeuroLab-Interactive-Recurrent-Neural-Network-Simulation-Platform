import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, CheckCircle2, Circle, HelpCircle } from 'lucide-react'
import {
  STATS_UPDATED_EVENT,
  getStats,
  loadPageState,
  savePageState,
  toggleTopicCompleted,
} from '../services/storage'

interface Topic {
  id: string
  title: string
  category: string
  simple: string
  technical: string
  formulas: string[]
  workedExample: string
  interviewQuestion: string
  interviewAnswer: string
}

const TOPICS: Topic[] = [
  {
    id: 'intro-rnn',
    title: 'Introduction to RNN',
    category: 'Foundations',
    simple: 'An RNN is a neural network with a loop that remembers what it saw in earlier steps.',
    technical: 'Recurrent Neural Networks share parameters across time steps, maintaining a hidden state vector h(t) that summarizes sequence history.',
    formulas: ['h(t) = f(Wxh·x(t) + Whh·h(t-1) + bh)'],
    workedExample: 'With x=0.5, h(0)=0, Wxh=0.8, bh=0.1: h(1) = tanh(0.8×0.5 + 0.1) = tanh(0.5) = 0.4621.',
    interviewQuestion: 'Why use an RNN instead of a standard MLP for sequences?',
    interviewAnswer: 'MLPs require fixed-size inputs and do not share weights across time positions, whereas RNNs handle variable-length sequences with parameter sharing.',
  },
  {
    id: 'rnn-arch',
    title: 'RNN Architecture',
    category: 'Foundations',
    simple: 'Inputs enter at each step, combine with previous memory, and produce an updated state and output.',
    technical: 'Unrolling an RNN across T time steps yields a deep computational graph of depth T with tied weights Wxh, Whh, Why.',
    formulas: ['y(t) = Why·h(t) + by'],
    workedExample: 'If h(1)=0.4621, Why=1.2, by=-0.1, then y(1) = 1.2×0.4621 - 0.1 = 0.4545.',
    interviewQuestion: 'What does weight sharing mean in an unrolled RNN?',
    interviewAnswer: 'The exact same Wxh, Whh, and Why matrices are applied at every time step t=1..T, reducing parameter count.',
  },
  {
    id: 'forward-prop',
    title: 'Forward Propagation',
    category: 'Foundations',
    simple: 'Information flows step-by-step from t=1 to t=T, updating memory at each step.',
    technical: 'Forward pass computes pre-activations z(t), applies tanh nonlinearity to obtain h(t), and projects to y(t).',
    formulas: ['z(t) = Wxh·x(t) + Whh·h(t-1) + bh', 'h(t) = tanh(z(t))'],
    workedExample: 'Carry h(1) directly into step t=2 as h(t-1) without intermediate rounding.',
    interviewQuestion: 'Why is tanh preferred over sigmoid in vanilla RNN hidden states?',
    interviewAnswer: 'tanh is zero-centered (-1 to +1), which helps keep gradients balanced compared to sigmoid (0 to 1).',
  },
  {
    id: 'bptt',
    title: 'Backpropagation Through Time (BPTT)',
    category: 'Training & Gradients',
    simple: 'Errors at the end of a sequence travel backward through every time step to update shared weights.',
    technical: 'BPTT applies the chain rule across the unrolled graph, summing gradient contributions ∂L/∂W across all time steps t.',
    formulas: ['∂L/∂Whh = Σ_t (∂L/∂h(t)) · (∂h(t)/∂Whh)'],
    workedExample: 'A loss at t=4 depends on h(4), which depends on h(3), h(2), and h(1) via repeated multiplication by Whh^T.',
    interviewQuestion: 'What is Truncated BPTT?',
    interviewAnswer: 'Stopping gradient flow after k steps to bound memory and computation on very long sequences.',
  },
  {
    id: 'vanishing-grad',
    title: 'Vanishing Gradient Problem',
    category: 'Training & Gradients',
    simple: 'When multiplying small numbers repeatedly backward in time, the learning signal shrinks to zero.',
    technical: 'Because |tanh\'(z)| ≤ 1 and if spectral radius of Whh < 1, products of Jacobians decay exponentially with sequence length.',
    formulas: ['||∂h(T)/∂h(1)|| ≤ (λ_max(Whh))^T'],
    workedExample: '0.5^20 ≈ 9.5×10^-7: early tokens receive virtually zero gradient update.',
    interviewQuestion: 'How do LSTMs and GRUs solve vanishing gradients?',
    interviewAnswer: 'Through additive state highways (C(t) = f·C(t-1) + i·C~) where gradients can flow unimpeded when forget gate f ≈ 1.',
  },
  {
    id: 'exploding-grad',
    title: 'Exploding Gradient Problem',
    category: 'Training & Gradients',
    simple: 'When multiplying numbers > 1 repeatedly backward, gradients blow up to NaN.',
    technical: 'If the largest singular value of Whh exceeds 1, repeated Jacobian multiplication grows exponentially.',
    formulas: ['g ← g · (threshold / ||g||)  if ||g|| > threshold'],
    workedExample: 'Gradient clipping rescales the gradient vector norm to a max threshold (e.g., 1.0 or 5.0).',
    interviewQuestion: 'How do we prevent exploding gradients in practice?',
    interviewAnswer: 'Gradient norm clipping, orthogonal weight initialization, and proper learning rate scheduling.',
  },
  {
    id: 'lstm-arch',
    title: 'LSTM Architecture',
    category: 'Gated Architectures',
    simple: 'LSTM adds a long-term conveyor belt (Cell State) protected by smart gates.',
    technical: 'Separates long-term memory C(t) from short-term working state h(t), enabling selective retention and writing.',
    formulas: ['C(t) = f(t)·C(t-1) + i(t)·C~(t)', 'h(t) = o(t)·tanh(C(t))'],
    workedExample: 'If f(t)=0.9, C(t-1)=1.0, i(t)=0.2, C~(t)=0.5 → C(t) = 0.9 + 0.1 = 1.0.',
    interviewQuestion: 'Why does LSTM have both C(t) and h(t)?',
    interviewAnswer: 'C(t) acts as an additive long-term memory highway while h(t) is the filtered output exposed to the next layer/step.',
  },
  {
    id: 'lstm-gates',
    title: 'LSTM Gates',
    category: 'Gated Architectures',
    simple: 'Forget gate erases old info, Input gate writes new info, Output gate decides what to expose.',
    technical: 'Each gate uses a sigmoid activation (0 to 1) acting as a differentiable soft switch over element-wise products.',
    formulas: ['f(t) = σ(Wf·[h(t-1),x(t)] + bf)', 'i(t) = σ(Wi·[h(t-1),x(t)] + bi)', 'o(t) = σ(Wo·[h(t-1),x(t)] + bo)'],
    workedExample: 'When f(t) → 1 and i(t) → 0, C(t) ≈ C(t-1), preserving memory indefinitely.',
    interviewQuestion: 'Why initialize forget gate bias bf to +1.0?',
    interviewAnswer: 'So the network starts by remembering most information early in training rather than forgetting everything.',
  },
  {
    id: 'gru-arch',
    title: 'GRU Architecture',
    category: 'Gated Architectures',
    simple: 'GRU simplifies LSTM by merging cell and hidden state into one vector with only 2 gates.',
    technical: 'Uses Update gate z(t) to interpolate between previous state and candidate state, and Reset gate r(t) to gate history.',
    formulas: ['h(t) = (1 - z(t))·h(t-1) + z(t)·h~(t)'],
    workedExample: 'If z(t)=0.6, h(t-1)=0.3, h~(t)=0.5 → h(t) = 0.4×0.3 + 0.6×0.5 = 0.42.',
    interviewQuestion: 'How does GRU achieve similar performance to LSTM with fewer parameters?',
    interviewAnswer: 'By coupling the forget and write operations into a single update gate (1-z) and z, eliminating the separate cell state and output gate.',
  },
  {
    id: 'gru-gates',
    title: 'GRU Gates',
    category: 'Gated Architectures',
    simple: 'Reset gate decides how much past to ignore when forming a new candidate; Update gate blends old and new.',
    technical: 'r(t) modulates h(t-1) inside the candidate tanh, while z(t) controls the convex combination for h(t).',
    formulas: ['z(t) = σ(Wz·[h(t-1),x(t)] + bz)', 'r(t) = σ(Wr·[h(t-1),x(t)] + br)', 'h~(t) = tanh(Wh·[r(t)·h(t-1),x(t)] + bh)'],
    workedExample: 'When r(t)=0, the candidate h~(t) depends purely on the current input x(t), effectively resetting history.',
    interviewQuestion: 'What happens in a GRU if z(t) = 0?',
    interviewAnswer: 'h(t) = h(t-1): the hidden state is copied unchanged from the previous step.',
  },
  {
    id: 'seq2seq-arch',
    title: 'Seq2Seq Architecture',
    category: 'Sequence-to-Sequence',
    simple: 'One network reads the whole input sentence, and a second network writes the output sentence.',
    technical: 'Consists of an Encoder RNN/LSTM that compresses input tokens into a context representation, and a Decoder that generates target tokens autoregressively.',
    formulas: ['c = h_enc(S)', 's(t) = Decoder(s(t-1), y(t-1), c)'],
    workedExample: 'Input "I love AI <EOS>" → Encoder produces 4D context vector → Decoder generates tokens until <EOS>.',
    interviewQuestion: 'What is the main bottleneck of basic Seq2Seq without attention?',
    interviewAnswer: 'Compressing an arbitrarily long input sequence into a single fixed-size vector causes information loss.',
  },
  {
    id: 'encoder-decoder',
    title: 'Encoder–Decoder Mechanism',
    category: 'Sequence-to-Sequence',
    simple: 'Training uses ground-truth previous words (Teacher Forcing); inference uses the model’s own predictions (Greedy/Beam).',
    technical: 'Teacher forcing stabilizes training by feeding target y*(t-1) instead of predicted ŷ(t-1), while greedy decoding picks argmax at each step.',
    formulas: ['ŷ(t) = argmax softmax(W_vocab · s(t))'],
    workedExample: 'In Greedy mode, if step 1 predicts "I", step 2 receives "I" as its input token.',
    interviewQuestion: 'What is exposure bias in Seq2Seq?',
    interviewAnswer: 'The mismatch between training (teacher forcing with ground truth) and inference (autoregressive conditioning on own possibly wrong predictions).',
  },
  {
    id: 'attention',
    title: 'Attention Mechanism',
    category: 'Sequence-to-Sequence',
    simple: 'Instead of relying on one summary vector, the decoder looks back at all encoder words and focuses on relevant ones.',
    technical: 'Computes alignment scores between decoder state s(t) and each encoder state h_enc(i), normalizes via Softmax, and forms a dynamic context c(t).',
    formulas: ['α(t,i) = softmax(score(s(t), h_enc(i)))', 'c(t) = Σ_i α(t,i)·h_enc(i)'],
    workedExample: 'With scores [1.0, 0.0], α = [0.731, 0.269], weighting encoder state 1 at 73.1%.',
    interviewQuestion: 'How did Attention pave the way for Transformers?',
    interviewAnswer: 'It showed that direct content-based weighted lookup across all positions removes the sequential bottleneck.',
  },
  {
    id: 'differences',
    title: 'RNN vs LSTM vs GRU vs Seq2Seq',
    category: 'Synthesis',
    simple: 'RNN is basic recurrence; LSTM/GRU add memory gates; Seq2Seq pairs two networks for sequence mapping.',
    technical: 'RNN has 0 gates, GRU has 2 gates, LSTM has 3 gates + cell state, and Seq2Seq is a macro-architecture composed of recurrent cells.',
    formulas: ['Params: RNN (1×) < GRU (3×) < LSTM (4×)'],
    workedExample: 'Use GRU for fast prototyping, LSTM for long noisy sequences, and Seq2Seq+Attention for translation.',
    interviewQuestion: 'Can Seq2Seq use LSTM or GRU cells inside it?',
    interviewAnswer: 'Yes — Seq2Seq is an encoder-decoder framework whose encoder and decoder are typically multi-layer LSTMs or GRUs.',
  },
  {
    id: 'applications',
    title: 'Real-World Applications',
    category: 'Synthesis',
    simple: 'Recurrent models power time-series forecasting, speech-to-text, anomaly detection, and edge NLP.',
    technical: 'Where streaming step-by-step O(1) memory inference is needed (e.g., audio/sensor streams), RNN/GRU/LSTM remain highly effective.',
    formulas: ['Streaming inference cost: O(1) state per step'],
    workedExample: 'ECG heartbeat classification, IoT predictive maintenance, and real-time speech wake-word detection.',
    interviewQuestion: 'When are LSTMs/GRUs still chosen over Transformers?',
    interviewAnswer: 'On resource-constrained edge devices, streaming time-series with low latency, and small-data tabular sequences.',
  },
]

export default function TheoryCenter() {
  const [searchParams] = useSearchParams()
  const savedTopic = loadPageState<{ selectedId: string }>('theory').selectedId
  const initialTopic = searchParams.get('topic') || savedTopic || TOPICS[0].id
  const [selectedId, setSelectedId] = useState<string>(
    TOPICS.some((t) => t.id === initialTopic) ? initialTopic : TOPICS[0].id
  )
  const [completed, setCompleted] = useState<string[]>(() => getStats().completedTopics)
  const [showAnswer, setShowAnswer] = useState(false)

  useEffect(() => {
    savePageState('theory', { selectedId })
  }, [selectedId])

  useEffect(() => {
    const syncCompleted = () => setCompleted(getStats().completedTopics)
    window.addEventListener(STATS_UPDATED_EVENT, syncCompleted)
    return () => window.removeEventListener(STATS_UPDATED_EVENT, syncCompleted)
  }, [])

  useEffect(() => {
    const paramTopic = searchParams.get('topic')
    if (paramTopic && TOPICS.some((t) => t.id === paramTopic)) {
      setSelectedId(paramTopic)
      setShowAnswer(false)
    }
  }, [searchParams])

  const active = TOPICS.find((t) => t.id === selectedId) || TOPICS[0]
  const isDone = completed.includes(active.id)

  const handleToggleDone = () => {
    const updated = toggleTopicCompleted(active.id)
    setCompleted(updated.completedTopics)
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accentViolet/15 border border-accentViolet/30 flex items-center justify-center text-accentViolet">
          <BookOpen size={20} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Theory &amp; Learning Center
          </h1>
          <p className="text-xs text-slate-400">
            {completed.length} of {TOPICS.length} topics completed
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topic List */}
        <div className="lg:col-span-4 bg-glass p-3 space-y-1 max-h-[75vh] overflow-y-auto">
          {TOPICS.map((t) => {
            const done = completed.includes(t.id)
            const isSelected = t.id === active.id
            return (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedId(t.id)
                  setShowAnswer(false)
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-xs transition-colors ${
                  isSelected
                    ? 'bg-accentBlue/20 text-white border border-accentBlue/30'
                    : 'text-slate-300 hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <span className="truncate font-medium">{t.title}</span>
                {done ? (
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                ) : (
                  <Circle size={15} className="text-slate-600 shrink-0" />
                )}
              </button>
            )
          })}
        </div>

        {/* Topic Content */}
        <div className="lg:col-span-8 bg-glass p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-accentCyan">
                {active.category}
              </span>
              <h2 className="text-xl font-bold text-white mt-0.5">{active.title}</h2>
            </div>

            <button
              onClick={handleToggleDone}
              className={isDone ? 'neuro-btn-secondary !border-emerald-500/40 !text-emerald-300' : 'neuro-btn-primary'}
            >
              <CheckCircle2 size={15} />
              {isDone ? 'Completed' : 'Mark as Learned'}
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Simple Intuition
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">{active.simple}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Technical Explanation
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{active.technical}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Mathematical Formulas
            </h3>
            <div className="space-y-1.5">
              {active.formulas.map((f, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-[#070b16] border border-white/10 font-mono text-xs text-accentCyan"
                >
                  {f}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Worked Example
            </h3>
            <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-mono text-slate-200 leading-relaxed">
              {active.workedExample}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <HelpCircle size={14} /> Interview Question
              </h3>
              <button
                onClick={() => setShowAnswer((s) => !s)}
                className="text-xs text-accentCyan hover:underline"
              >
                {showAnswer ? 'Hide Answer' : 'Reveal Answer'}
              </button>
            </div>
            <p className="text-sm font-medium text-white">{active.interviewQuestion}</p>
            {showAnswer && (
              <p className="text-xs text-slate-300 bg-violet-500/10 border border-violet-500/25 p-3 rounded-lg leading-relaxed">
                {active.interviewAnswer}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
