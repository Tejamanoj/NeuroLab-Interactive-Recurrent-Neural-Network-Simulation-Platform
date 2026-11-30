from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field
from ..simulations.seq2seq import run_seq2seq_simulation

router = APIRouter(tags=["Seq2Seq"])


class Seq2SeqRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)
    target_text: Optional[str] = None
    use_attention: bool = True
    teacher_forcing: bool = False


@router.post("/run")
def run_seq2seq(req: Seq2SeqRequest):
    return run_seq2seq_simulation(
        text=req.text,
        target_text=req.target_text,
        use_attention=req.use_attention,
        teacher_forcing=req.teacher_forcing,
    )
