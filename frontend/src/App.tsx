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

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-background text-slate-100">
        <Sidebar />
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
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
    </BrowserRouter>
  )
}

export default App
