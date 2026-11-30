import hashlib
from typing import Dict, List, Optional
import torch
import torch.nn.functional as F


VOCAB_EXAMPLES = [
    "<PAD>", "<SOS>", "<EOS>", "I", "love", "artificial", "intelligence",
    "deep", "learning", "neural", "networks", "understand", "sequences",
    "process", "memory", "context", "attention", "models", "translate", "data",
]


def _token_embedding(token: str, dim: int = 4) -> List[float]:
    """Deterministic educational 4D embedding derived from token string."""
    digest = hashlib.sha256(token.lower().encode("utf-8")).digest()
    vec = [((digest[i] / 255.0) * 2.0 - 1.0) for i in range(dim)]
    return [round(v, 4) for v in vec]


def run_seq2seq_simulation(
    text: str,
    target_text: Optional[str] = None,
    use_attention: bool = True,
    teacher_forcing: bool = False,
    hidden_dim: int = 4,
) -> Dict:
    """
    Educational mathematical Seq2Seq simulation using PyTorch tensor ops.
    Clearly labeled as an educational simulation with deterministic untrained weights.
    """
    raw_tokens = [tok for tok in text.strip().split() if tok]
    if not raw_tokens:
        raw_tokens = ["I", "love", "AI"]

    tokens = raw_tokens + ["<EOS>"]
    embeddings = [_token_embedding(tok, hidden_dim) for tok in tokens]

    torch.manual_seed(42)
    w_enc_x = torch.tensor([
        [0.45, -0.20, 0.30, 0.15],
        [-0.10, 0.55, 0.25, -0.35],
        [0.30, 0.20, -0.45, 0.50],
        [0.15, -0.40, 0.35, 0.45],
    ], dtype=torch.float32)
    w_enc_h = torch.tensor([
        [0.50, 0.10, -0.15, 0.05],
        [0.05, 0.50, 0.10, -0.10],
        [-0.10, 0.15, 0.50, 0.05],
        [0.10, -0.05, 0.10, 0.50],
    ], dtype=torch.float32)

    h = torch.zeros(hidden_dim, dtype=torch.float32)
    encoder_steps = []
    encoder_states: List[torch.Tensor] = []

    for idx, (tok, emb) in enumerate(zip(tokens, embeddings), start=1):
        x_t = torch.tensor(emb, dtype=torch.float32)
        h_next = torch.tanh(w_enc_x @ x_t + w_enc_h @ h)
        encoder_states.append(h_next)
        encoder_steps.append({
            "t": idx,
            "token": tok,
            "embedding": [float(v) for v in x_t],
            "h_prev": [float(v) for v in h],
            "h_curr": [float(v) for v in h_next],
        })
        h = h_next

    static_context = [float(v) for v in encoder_states[-1]]
    enc_matrix = torch.stack(encoder_states, dim=0)  # (S, D)

    # Decoder setup
    w_dec_x = torch.tensor([
        [0.40, 0.15, -0.25, 0.30],
        [-0.20, 0.50, 0.10, 0.25],
        [0.25, -0.30, 0.45, 0.15],
        [0.10, 0.20, 0.30, -0.40],
    ], dtype=torch.float32)
    w_dec_s = w_enc_h.clone()
    w_dec_c = torch.eye(hidden_dim, dtype=torch.float32) * 0.45

    # Candidate output vocabulary (mirroring/transforming input + core vocab)
    candidate_vocab = list(dict.fromkeys(["<EOS>"] + raw_tokens + ["processed", "context", "encoded"]))
    vocab_embs = torch.stack(
        [torch.tensor(_token_embedding(tok, hidden_dim), dtype=torch.float32) for tok in candidate_vocab],
        dim=0,
    )

    target_tokens = (
        [tok for tok in target_text.strip().split() if tok] + ["<EOS>"]
        if target_text and target_text.strip()
        else raw_tokens + ["<EOS>"]
    )
    max_dec_steps = min(len(target_tokens), 8)

    s = encoder_states[-1].clone()
    prev_tok = "<SOS>"
    decoder_steps = []
    attention_matrix: List[List[float]] = []

    for step_idx in range(1, max_dec_steps + 1):
        x_dec = torch.tensor(_token_embedding(prev_tok, hidden_dim), dtype=torch.float32)

        if use_attention:
            scores = enc_matrix @ s  # dot-product attention (S,)
            attn_weights = F.softmax(scores, dim=0)
            ctx_t = (attn_weights.unsqueeze(1) * enc_matrix).sum(dim=0)
            attn_list = [float(w) for w in attn_weights]
        else:
            ctx_t = encoder_states[-1]
            attn_list = [0.0] * (len(tokens) - 1) + [1.0]

        attention_matrix.append(attn_list)
        s_next = torch.tanh(w_dec_x @ x_dec + w_dec_s @ s + w_dec_c @ ctx_t)

        # Compute similarity logits against candidate vocab
        logits = vocab_embs @ s_next
        probs = F.softmax(logits, dim=0)

        # Pick highest-probability token (or guide if greedy hits <EOS> too early)
        top_idx = int(torch.argmax(probs).item())
        predicted_tok = candidate_vocab[top_idx]
        confidence = float(probs[top_idx].item())

        used_input = prev_tok
        if teacher_forcing and step_idx <= len(target_tokens):
            next_input = target_tokens[step_idx - 1]
        else:
            next_input = predicted_tok

        decoder_steps.append({
            "t": step_idx,
            "input_token": used_input,
            "predicted_token": predicted_tok,
            "confidence": confidence,
            "s_prev": [float(v) for v in s],
            "s_curr": [float(v) for v in s_next],
            "context_used": [float(v) for v in ctx_t],
            "attention_weights": attn_list,
        })

        s = s_next
        prev_tok = next_input
        if not teacher_forcing and predicted_tok == "<EOS>":
            break

    return {
        "mode": "Educational Mathematical Simulation (Untrained Deterministic PyTorch Weights)",
        "tokens": tokens,
        "encoder_steps": encoder_steps,
        "context_vector": static_context,
        "decoder_steps": decoder_steps,
        "attention_matrix": attention_matrix,
        "output_sequence": [d["predicted_token"] for d in decoder_steps],
        "use_attention": use_attention,
        "teacher_forcing": teacher_forcing,
    }
