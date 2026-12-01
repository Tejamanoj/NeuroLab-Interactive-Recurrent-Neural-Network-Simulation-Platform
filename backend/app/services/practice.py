import json
import random
import uuid
from typing import Dict, List, Optional
import numpy as np
from sqlmodel import Session
from ..db import PracticeProblem, engine, ensure_db
from ..simulations.rnn import compute_rnn_step, compute_rnn_sequence
from ..simulations.lstm import compute_lstm_step, sigmoid
from ..simulations.gru import compute_gru_step


# In-memory cache + DB persistence for generated problems (keyed by problem_id)
_PROBLEM_STORE: Dict[str, Dict] = {}


def _save_problem(problem: Dict) -> None:
    _PROBLEM_STORE[problem["problem_id"]] = problem
    try:
        ensure_db()
        with Session(engine) as session:
            existing = session.get(PracticeProblem, problem["problem_id"])
            payload = json.dumps(problem)
            if existing:
                existing.payload_json = payload
            else:
                session.add(PracticeProblem(problem_id=problem["problem_id"], payload_json=payload))
            session.commit()
    except Exception:
        # Keep in-memory cache working even if DB is temporarily unavailable
        pass


def _load_problem(problem_id: str) -> Optional[Dict]:
    prob = _PROBLEM_STORE.get(problem_id)
    if prob:
        return prob
    try:
        ensure_db()
        with Session(engine) as session:
            row = session.get(PracticeProblem, problem_id)
            if row:
                prob = json.loads(row.payload_json)
                _PROBLEM_STORE[problem_id] = prob
                return prob
    except Exception:
        pass
    return None


def _r(val: float) -> float:
    return round(val, 2)


