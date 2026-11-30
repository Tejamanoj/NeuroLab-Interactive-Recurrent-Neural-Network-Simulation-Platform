from dataclasses import dataclass
from typing import List
import numpy as np


@dataclass
class RnnStepResult:
    t: int
    x: float
    h_prev: float
    wxh_x: float
    whh_h: float
    sum_hidden: float
    h: float
    why_h: float
    y: float


def compute_rnn_step(
    x: float,
    h_prev: float,
    wxh: float,
    whh: float,
    bh: float,
    why: float,
    by: float,
    t: int = 1,
) -> RnnStepResult:
    """Compute a single scalar RNN forward pass step without intermediate rounding."""
    wxh_x = float(wxh) * float(x)
    whh_h = float(whh) * float(h_prev)
    sum_hidden = wxh_x + whh_h + float(bh)
    h = float(np.tanh(sum_hidden))
    why_h = float(why) * h
    y = why_h + float(by)
    return RnnStepResult(
        t=t,
        x=float(x),
        h_prev=float(h_prev),
        wxh_x=wxh_x,
        whh_h=whh_h,
        sum_hidden=sum_hidden,
        h=h,
        why_h=why_h,
        y=y,
    )


def compute_rnn_sequence(
    inputs: List[float],
    h_init: float,
    wxh: float,
    whh: float,
    bh: float,
    why: float,
    by: float,
) -> List[RnnStepResult]:
    """Run RNN forward pass across multiple time steps, carrying full-precision h(t)."""
    steps: List[RnnStepResult] = []
    h_prev = float(h_init)
    for idx, x_val in enumerate(inputs, start=1):
        res = compute_rnn_step(
            x=x_val,
            h_prev=h_prev,
            wxh=wxh,
            whh=whh,
            bh=bh,
            why=why,
            by=by,
            t=idx,
        )
        steps.append(res)
        h_prev = res.h
    return steps
