import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BrainCircuit,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import { continueAsGuest, loginUser, registerUser } from '../services/storage'

export default function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('Please enter your email or username and password.')
        return
      }
    } else if (!username.trim() || !email.trim() || !password) {
      setError('Please enter username, email, and password.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'login') {
        await loginUser(identifier, password)
      } else {
        await registerUser(username, email, password, displayName)
      }
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed'
      if (msg.toLowerCase().includes('failed to fetch')) {
        setError(
          'Could not reach server. If it was asleep, wait ~30s for it to wake up and try again.'
        )
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGuest = () => {
    continueAsGuest()
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-accentBlue/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-accentViolet/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-glass p-6 sm:p-8 space-y-6 relative z-10">
        {/* Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accentBlue via-accentViolet to-accentCyan flex items-center justify-center shadow-lg shadow-accentBlue/25">
            <BrainCircuit size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">NeuroLab</h1>
          <p className="text-xs text-slate-400 max-w-xs">
            Sign in with your email or username to keep your solved problems, simulations, and progress saved.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError(null)
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'login'
                ? 'bg-gradient-to-r from-accentBlue/30 to-accentViolet/30 text-white border border-accentBlue/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError(null)
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'register'
                ? 'bg-gradient-to-r from-accentBlue/30 to-accentViolet/30 text-white border border-accentBlue/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'login' ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Email or Username</span>
              <input
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. name@gmail.com or tejamanoj"
                className="neuro-input !font-sans"
                required
              />
            </label>
          ) : (
            <>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. name@gmail.com"
                  className="neuro-input !font-sans"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Username</span>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. tejamanoj"
                  className="neuro-input !font-sans"
                  required
                />
                <span className="block text-[11px] text-slate-500">
                  3–32 characters: letters, numbers, _ or -
                </span>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Display Name <span className="text-slate-500">(optional)</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Teja Manoj"
                  className="neuro-input !font-sans"
                />
              </label>
            </>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 4 characters' : 'Enter password'}
                className="neuro-input !font-sans pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="neuro-btn-primary w-full py-2.5 justify-center"
          >
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {loading
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="pt-3 border-t border-white/[0.08] space-y-3">
          <button
            type="button"
            onClick={handleGuest}
            className="neuro-btn-secondary w-full py-2 text-xs justify-center"
          >
            Continue as Guest (this browser only)
            <ArrowRight size={14} />
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck size={13} className="text-emerald-400" />
            <span>Progress stays saved after refresh and future visits</span>
          </div>
        </div>
      </div>
    </div>
  )
}
