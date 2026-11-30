from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from ..services.practice import (
    generate_practice_problem,
    get_problem_hint,
    evaluate_practice_answer,
)

router = APIRouter(tags=["Practice"])


class GenerateRequest(BaseModel):
    arch: str = "rnn"
    difficulty: str = "beginner"
    seed: Optional[int] = None


class SubmitRequest(BaseModel):
    problem_id: str
    user_answer: float
    tolerance: float = Field(0.02, ge=0.0001, le=0.5)


@router.post("/generate")
def generate(req: GenerateRequest):
    return generate_practice_problem(req.arch, req.difficulty, req.seed)


@router.get("/hint/{problem_id}")
def hint(problem_id: str):
    h = get_problem_hint(problem_id)
    if h is None:
        raise HTTPException(status_code=404, detail="Problem not found")
    return {"problem_id": problem_id, "hint": h}


@router.post("/submit")
def submit(req: SubmitRequest):
    res = evaluate_practice_answer(req.problem_id, req.user_answer, req.tolerance)
    if res is None:
        raise HTTPException(status_code=404, detail="Problem not found")
    return res
