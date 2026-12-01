# NeuroLab — Interactive Recurrent Neural Network Simulation Platform

A full-stack interactive educational platform for exploring **Vanilla RNN**, **LSTM**, **GRU**, and **Seq2Seq (Encoder–Decoder + Attention)** architectures step-by-step with real mathematical computations, visualizations, and practice problems.

**Live App:** https://neuro-lab-interactive-recurrent-neu.vercel.app/

---

## Features

- **RNN Simulator (`/rnn`)**: Multi-step sequence unrolling, interactive SVG cell/unrolled diagram, hidden-state/output trajectory chart, numeric or **Text → Numerical** input (word & character tokenization), and randomization controls.
- **LSTM Simulator (`/lstm`)**: Step-by-step inspection of Forget $f(t)$, Input $i(t)$, Candidate $\tilde{C}(t)$, Cell State $C(t)$, and Output $o(t)$ gates with numeric/text inputs and parameter randomization.
- **GRU Simulator (`/gru`)**: Interactive breakdown of Update $z(t)$, Reset $r(t)$, Candidate $\tilde{h}(t)$, and interpolated hidden state $h(t)$ with numeric/text inputs and randomization.
- **Seq2Seq Simulator (`/seq2seq`)**: 4D PyTorch Encoder–Decoder forward simulation with optional **Dot-Product Attention** heatmap and **Teacher Forcing**.
- **Architecture Comparison (`/comparison`)**: Side-by-side comparison of RNN, LSTM, GRU, and Seq2Seq formulas, gate counts, and gradient behavior.
- **Numerical Practice Lab (`/practice`)**: Randomized scalar and multi-step problems across Beginner, Intermediate, Advanced, and Challenge modes with tolerance validation, hints, step-by-step solutions, and a live solved/attempted counter.
- **Theory & Learning Center (`/theory`)**: Structured learning modules with formulas, worked examples, interview Q&A, and completion tracking.
- **Refresh-Safe Progress Persistence**: All stats (`Simulations Run`, `Problems Solved / Attempted`, `Learning Progress`, `Recently Used Simulations`), active Practice Lab state, and simulator inputs/outputs stay saved in browser `localStorage` across refreshes.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Framer Motion, Lucide Icons |
| **Backend** | Python 3.12+, FastAPI, Uvicorn, Pydantic, SQLModel (SQLite), NumPy, PyTorch |

---

## Project Structure

```text
RNN/
├─ backend/
│  ├─ app/
│  │  ├─ routers/
│  │  │  ├─ rnn.py            # /api/v1/rnn/step, /api/v1/rnn/run
│  │  │  ├─ lstm.py           # /api/v1/lstm/step, /api/v1/lstm/run
│  │  │  ├─ gru.py            # /api/v1/gru/step, /api/v1/gru/run
│  │  │  ├─ seq2seq.py        # /api/v1/seq2seq/run
│  │  │  └─ practice.py       # /api/v1/practice/generate, /hint/{id}, /submit
│  │  ├─ services/
│  │  │  └─ practice.py       # Problem generator & tolerance evaluator
│  │  ├─ simulations/
│  │  │  ├─ rnn.py            # Scalar & sequence RNN math (NumPy)
│  │  │  ├─ lstm.py           # LSTM gate & cell-state math (NumPy)
│  │  │  ├─ gru.py            # GRU update/reset math (NumPy)
│  │  │  └─ seq2seq.py        # 4D Encoder–Decoder & Attention (PyTorch)
│  │  ├─ db.py                # SQLModel engine & PracticeProblem persistence
│  │  └─ main.py              # FastAPI app, CORS, and router registration
│  ├─ tests/
│  │  ├─ test_all_modules.py  # Unit tests for RNN, LSTM, GRU, Seq2Seq, Practice
│  │  └─ test_rnn.py          # Focused RNN step/sequence math tests
│  ├─ package.json
│  └─ requirements.txt
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  │  ├─ visualizations/
│  │  │  │  └─ RnnUnrolledDiagram.tsx
│  │  │  └─ Sidebar.tsx
│  │  ├─ hooks/
│  │  │  └─ useRnnSimulator.ts
│  │  ├─ pages/
│  │  │  ├─ Dashboard.tsx
│  │  │  ├─ RnnSimulator.tsx
│  │  │  ├─ LstmSimulator.tsx
│  │  │  ├─ GruSimulator.tsx
│  │  │  ├─ Seq2SeqSimulator.tsx
│  │  │  ├─ Comparison.tsx
│  │  │  ├─ PracticeLab.tsx
│  │  │  ├─ TheoryCenter.tsx
│  │  │  └─ Settings.tsx
│  │  ├─ services/
│  │  │  └─ storage.ts         # Settings, stats, and page state persistence
│  │  ├─ types/
│  │  │  └─ simulation.ts
│  │  ├─ utils/
│  │  │  └─ textEncoding.ts    # Deterministic text-to-scalar tokenization
│  │  ├─ App.tsx
│  │  ├─ main.tsx
│  │  └─ vite-env.d.ts
│  ├─ index.html
│  ├─ package.json
│  ├─ tailwind.config.ts
│  ├─ tsconfig.json
│  ├─ vercel.json               # SPA rewrite for client-side routes
│  └─ vite.config.ts
└─ README.md
```

