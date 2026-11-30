from typing import List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from ..simulations.gru import compute_gru_step, compute_gru_sequence

router = APIRouter(tags=["GRU"])


class GruWeights(BaseModel):
    wz_x: float = 0.6
    wz_h: float = 0.4
    bz: float = 0.0
    wr_x: float = 0.5
    wr_h: float = 0.5
    br: float = 0.0
    wh_x: float = 0.7
    wh_h: float = 0.3
    bh: float = 0.1


class GruStepRequest(GruWeights):
    x: float
    h_prev: float


class GruRunRequest(GruWeights):
    inputs: List[float] = Field(..., min_length=1, max_length=20)
    h_init: float = 0.0


class GruStepResponse(BaseModel):
    t: int
    x: float
    h_prev: float
    z_update_sum: float
    z: float
    z_reset_sum: float
    r: float
    reset_applied: float
    z_cand_sum: float
    h_tilde: float
    prev_contrib: float
    cand_contrib: float
    h: float


class GruRunResponse(BaseModel):
    steps: List[GruStepResponse]
    final_h: float


@router.post("/step", response_model=GruStepResponse)
def step(req: GruStepRequest):
    res = compute_gru_step(**req.model_dump())
    return GruStepResponse(**res.__dict__)


@router.post("/run", response_model=GruRunResponse)
def run_sequence(req: GruRunRequest):
    results = compute_gru_sequence(**req.model_dump())
    step_models = [GruStepResponse(**r.__dict__) for r in results]
    return GruRunResponse(steps=step_models, final_h=step_models[-1].h)
