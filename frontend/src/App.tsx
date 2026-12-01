import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import RnnSimulator from './pages/RnnSimulator'
import LstmSimulator from './pages/LstmSimulator'
import GruSimulator from './pages/GruSimulator'
import Seq2SeqSimulator from './pages/Seq2SeqSimulator'
import Comparison from './pages/Comparison'
import PracticeLab from './pages/PracticeLab'
import TheoryCenter from './pages/TheoryCenter'
import Settings from './pages/Settings'
import Login from './pages/Login'
import {
  AUTH_UPDATED_EVENT,
  getAuthSession,
  isAuthenticatedOrGuest,
  syncProgressFromServer,
} from './services/storage'

function ProtectedShell() {
  return (
    <div className="flex min-h-screen bg-background text-slate-100">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/rnn" element={<RnnSimulator />} />
          <Route path="/lstm" element={<LstmSimulator />} />
          <Route path="/gru" element={<GruSimulator />} />
          <Route path="/seq2seq" element={<Seq2SeqSimulator />} />
          <Route path="/comparison" element={<Comparison />} />
          <Route path="/practice" element={<PracticeLab />} />
          <Route path="/theory" element={<TheoryCenter />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  const [canAccess, setCanAccess] = useState<boolean>(() => isAuthenticatedOrGuest())
  const [hasAccount, setHasAccount] = useState<boolean>(() => Boolean(getAuthSession()))

  useEffect(() => {
    const onAuthChange = () => {
      setCanAccess(isAuthenticatedOrGuest())
      setHasAccount(Boolean(getAuthSession()))
    }
    window.addEventListener(AUTH_UPDATED_EVENT, onAuthChange)
    if (getAuthSession()) {
      void syncProgressFromServer()
    }
    return () => window.removeEventListener(AUTH_UPDATED_EVENT, onAuthChange)
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={hasAccount ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/"
          element={<Navigate to={canAccess ? '/dashboard' : '/login'} replace />}
        />
        <Route
          path="/*"
          element={canAccess ? <ProtectedShell /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
