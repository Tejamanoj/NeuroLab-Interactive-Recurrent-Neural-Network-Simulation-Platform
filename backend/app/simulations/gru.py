from dataclasses import dataclass
from typing import List
import numpy as np
from .lstm import sigmoid


@dataclass
class GruStepResult:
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


def compute_gru_step(
    x: float,
    h_prev: float,
    wz_x: float,
    wz_h: float,
    bz: float,
    wr_x: float,
    wr_h: float,
    br: float,
    wh_x: float,
    wh_h: float,
    bh: float,
    t: int = 1,
) -> GruStepResult:
    """Compute a single scalar GRU step using h(t) = (1 - z(t)) * h(t-1) + z(t) * h~(t)."""
    z_update_sum = wz_x * x + wz_h * h_prev + bz
    z = sigmoid(z_update_sum)

    z_reset_sum = wr_x * x + wr_h * h_prev + br
    r = sigmoid(z_reset_sum)

    reset_applied = r * h_prev
    z_cand_sum = wh_x * x + wh_h * reset_applied + bh
    h_tilde = float(np.tanh(z_cand_sum))

    prev_contrib = (1.0 - z) * h_prev
    cand_contrib = z * h_tilde
    h = prev_contrib + cand_contrib

    return GruStepResult(
        t=t,
        x=float(x),
        h_prev=float(h_prev),
        z_update_sum=float(z_update_sum),
        z=z,
        z_reset_sum=float(z_reset_sum),
        r=r,
        reset_applied=float(reset_applied),
        z_cand_sum=float(z_cand_sum),
        h_tilde=h_tilde,
        prev_contrib=float(prev_contrib),
        cand_contrib=float(cand_contrib),
        h=float(h),
    )


def compute_gru_sequence(
    inputs: List[float],
    h_init: float,
    wz_x: float,
    wz_h: float,
    bz: float,
    wr_x: float,
    wr_h: float,
    br: float,
    wh_x: float,
    wh_h: float,
    bh: float,
) -> List[GruStepResult]:
    steps: List[GruStepResult] = []
    h_prev = float(h_init)
    for idx, x_val in enumerate(inputs, start=1):
        res = compute_gru_step(
            x=x_val,
            h_prev=h_prev,
            wz_x=wz_x,
            wz_h=wz_h,
            bz=bz,
            wr_x=wr_x,
            wr_h=wr_h,
            br=br,
            wh_x=wh_x,
            wh_h=wh_h,
            bh=bh,
            t=idx,
        )
        steps.append(res)
        h_prev = res.h
    return steps
