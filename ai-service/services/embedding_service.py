import os
import time
from pathlib import Path

# Force PyTorch backend for HuggingFace Transformers & disable TF/Keras integrations
os.environ["USE_TF"] = "0"
os.environ["USE_TORCH"] = "1"
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

CACHE_DIR = Path(__file__).resolve().parents[1] / ".cache" / "huggingface"
os.environ.setdefault("HF_HOME", str(CACHE_DIR))
os.environ.setdefault("HUGGINGFACE_HUB_CACHE", str(CACHE_DIR))

from sentence_transformers import SentenceTransformer


class EmbeddingService:

    def __init__(self, model_name: str = None):
        self.model_name = model_name or os.getenv("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
        self.model = None

    def _load_model(self):
        if self.model is not None:
            return self.model

        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        retries = 3
        for attempt in range(1, retries + 1):
            try:
                print(f"Loading BGE model ({attempt}/{retries})...")
                self.model = SentenceTransformer(self.model_name)
                print("Model Loaded")
                return self.model
            except Exception as exc:
                if attempt == retries:
                    raise RuntimeError(f"Failed to load embedding model '{self.model_name}': {exc}") from exc
                print(f"Model load attempt {attempt} failed: {exc}")
                time.sleep(2)

    def generate_embedding(self, text: str):
        model = self._load_model()
        embedding = model.encode(text, normalize_embeddings=True)
        return embedding.tolist()