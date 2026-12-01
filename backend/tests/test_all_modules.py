import os
import sys
import tempfile
import unittest
from pathlib import Path
import numpy as np

# Use an isolated temp SQLite database during test runs
_TEST_DB = Path(tempfile.gettempdir()) / "neurolab_test_suite.db"
if _TEST_DB.exists():
    _TEST_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.simulations.rnn import compute_rnn_step, compute_rnn_sequence
from app.simulations.lstm import compute_lstm_step, compute_lstm_sequence
from app.simulations.gru import compute_gru_step, compute_gru_sequence
from app.simulations.seq2seq import run_seq2seq_simulation
from app.services.practice import (
    _PROBLEM_STORE,
    generate_practice_problem,
    get_problem_hint,
    evaluate_practice_answer,
)


class TestNeuroLabMath(unittest.TestCase):
    def test_rnn_step_and_sequence(self):
        step = compute_rnn_step(0.5, 0.2, 0.3, 0.4, 0.1, 0.6, 0.05)
        self.assertAlmostEqual(step.sum_hidden, 0.33, places=6)
        self.assertAlmostEqual(step.h, float(np.tanh(0.33)), places=6)
        self.assertAlmostEqual(step.y, 0.6 * float(np.tanh(0.33)) + 0.05, places=6)

        seq = compute_rnn_sequence([0.5, -0.4, 1.0], 0.0, 0.8, 0.5, 0.1, 1.2, -0.1)
        self.assertEqual(len(seq), 3)
        self.assertAlmostEqual(seq[1].h_prev, seq[0].h, places=9)
        self.assertAlmostEqual(seq[2].h_prev, seq[1].h, places=9)

    def test_lstm_step_and_sequence(self):
        res = compute_lstm_step(
            x=0.5,
            h_prev=0.2,
            c_prev=0.4,
            wf_x=0.5, wf_h=0.5, bf=0.2,
            wi_x=0.6, wi_h=0.4, bi=0.0,
            wc_x=0.7, wc_h=0.3, bc=0.0,
            wo_x=0.5, wo_h=0.5, bo=0.1,
        )
        self.assertTrue(0.0 < res.f < 1.0)
        self.assertTrue(0.0 < res.i < 1.0)
        self.assertTrue(0.0 < res.o < 1.0)
        self.assertAlmostEqual(res.c, res.f * 0.4 + res.i * res.c_tilde, places=9)
        self.assertAlmostEqual(res.h, res.o * float(np.tanh(res.c)), places=9)

        seq = compute_lstm_sequence(
            [0.5, -0.2], 0.0, 0.0,
            0.5, 0.5, 0.2,
            0.6, 0.4, 0.0,
            0.7, 0.3, 0.0,
            0.5, 0.5, 0.1,
        )
        self.assertEqual(len(seq), 2)
        self.assertAlmostEqual(seq[1].c_prev, seq[0].c, places=9)

    def test_gru_update_gate_convention(self):
        res = compute_gru_step(
            x=0.5,
            h_prev=0.3,
            wz_x=0.6, wz_h=0.4, bz=0.0,
            wr_x=0.5, wr_h=0.5, br=0.0,
            wh_x=0.7, wh_h=0.3, bh=0.1,
        )
        expected_h = (1.0 - res.z) * 0.3 + res.z * res.h_tilde
        self.assertAlmostEqual(res.h, expected_h, places=9)

        seq = compute_gru_sequence(
            [0.5, 0.1], 0.0,
            0.6, 0.4, 0.0,
            0.5, 0.5, 0.0,
            0.7, 0.3, 0.1,
        )
        self.assertEqual(len(seq), 2)
        self.assertAlmostEqual(seq[1].h_prev, seq[0].h, places=9)

    def test_seq2seq_simulation(self):
        res = run_seq2seq_simulation(
            text="I love artificial intelligence",
            use_attention=True,
            teacher_forcing=False,
        )
        self.assertEqual(len(res["tokens"]), 5)
        self.assertEqual(len(res["encoder_steps"]), 5)
        self.assertGreaterEqual(len(res["decoder_steps"]), 1)
        # Attention weights for each decoder step should sum to ~1.0
        for row in res["attention_matrix"]:
            self.assertAlmostEqual(sum(row), 1.0, places=5)

    def test_practice_lab_generation_hint_and_eval(self):
        for arch in ("rnn", "lstm", "gru", "seq2seq"):
            prob = generate_practice_problem(arch=arch, difficulty="challenge", seed=123)
            pid = prob["problem_id"]
            # Clear in-memory cache to verify DB fallback loads persisted problem
            _PROBLEM_STORE.clear()
            self.assertIsNotNone(get_problem_hint(pid))

            eval_res = evaluate_practice_answer(pid, user_answer=0.0, tolerance=0.02)
            self.assertIsNotNone(eval_res)
            self.assertIn("steps", eval_res)


if __name__ == "__main__":
    unittest.main()
