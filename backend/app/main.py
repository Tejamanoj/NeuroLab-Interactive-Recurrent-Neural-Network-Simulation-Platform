from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .db import init_db
from .routers import auth, rnn, lstm, gru, seq2seq, practice

init_db()

app = FastAPI(title='NeuroLab Backend', version='0.1.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=False,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(auth.router, prefix='/api/v1/auth')
app.include_router(rnn.router, prefix='/api/v1/rnn')
app.include_router(lstm.router, prefix='/api/v1/lstm')
app.include_router(gru.router, prefix='/api/v1/gru')
app.include_router(seq2seq.router, prefix='/api/v1/seq2seq')
app.include_router(practice.router, prefix='/api/v1/practice')


@app.get('/')
def root():
    return {'message': 'NeuroLab Backend is running'}
