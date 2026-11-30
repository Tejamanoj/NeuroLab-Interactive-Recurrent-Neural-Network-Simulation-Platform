from typing import List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from ..simulations.lstm import compute_lstm_step, compute_lstm_sequence

router = APIRouter(tags=["LSTM"])


class LstmWeights(BaseModel):
    wf_x: float = 0.5
    wf_h: float = 0.5
    bf: float = 0.2
    wi_x: float = 0.6
    wi_h: float = 0.4
    bi: float = 0.0
    wc_x: float = 0.7
    wc_h: float = 0.3
    bc: float = 0.0
    wo_x: float = 0.5
    wo_h: float = 0.5
    bo: float = 0.1


class LstmStepRequest(LstmWeights):
    x: float
    h_prev: float
    c_prev: float


class LstmRunRequest(LstmWeights):
    inputs: List[float] = Field(..., min_length=1, max_length=20)
    h_init: float = 0.0
    c_init: float = 0.0


class LstmStepResponse(BaseModel):
    t: int
    x: float
    h_prev: float
    c_prev: float
    z_f: float
    f: float
    z_i: float
    i: float
    z_c: float
    c_tilde: float
    retained_c: float
    added_c: float
    c: float
    z_o: float
    o: float
    tanh_c: float
    h: float


class LstmRunResponse(BaseModel):
    steps: List[LstmStepResponse]
    final_c: float
    final_h: float


@router.post("/step", response_model=LstmStepResponse)
def step(req: LstmStepRequest):
    res = compute_lstm_step(**req.model_dump())
    return LstmStepResponse(**res.__dict__)


@router.post("/run", response_model=LstmRunResponse)
def run_sequence(req: LstmRunRequest):
    results = compute_lstm_sequence(**req.model_dump())
    step_models = [LstmStepResponse(**r.__dict__) for r in results]
    return LstmRunResponse(
        steps=step_models,
        final_c=step_models[-1].c,
        final_h=step_models[-1].h,
    )
