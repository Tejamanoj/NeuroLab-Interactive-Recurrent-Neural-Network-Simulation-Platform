import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.simulations.rnn import compute_rnn_step, compute_rnn_sequence


class TestRnnMath(unittest.TestCase):
    def test_rnn_step(self):
        res = compute_rnn_step(
            x=0.5,
            h_prev=0.2,
            wxh=0.3,
            whh=0.4,
            bh=0.1,
            why=0.6,
            by=0.05,
        )
        expected_sum = 0.3 * 0.5 + 0.4 * 0.2 + 0.1
        expected_h = float(np.tanh(expected_sum))
        expected_y = 0.6 * expected_h + 0.05

        self.assertAlmostEqual(res.sum_hidden, expected_sum, places=7)
        self.assertAlmostEqual(res.h, expected_h, places=7)
        self.assertAlmostEqual(res.y, expected_y, places=7)

    def test_rnn_multi_step_sequence(self):
        inputs = [0.5, -0.4, 1.0]
        steps = compute_rnn_sequence(
            inputs=inputs,
            h_init=0.0,
            wxh=0.8,
            whh=0.5,
            bh=0.1,
            why=1.2,
            by=-0.1,
        )
        self.assertEqual(len(steps), 3)

        h_prev = 0.0
        for idx, x in enumerate(inputs, start=1):
            s = steps[idx - 1]
            self.assertEqual(s.t, idx)
            self.assertAlmostEqual(s.h_prev, h_prev, places=7)
            z = 0.8 * x + 0.5 * h_prev + 0.1
            h = float(np.tanh(z))
            y = 1.2 * h - 0.1
            self.assertAlmostEqual(s.sum_hidden, z, places=7)
            self.assertAlmostEqual(s.h, h, places=7)
            self.assertAlmostEqual(s.y, y, places=7)
            h_prev = h


if __name__ == "__main__":
    unittest.main()
