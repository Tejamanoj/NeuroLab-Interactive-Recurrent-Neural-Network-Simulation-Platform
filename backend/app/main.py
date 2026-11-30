from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel, create_engine
from .routers import rnn, lstm, gru, seq2seq, practice

# Create SQLite DB (in ./data.db)
engine = create_engine('sqlite:///./data.db')
SQLModel.metadata.create_all(engine)

app = FastAPI(title='NeuroLab Backend', version='0.1.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(rnn.router, prefix='/api/v1/rnn')
app.include_router(lstm.router, prefix='/api/v1/lstm')
app.include_router(gru.router, prefix='/api/v1/gru')
app.include_router(seq2seq.router, prefix='/api/v1/seq2seq')
app.include_router(practice.router, prefix='/api/v1/practice')


@app.get('/')
def root():
    return {'message': 'NeuroLab Backend is running'}
