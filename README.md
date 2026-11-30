# NeuroLab – Interactive Recurrent Neural Network Simulation Platform

A full‑stack educational platform for exploring RNN, LSTM, GRU, and Seq2Seq architectures.

## New Feature: Text → Numerical Input

- Each simulator page (RNN, LSTM, GRU, Seq2Seq) now supports a **Text mode**.
- Users can paste raw text, choose **word** or **character** tokenisation, and see deterministic token‑to‑value badges.
- The generated numeric sequence is fed directly into the existing simulation logic, preserving all randomisation controls for numeric mode.

## Project Structure
```
NeuroLab/
├─ frontend/               # React + Vite UI
│   ├─ src/
│   │   ├─ components/     # Reusable UI components (Sidebar, Header, …)
│   │   ├─ pages/          # Dashboard and simulator pages (RnnSimulator, LstmSimulator, …)
│   │   └─ utils/          # `textEncoding.ts` – tokenisation & deterministic scalar encoding
│   └─ index.html
├─ backend/                # FastAPI server
│   ├─ app/
│   │   ├─ main.py
│   │   ├─ routers/        # API routes (rnn, lstm, …)
│   │   └─ schemas/        # Pydantic models
│   └─ requirements.txt
├─ vercel.json             # Vercel deployment configuration (static build + Python functions)
├─ docker-compose.yml      # Development containers
└─ .gitignore
```

## Local Development
```bash
# Install frontend deps
cd frontend && npm ci
# Build the UI (outputs to backend/static)
npm run build

# Install backend deps (if any additional packages are added)
cd ../backend && pip install -r requirements.txt

# Run the FastAPI server (serves static files from backend/static)
uvicorn app.main:app --reload
```

Visit `http://localhost:8000` to explore the simulators.

## Deployment to Vercel
1. Push the repository to GitHub (already done).
2. In the Vercel dashboard click **New Project → Import Git Repository** and select this repo.
3. Vercel detects the `vercel.json` file which:
   - Runs `npm ci && npm run build` in `frontend/` and publishes `backend/static` as the static site.
   - Deploys each Python file under `backend/app/` as a server‑less function; API routes are exposed under `/api/*`.
4. Click **Deploy**. The live URL (e.g., `https://my‑neurolab.vercel.app`) will serve the UI and the FastAPI backend.

## License
MIT © 2024‑2026 Tejamanoj
```


## Local Development
```bash
# Install frontend deps
cd frontend && npm ci
# Build the UI (outputs to backend/static)
npm run build

# Install backend deps (if any additional packages are added)
cd ../backend && pip install -r requirements.txt

# Run the FastAPI server (serves static files from backend/static)
uvicorn app.main:app --reload
```

Visit `http://localhost:8000` to explore the simulators.

## Deployment to Vercel
1. Push the repository to GitHub (already done).
2. In the Vercel dashboard click **New Project → Import Git Repository** and select this repo.
3. Vercel detects the `vercel.json` file which:
   - Runs `npm ci && npm run build` in `frontend/` and publishes `backend/static` as the static site.
   - Deploys each Python file under `backend/app/` as a server‑less function; API routes are exposed under `/api/*`.
4. Click **Deploy**. The live URL (e.g., `https://my‑neurolab.vercel.app`) will serve the UI and the FastAPI backend.

## License
MIT © 2024‑2026 Tejamanoj
```