---

## Local Development

Run the **backend** and **frontend** in two separate terminals from the repository root.

### 1. Start the Backend (FastAPI)

```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Backend URL: `http://127.0.0.1:8000`
- Interactive API Docs (Swagger): `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:3000`
- By default, the frontend connects to `http://127.0.0.1:8000` (configurable via `VITE_API_BASE_URL` or in **Settings**).

### 3. Build & Test Commands

```powershell
# Run backend unit tests (from repo root)
python backend/tests/test_all_modules.py -v
python backend/tests/test_rnn.py -v

# Type-check and build frontend for production
cd frontend
npx tsc --noEmit
npm run build
```

---

## Backend API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check (`{"message": "NeuroLab Backend is running"}`) |
| `POST` | `/api/v1/rnn/step` | Single RNN time-step calculation |
| `POST` | `/api/v1/rnn/run` | Multi-step RNN sequence forward pass |
| `POST` | `/api/v1/lstm/step` | Single LSTM time-step calculation |
| `POST` | `/api/v1/lstm/run` | Multi-step LSTM sequence forward pass |
| `POST` | `/api/v1/gru/step` | Single GRU time-step calculation |
| `POST` | `/api/v1/gru/run` | Multi-step GRU sequence forward pass |
| `POST` | `/api/v1/seq2seq/run` | Seq2Seq Encoder–Decoder + Attention simulation |
| `POST` | `/api/v1/practice/generate` | Generate a randomized numerical problem |
| `GET` | `/api/v1/practice/hint/{problem_id}` | Retrieve formula hint for a generated problem |
| `POST` | `/api/v1/practice/submit` | Validate user answer within tolerance & return steps |

---

## Deployment Architecture

The project is split across two cloud hosts:
- **Frontend (Live):** [https://neuro-lab-interactive-recurrent-neu.vercel.app/](https://neuro-lab-interactive-recurrent-neu.vercel.app/) (Vercel — Vite Static Site)
- **Backend:** Render (Python Web Service)

### Backend on Render

| Setting | Value |
|---------|-------|
| **Root Directory** | `backend` |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install torch --index-url https://download.pytorch.org/whl/cpu && pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

> **Note:** On Render’s Free Tier, the server spins down after ~15 minutes of inactivity and takes ~30–50 seconds to wake up on the first request.

### Frontend on Vercel

| Setting | Value |
|---------|-------|
| **Root Directory** | `frontend` |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Environment Variable** | `VITE_API_BASE_URL` = your live Render URL (e.g. `https://neurolab-backend.onrender.com`, no trailing `/`) |

- `frontend/vercel.json` includes a rewrite rule (`/(.*) -> /index.html`) so direct visits or refreshes on routes like `/rnn`, `/lstm`, or `/practice` work cleanly.
- After adding or updating `VITE_API_BASE_URL` in Vercel, trigger a **Redeploy** so Vite embeds the backend URL into the production bundle.

---

## Data Persistence

- **Browser `localStorage`**: Stores dashboard metrics (`simulationsRun`, `problemsSolved`, `problemsAttempted`, `completedTopics`, `recentSimulations`), active Practice Lab question/evaluation, simulator inputs & results, and app settings on the user's browser so nothing is lost on page refresh.
- **Backend SQLite (`data.db`)**: Persists active generated Practice Lab questions (`PracticeProblem` table in `backend/app/db.py`) for answer evaluation and hints.
