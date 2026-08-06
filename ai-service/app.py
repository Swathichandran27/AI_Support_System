from fastapi import FastAPI
from pydantic import BaseModel

from services.embedding_service import EmbeddingService
from services.chroma_service import ChromaService

app = FastAPI()

embedding_service = EmbeddingService()
chroma_service = ChromaService()


class TextRequest(BaseModel):
    text: str


@app.get("/")
def home():
    return {"message": "Knowledge Agent API Running"}


@app.post("/generateEmbedding")
def generate_embedding(request: TextRequest):

    embedding = embedding_service.generate_embedding(request.text)

    return {
        "embedding": embedding
    }


@app.post("/searchKnowledge")
def search(request: TextRequest):

    embedding = embedding_service.generate_embedding(request.text)

    result = chroma_service.search(embedding)

    similar_issues = []
    if result and "ids" in result and result["ids"]:
        raw_ids = result["ids"]
        # Normalize ids to a simple list (handle nested or flat shapes)
        if isinstance(raw_ids[0], (list, tuple)):
            ids = raw_ids[0]
        else:
            ids = raw_ids

        # Normalize distances similarly
        raw_dist = result.get("distances", [])
        if raw_dist and isinstance(raw_dist[0], (list, tuple)):
            distances = raw_dist[0]
        else:
            distances = raw_dist

        for i in range(len(ids)):
            # With cosine space in ChromaDB, distance is 1 - cosine_similarity
            dist_val = distances[i] if i < len(distances) else None
            similarity = 1 - dist_val if dist_val is not None else 0
            try:
                doc_id = int(ids[i])
            except Exception:
                doc_id = ids[i]

            similar_issues.append({
                "doc_id": doc_id,
                "similarity": similarity
            })

    return similar_issues