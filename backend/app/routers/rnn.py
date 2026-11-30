from typing import List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from ..simulations.rnn import compute_rnn_step, compute_rnn_sequence

router = APIRouter(tags=["RNN"])


class RnnStepRequest(BaseModel):
    x: float = Field(..., description="Current input x(t)")
    h_prev: float = Field(..., description="Previous hidden state h(t-1)")
    Wxh: float = Field(..., description="Input-to-hidden weight")
    Whh: float = Field(..., description="Hidden-to-hidden weight")
    bh: float = Field(..., description="Hidden bias")
    Why: float = Field(..., description="Hidden-to-output weight")
    by: float = Field(..., description="Output bias")


class RnnStepResponse(BaseModel):
    t: int
    x: float
    h_prev: float
    wxh_x: float
    whh_h: float
    sum_hidden: float
    h: float
    why_h: float
    y: float


class RnnRunRequest(BaseModel):
    inputs: List[float] = Field(..., min_length=1, max_length=20, description="Sequence of scalar inputs x(1)..x(T)")
    h_init: float = Field(0.0, description="Initial hidden state h(0)")
    Wxh: float = Field(..., description="Input-to-hidden weight")
    Whh: float = Field(..., description="Hidden-to-hidden weight")
    bh: float = Field(..., description="Hidden bias")
    Why: float = Field(..., description="Hidden-to-output weight")
    by: float = Field(..., description="Output bias")


class RnnRunResponse(BaseModel):
    steps: List[RnnStepResponse]
    final_h: float
    final_y: float


@router.post("/step", response_model=RnnStepResponse)
def step(req: RnnStepRequest):
    res = compute_rnn_step(
        x=req.x,
        h_prev=req.h_prev,
        wxh=req.Wxh,
        whh=req.Whh,
        bh=req.bh,
        why=req.Why,
        by=req.by,
    )
    return RnnStepResponse(**res.__dict__)


@router.post("/run", response_model=RnnRunResponse)
def run_sequence(req: RnnRunRequest):
    results = compute_rnn_sequence(
        inputs=req.inputs,
        h_init=req.h_init,
        wxh=req.Wxh,
        whh=req.Whh,
        bh=req.bh,
        why=req.Why,
        by=req.by,
    )
    step_models = [RnnStepResponse(**r.__dict__) for r in results]
    return RnnRunResponse(
        steps=step_models,
        final_h=step_models[-1].h,
        final_y=step_models[-1].y,
    )
