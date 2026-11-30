from dataclasses import dataclass
from typing import List
import numpy as np


def sigmoid(z: float) -> float:
    return float(1.0 / (1.0 + np.exp(-np.clip(z, -60.0, 60.0))))


@dataclass
class LstmStepResult:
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


def compute_lstm_step(
    x: float,
    h_prev: float,
    c_prev: float,
    wf_x: float,
    wf_h: float,
    bf: float,
    wi_x: float,
    wi_h: float,
    bi: float,
    wc_x: float,
    wc_h: float,
    bc: float,
    wo_x: float,
    wo_h: float,
    bo: float,
    t: int = 1,
) -> LstmStepResult:
    """Compute a single scalar LSTM step preserving full intermediate precision."""
    z_f = wf_x * x + wf_h * h_prev + bf
    f = sigmoid(z_f)

    z_i = wi_x * x + wi_h * h_prev + bi
    i = sigmoid(z_i)

    z_c = wc_x * x + wc_h * h_prev + bc
    c_tilde = float(np.tanh(z_c))

    retained_c = f * c_prev
    added_c = i * c_tilde
    c = retained_c + added_c

    z_o = wo_x * x + wo_h * h_prev + bo
    o = sigmoid(z_o)

    tanh_c = float(np.tanh(c))
    h = o * tanh_c

    return LstmStepResult(
        t=t,
        x=float(x),
        h_prev=float(h_prev),
        c_prev=float(c_prev),
        z_f=float(z_f),
        f=f,
        z_i=float(z_i),
        i=i,
        z_c=float(z_c),
        c_tilde=c_tilde,
        retained_c=float(retained_c),
        added_c=float(added_c),
        c=float(c),
        z_o=float(z_o),
        o=o,
        tanh_c=tanh_c,
        h=float(h),
    )


def compute_lstm_sequence(
    inputs: List[float],
    h_init: float,
    c_init: float,
    wf_x: float,
    wf_h: float,
    bf: float,
    wi_x: float,
    wi_h: float,
    bi: float,
    wc_x: float,
    wc_h: float,
    bc: float,
    wo_x: float,
    wo_h: float,
    bo: float,
) -> List[LstmStepResult]:
    steps: List[LstmStepResult] = []
    h_prev = float(h_init)
    c_prev = float(c_init)
    for idx, x_val in enumerate(inputs, start=1):
        res = compute_lstm_step(
            x=x_val,
            h_prev=h_prev,
            c_prev=c_prev,
            wf_x=wf_x,
            wf_h=wf_h,
            bf=bf,
            wi_x=wi_x,
            wi_h=wi_h,
            bi=bi,
            wc_x=wc_x,
            wc_h=wc_h,
            bc=bc,
            wo_x=wo_x,
            wo_h=wo_h,
            bo=bo,
            t=idx,
        )
        steps.append(res)
        h_prev = res.h
        c_prev = res.c
    return steps