def generate_practice_problem(
    arch: str = "rnn",
    difficulty: str = "beginner",
    seed: Optional[int] = None,
) -> Dict:
    rng = random.Random(seed)
    pid = str(uuid.uuid4())[:8]

    arch = arch.lower()
    difficulty = difficulty.lower()

    if arch == "rnn":
        if difficulty in ("beginner", "intermediate"):
            x = _r(rng.uniform(-1.0, 1.0))
            h_prev = _r(rng.uniform(-0.8, 0.8))
            wxh = _r(rng.uniform(0.2, 1.2))
            whh = _r(rng.uniform(0.2, 1.0))
            bh = _r(rng.uniform(-0.3, 0.3))
            why = _r(rng.uniform(0.5, 1.5))
            by = _r(rng.uniform(-0.2, 0.2))

            res = compute_rnn_step(x, h_prev, wxh, whh, bh, why, by)
            ask_output = difficulty == "intermediate" and rng.random() > 0.4

            if ask_output:
                target_label = "Output y(t)" if difficulty != "challenge" else "Final scalar response"
                answer = res.y
                hint = "First compute h(t) = tanh(Wxh·x(t) + Whh·h(t-1) + bh), then y(t) = Why·h(t) + by."
                steps = [
                    f"1. Weighted input: {wxh} × {x} = {res.wxh_x:.4f}",
                    f"2. Weighted previous state: {whh} × {h_prev} = {res.whh_h:.4f}",
                    f"3. Pre-activation sum: {res.wxh_x:.4f} + {res.whh_h:.4f} + ({bh}) = {res.sum_hidden:.4f}",
                    f"4. Hidden state h(t) = tanh({res.sum_hidden:.4f}) = {res.h:.4f}",
                    f"5. Output y(t) = {why} × {res.h:.4f} + ({by}) = {res.y:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight (Wxh)", "value": wxh},
                    {"name": "Hidden-state weight (Whh)", "value": whh},
                    {"name": "Hidden bias (bh)", "value": bh},
                    {"name": "Output weight (Why)", "value": why},
                    {"name": "Output bias (by)", "value": by},
                ]
            else:
                target_label = "Hidden state h(t)"
                answer = res.h
                hint = "Compute z = Wxh·x(t) + Whh·h(t-1) + bh, then apply tanh(z)."
                steps = [
                    f"1. Input contribution: {wxh} × {x} = {res.wxh_x:.4f}",
                    f"2. Recurrent contribution: {whh} × {h_prev} = {res.whh_h:.4f}",
                    f"3. Pre-activation sum: {res.wxh_x:.4f} + {res.whh_h:.4f} + ({bh}) = {res.sum_hidden:.4f}",
                    f"4. Hidden state = tanh({res.sum_hidden:.4f}) = {res.h:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight", "value": wxh},
                    {"name": "Hidden-state weight", "value": whh},
                    {"name": "Bias", "value": bh},
                ]
            prompt = (
                "Determine the target state value from the given recurrent parameters."
                if difficulty == "challenge"
                else f"Calculate the {target_label} for a single RNN time step."
            )
        else:
            # Multi-step RNN (2 time steps)
            x1 = _r(rng.uniform(0.1, 1.0))
            x2 = _r(rng.uniform(-0.8, 0.8))
            h0 = _r(rng.uniform(-0.3, 0.3))
            wxh = _r(rng.uniform(0.3, 1.0))
            whh = _r(rng.uniform(0.3, 0.9))
            bh = _r(rng.uniform(-0.2, 0.2))
            seq = compute_rnn_sequence([x1, x2], h0, wxh, whh, bh, 1.0, 0.0)
            answer = seq[-1].h
            hint = "Run h(1) = tanh(Wxh·x(1) + Whh·h(0) + bh), then carry h(1) into h(2)."
            steps = [
                f"Step t=1: z1 = {wxh}×{x1} + {whh}×{h0} + ({bh}) = {seq[0].sum_hidden:.4f} → h(1) = tanh(z1) = {seq[0].h:.4f}",
                f"Step t=2: z2 = {wxh}×{x2} + {whh}×{seq[0].h:.4f} + ({bh}) = {seq[1].sum_hidden:.4f} → h(2) = tanh(z2) = {seq[1].h:.4f}",
            ]
            params = [
                {"name": "Input at t=1", "value": x1},
                {"name": "Input at t=2", "value": x2},
                {"name": "Initial state", "value": h0},
                {"name": "Input weight", "value": wxh},
                {"name": "Recurrent weight", "value": whh},
                {"name": "Bias", "value": bh},
            ]
            prompt = (
                "Compute the final state after processing the 2-step sequence."
                if difficulty == "challenge"
                else "Calculate the hidden state h(2) after 2 RNN time steps."
            )

    elif arch == "lstm":
        x = _r(rng.uniform(0.1, 1.0))
        h_prev = _r(rng.uniform(-0.5, 0.6))
        c_prev = _r(rng.uniform(0.1, 1.0))
        wf_x, wf_h, bf = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.3))
        wi_x, wi_h, bi = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.3))
        wc_x, wc_h, bc = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.2))
        wo_x, wo_h, bo = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.3))

        res = compute_lstm_step(
            x, h_prev, c_prev,
            wf_x, wf_h, bf,
            wi_x, wi_h, bi,
            wc_x, wc_h, bc,
            wo_x, wo_h, bo,
        )

        if difficulty == "beginner":
            # Single gate (forget or input)
            is_forget = rng.random() > 0.5
            if is_forget:
                answer = res.f
                hint = "Apply sigmoid(Wf_x·x(t) + Wf_h·h(t-1) + bf)."
                steps = [
                    f"1. Weighted sum = {wf_x}×{x} + {wf_h}×{h_prev} + ({bf}) = {res.z_f:.4f}",
                    f"2. Gate output = sigmoid({res.z_f:.4f}) = {res.f:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight", "value": wf_x},
                    {"name": "Hidden-state weight", "value": wf_h},
                    {"name": "Bias", "value": bf},
                ]
                prompt = "Calculate the Forget Gate value f(t)."
            else:
                answer = res.i
                hint = "Apply sigmoid(Wi_x·x(t) + Wi_h·h(t-1) + bi)."
                steps = [
                    f"1. Weighted sum = {wi_x}×{x} + {wi_h}×{h_prev} + ({bi}) = {res.z_i:.4f}",
                    f"2. Gate output = sigmoid({res.z_i:.4f}) = {res.i:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight", "value": wi_x},
                    {"name": "Hidden-state weight", "value": wi_h},
                    {"name": "Bias", "value": bi},
                ]
                prompt = "Calculate the Input Gate value i(t)."
        elif difficulty == "intermediate":
            # Cell state update given pre-computed gates or raw weights
            answer = res.c
            hint = "Compute f(t), i(t), and C~(t), then C(t) = f(t)·C(t-1) + i(t)·C~(t)."
            steps = [
                f"1. f(t) = sigmoid({res.z_f:.4f}) = {res.f:.4f}",
                f"2. i(t) = sigmoid({res.z_i:.4f}) = {res.i:.4f}",
                f"3. C~(t) = tanh({res.z_c:.4f}) = {res.c_tilde:.4f}",
                f"4. Retained memory = {res.f:.4f} × {c_prev} = {res.retained_c:.4f}",
                f"5. New memory = {res.i:.4f} × {res.c_tilde:.4f} = {res.added_c:.4f}",
                f"6. Cell state C(t) = {res.retained_c:.4f} + {res.added_c:.4f} = {res.c:.4f}",
            ]
            params = [
                {"name": "x(t)", "value": x},
                {"name": "h(t-1)", "value": h_prev},
                {"name": "C(t-1)", "value": c_prev},
                {"name": "Wf_x / Wf_h / bf", "value": f"{wf_x} / {wf_h} / {bf}"},
                {"name": "Wi_x / Wi_h / bi", "value": f"{wi_x} / {wi_h} / {bi}"},
                {"name": "Wc_x / Wc_h / bc", "value": f"{wc_x} / {wc_h} / {bc}"},
            ]
            prompt = "Calculate the updated Cell State C(t)."
        else:
            # Full LSTM hidden state h(t)
            answer = res.h
            hint = "Compute f(t), i(t), C~(t) -> C(t) = f(t)·C(t-1) + i(t)·C~(t), then o(t) and h(t) = o(t)·tanh(C(t))."
            steps = [
                f"1. f(t) = sigmoid({res.z_f:.4f}) = {res.f:.4f}",
                f"2. i(t) = sigmoid({res.z_i:.4f}) = {res.i:.4f}",
                f"3. C~(t) = tanh({res.z_c:.4f}) = {res.c_tilde:.4f}",
                f"4. C(t) = {res.f:.4f}×{c_prev} + {res.i:.4f}×{res.c_tilde:.4f} = {res.c:.4f}",
                f"5. o(t) = sigmoid({res.z_o:.4f}) = {res.o:.4f}",
                f"6. h(t) = {res.o:.4f} × tanh({res.c:.4f}) = {res.h:.4f}",
            ]
            params = [
                {"name": "Current input", "value": x},
                {"name": "Previous short-term state", "value": h_prev},
                {"name": "Previous long-term memory", "value": c_prev},
                {"name": "Gate 1 weights (x, h, bias)", "value": f"{wf_x}, {wf_h}, {bf}"},
                {"name": "Gate 2 weights (x, h, bias)", "value": f"{wi_x}, {wi_h}, {bi}"},
                {"name": "Candidate weights (x, h, bias)", "value": f"{wc_x}, {wc_h}, {bc}"},
                {"name": "Gate 3 weights (x, h, bias)", "value": f"{wo_x}, {wo_h}, {bo}"},
            ]
            prompt = (
                "Compute the final short-term output state from the given gated memory parameters."
                if difficulty == "challenge"
                else "Calculate the final LSTM hidden state h(t)."
            )

    elif arch == "gru":
        x = _r(rng.uniform(0.1, 1.0))
        h_prev = _r(rng.uniform(-0.5, 0.7))
        wz_x, wz_h, bz = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.2))
        wr_x, wr_h, br = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.2))
        wh_x, wh_h, bh = _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(0.2, 0.9)), _r(rng.uniform(-0.2, 0.2))

        res = compute_gru_step(x, h_prev, wz_x, wz_h, bz, wr_x, wr_h, br, wh_x, wh_h, bh)

        if difficulty == "beginner":
            is_update = rng.random() > 0.5
            if is_update:
                answer = res.z
                hint = "Update gate z(t) = sigmoid(Wz_x·x(t) + Wz_h·h(t-1) + bz)."
                steps = [
                    f"1. Weighted sum = {wz_x}×{x} + {wz_h}×{h_prev} + ({bz}) = {res.z_update_sum:.4f}",
                    f"2. z(t) = sigmoid({res.z_update_sum:.4f}) = {res.z:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight", "value": wz_x},
                    {"name": "Hidden weight", "value": wz_h},
                    {"name": "Bias", "value": bz},
                ]
                prompt = "Calculate the GRU Update Gate z(t)."
            else:
                answer = res.r
                hint = "Reset gate r(t) = sigmoid(Wr_x·x(t) + Wr_h·h(t-1) + br)."
                steps = [
                    f"1. Weighted sum = {wr_x}×{x} + {wr_h}×{h_prev} + ({br}) = {res.z_reset_sum:.4f}",
                    f"2. r(t) = sigmoid({res.z_reset_sum:.4f}) = {res.r:.4f}",
                ]
                params = [
                    {"name": "Current input", "value": x},
                    {"name": "Previous hidden state", "value": h_prev},
                    {"name": "Input weight", "value": wr_x},
                    {"name": "Hidden weight", "value": wr_h},
                    {"name": "Bias", "value": br},
                ]
                prompt = "Calculate the GRU Reset Gate r(t)."
        else:
            answer = res.h
            hint = "z(t)=sigmoid(...), r(t)=sigmoid(...), h~(t)=tanh(Wh_x·x + Wh_h·(r·h_prev) + bh), h(t)=(1-z(t))·h(t-1) + z(t)·h~(t)."
            steps = [
                f"1. z(t) = sigmoid({res.z_update_sum:.4f}) = {res.z:.4f}",
                f"2. r(t) = sigmoid({res.z_reset_sum:.4f}) = {res.r:.4f}",
                f"3. Reset applied: r(t)·h(t-1) = {res.r:.4f} × {h_prev} = {res.reset_applied:.4f}",
                f"4. Candidate h~(t) = tanh({res.z_cand_sum:.4f}) = {res.h_tilde:.4f}",
                f"5. h(t) = (1 - {res.z:.4f})×{h_prev} + {res.z:.4f}×{res.h_tilde:.4f} = {res.h:.4f}",
            ]
            params = [
                {"name": "Current input", "value": x},
                {"name": "Previous state", "value": h_prev},
                {"name": "Control gate A weights (x, h, bias)", "value": f"{wz_x}, {wz_h}, {bz}"},
                {"name": "Control gate B weights (x, h, bias)", "value": f"{wr_x}, {wr_h}, {br}"},
                {"name": "Candidate weights (x, h, bias)", "value": f"{wh_x}, {wh_h}, {bh}"},
            ]
            prompt = (
                "Determine the final hidden state from the given gated recurrent values."
                if difficulty == "challenge"
                else "Calculate the final GRU hidden state h(t)."
            )

    else:
        # seq2seq simple attention / context weighted sum scalar problem
        s1 = _r(rng.uniform(0.2, 1.5))
        s2 = _r(rng.uniform(-0.5, 1.2))
        h1 = _r(rng.uniform(0.1, 1.0))
        h2 = _r(rng.uniform(-0.8, 0.8))
        exp1 = float(np.exp(s1))
        exp2 = float(np.exp(s2))
        a1 = exp1 / (exp1 + exp2)
        a2 = exp2 / (exp1 + exp2)
        context = a1 * h1 + a2 * h2
        answer = context
        hint = "Compute softmax attention weights alpha_i = exp(score_i) / sum(exp(score_j)), then context = sum(alpha_i * h_i)."
        steps = [
            f"1. exp(score_1) = exp({s1}) = {exp1:.4f}, exp(score_2) = exp({s2}) = {exp2:.4f}",
            f"2. alpha_1 = {a1:.4f}, alpha_2 = {a2:.4f}",
            f"3. Context = {a1:.4f}×{h1} + {a2:.4f}×{h2} = {context:.4f}",
        ]
        params = [
            {"name": "Alignment score 1", "value": s1},
            {"name": "Alignment score 2", "value": s2},
            {"name": "Encoder state 1", "value": h1},
            {"name": "Encoder state 2", "value": h2},
        ]
        prompt = (
            "Compute the scalar attention-weighted representation from the given scores and encoder states."
            if difficulty == "challenge"
            else "Calculate the scalar Attention Context value using Softmax alignment weights."
        )

    problem = {
        "problem_id": pid,
        "arch": arch,
        "difficulty": difficulty,
        "prompt": prompt,
        "parameters": params,
        "hint": hint,
        "expected_answer": float(answer),
        "steps": steps,
    }
    _save_problem(problem)

    return {
        "problem_id": pid,
        "arch": arch,
        "difficulty": difficulty,
        "prompt": prompt,
        "parameters": params,
    }


def get_problem_hint(problem_id: str) -> Optional[str]:
    prob = _load_problem(problem_id)
    return prob["hint"] if prob else None


def evaluate_practice_answer(
    problem_id: str,
    user_answer: float,
    tolerance: float = 0.02,
) -> Optional[Dict]:
    prob = _load_problem(problem_id)
    if not prob:
        return None

    expected = prob["expected_answer"]
    error = abs(float(user_answer) - expected)
    correct = error <= tolerance

    if correct:
        feedback = f"Correct! Your answer is within the ±{tolerance} tolerance (error: {error:.5f})."
    else:
        feedback = (
            f"Not quite. Your answer ({user_answer:.4f}) differs from the exact value "
            f"({expected:.4f}) by {error:.4f}. Review the step-by-step calculation below."
        )

    return {
        "problem_id": problem_id,
        "correct": correct,
        "user_answer": float(user_answer),
        "expected_answer": expected,
        "absolute_error": error,
        "tolerance": tolerance,
        "feedback": feedback,
        "steps": prob["steps"],
    }
