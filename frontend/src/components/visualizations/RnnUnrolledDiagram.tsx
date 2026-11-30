import { motion } from 'framer-motion'
import { RnnStepOutput } from '../../types/simulation'
import { formatNum } from '../../services/storage'

interface Props {
  steps: RnnStepOutput[]
  activeStep: number
  onSelectStep: (idx: number) => void
  hInit: number
}

export default function RnnUnrolledDiagram({
  steps,
  activeStep,
  onSelectStep,
  hInit,
}: Props) {
  if (steps.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-slate-400">
        Run the simulation to visualize the unrolled RNN computation graph.
      </div>
    )
  }

  const stepWidth = 175
  const leftPad = 110
  const svgWidth = Math.max(620, leftPad + steps.length * stepWidth + 50)
  const svgHeight = 290
  const yOut = 52
  const yHidden = 150
  const yIn = 248

  return (
    <div className="w-full overflow-x-auto pb-2">
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="mx-auto select-none"
      >
        <defs>
          <marker
            id="arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
          </marker>
        </defs>

        {/* Initial hidden state h(0) */}
        <g>
          <rect
            x={16}
            y={yHidden - 20}
            width={62}
            height={40}
            rx={10}
            fill="#0f172a"
            stroke="#475569"
            strokeWidth={1.5}
          />
          <text
            x={47}
            y={yHidden - 3}
            textAnchor="middle"
            className="fill-slate-300 text-[11px] font-mono"
          >
            h(0)
          </text>
          <text
            x={47}
            y={yHidden + 12}
            textAnchor="middle"
            className="fill-accentCyan text-[11px] font-mono"
          >
            {formatNum(hInit)}
          </text>
        </g>

        {steps.map((s, idx) => {
          const cx = leftPad + idx * stepWidth + 60
          const prevX = idx === 0 ? 78 : leftPad + (idx - 1) * stepWidth + 92
          const isActive = idx === activeStep
          const isPast = idx < activeStep

          const strokeColor = isActive
            ? '#06b6d4'
            : isPast
            ? '#3b82f6'
            : '#334155'

          return (
            <g
              key={s.t}
              onClick={() => onSelectStep(idx)}
              className="cursor-pointer"
            >
              {/* Horizontal arrow h(t-1) -> h(t) */}
              <motion.line
                x1={prevX}
                y1={yHidden}
                x2={cx - 34}
                y2={yHidden}
                stroke={strokeColor}
                strokeWidth={isActive ? 2.5 : 1.5}
                markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: isActive || isPast ? 1 : 0.6 }}
                transition={{ duration: 0.3 }}
              />

              {/* Input -> Hidden arrow */}
              <motion.line
                x1={cx}
                y1={yIn - 22}
                x2={cx}
                y2={yHidden + 34}
                stroke={strokeColor}
                strokeWidth={isActive ? 2.5 : 1.5}
                markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: isActive || isPast ? 1 : 0.6 }}
                transition={{ duration: 0.3 }}
              />

              {/* Hidden -> Output arrow */}
              <motion.line
                x1={cx}
                y1={yHidden - 34}
                x2={cx}
                y2={yOut + 24}
                stroke={strokeColor}
                strokeWidth={isActive ? 2.5 : 1.5}
                markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: isActive || isPast ? 1 : 0.6 }}
                transition={{ duration: 0.3 }}
              />

              {/* Output Node y(t) */}
              <rect
                x={cx - 38}
                y={yOut - 20}
                width={76}
                height={40}
                rx={10}
                fill={isActive ? '#172554' : '#0f172a'}
                stroke={isActive ? '#8b5cf6' : '#334155'}
                strokeWidth={isActive ? 2 : 1.2}
              />
              <text
                x={cx}
                y={yOut - 3}
                textAnchor="middle"
                className="fill-slate-300 text-[11px] font-mono"
              >
                y({s.t})
              </text>
              <text
                x={cx}
                y={yOut + 12}
                textAnchor="middle"
                className="fill-violet-300 text-[11px] font-mono font-semibold"
              >
                {formatNum(s.y)}
              </text>

              {/* Hidden Cell h(t) */}
              <motion.rect
                x={cx - 32}
                y={yHidden - 30}
                width={64}
                height={60}
                rx={14}
                fill={isActive ? '#0c2340' : '#0f172a'}
                stroke={isActive ? '#06b6d4' : isPast ? '#3b82f6' : '#334155'}
                strokeWidth={isActive ? 2.5 : 1.5}
                animate={{ scale: isActive ? 1.05 : 1 }}
                transition={{ duration: 0.2 }}
              />
              <text
                x={cx}
                y={yHidden - 10}
                textAnchor="middle"
                className="fill-slate-200 text-[11px] font-mono font-semibold"
              >
                h({s.t})
              </text>
              <text
                x={cx}
                y={yHidden + 5}
                textAnchor="middle"
                className="fill-slate-400 text-[9px] font-mono"
              >
                tanh
              </text>
              <text
                x={cx}
                y={yHidden + 20}
                textAnchor="middle"
                className="fill-accentCyan text-[11px] font-mono font-semibold"
              >
                {formatNum(s.h)}
              </text>

              {/* Input Node x(t) */}
              <rect
                x={cx - 34}
                y={yIn - 18}
                width={68}
                height={36}
                rx={9}
                fill={isActive ? '#13203d' : '#0f172a'}
                stroke={isActive ? '#3b82f6' : '#334155'}
                strokeWidth={isActive ? 2 : 1.2}
              />
              <text
                x={cx}
                y={yIn - 2}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono"
              >
                x({s.t})
              </text>
              <text
                x={cx}
                y={yIn + 12}
                textAnchor="middle"
                className="fill-blue-300 text-[11px] font-mono font-semibold"
              >
                {formatNum(s.x)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
