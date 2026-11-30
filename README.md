# NeuroLab – Interactive Recurrent Neural Network Simulation Platform

A full‑stack educational platform for exploring RNN, LSTM, GRU, and Seq2Seq architectures.

## Project Structure
```
NeuroLab/
├─ frontend/               # React + Vite UI
│   ├─ src/
│   │   ├─ components/     # Reusable UI components (Sidebar, Header, …)
│   │   ├─ pages/          # Dashboard and simulator pages
│   │   └─ App.tsx
│   └─ index.html
├─ backend/                # FastAPI server
│   ├─ app/
│   │   ├─ main.py
│   │   ├─ routers/        # API routes (rnn, lstm, …)
│   │   └─ schemas/        # Pydantic models
│   └─ requirements.txt
├─ docker-compose.yml      # Development containers
└─ .gitignore
```