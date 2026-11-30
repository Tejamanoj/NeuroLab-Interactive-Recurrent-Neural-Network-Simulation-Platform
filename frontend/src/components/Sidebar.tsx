import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Cpu,
  Layers,
  Zap,
  GitBranch,
  Scale,
  Calculator,
  BookOpen,
  Settings,
  Menu,
  X,
  BrainCircuit,
} from 'lucide-react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/rnn', label: 'RNN Simulator', icon: Cpu },
  { to: '/lstm', label: 'LSTM Simulator', icon: Layers },
  { to: '/gru', label: 'GRU Simulator', icon: Zap },
  { to: '/seq2seq', label: 'Seq2Seq Simulator', icon: GitBranch },
  { to: '/comparison', label: 'Architecture Comparison', icon: Scale },
  { to: '/practice', label: 'Numerical Practice Lab', icon: Calculator },
  { to: '/theory', label: 'Theory & Learning Center', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navContent = (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="flex items-center justify-between px-3 py-4 mb-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accentBlue via-accentViolet to-accentCyan flex items-center justify-center shadow-lg shadow-accentBlue/20">
            <BrainCircuit size={20} className="text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm tracking-tight text-white">NeuroLab</div>
            <div className="text-[11px] text-slate-400">Recurrent Lab v1.0</div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-accentBlue/20 to-accentViolet/15 text-white border border-accentBlue/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    className={isActive ? 'text-accentCyan' : 'text-slate-400'}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>

      {/* Footer badge */}
      <div className="p-3 mt-auto border-t border-white/[0.08]">
        <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            NumPy + PyTorch Engine
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Exact scalar &amp; sequence forward pass
          </p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-[#080d1a]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accentBlue to-accentViolet flex items-center justify-center">
            <BrainCircuit size={18} className="text-white" />
          </div>
          <span className="font-semibold text-sm text-white">NeuroLab</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#090e1c] border-r border-white/[0.08] h-full z-50">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#090e1c]/95 border-r border-white/[0.08] h-screen sticky top-0">
        {navContent}
      </aside>
    </>
  )
}
