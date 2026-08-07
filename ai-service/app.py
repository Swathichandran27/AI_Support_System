from typing import Optional
from fastapi import FastAPI
from pydantic import BaseModel

from services.embedding_service import EmbeddingService
from services.chroma_service import ChromaService
from services.classification_service import ClassificationService
from services.duplicate_service import DuplicateService

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AI Support Agent Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

embedding_service = EmbeddingService()
chroma_service = ChromaService()
classification_service = ClassificationService()
duplicate_service = DuplicateService(embedding_service, chroma_service)


class TextRequest(BaseModel):
    text: str


class TicketAnalysisRequest(BaseModel):
    title: str
    description: str
    ticket_id: Optional[str] = None


class TicketIndexRequest(BaseModel):
    ticket_id: str
    title: str
    description: str


@app.get("/")
def home():
    return {"message": "Knowledge & Analysis Agent API Running"}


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


@app.post("/analyzeTicket")
def analyze_ticket(request: TicketAnalysisRequest):
    """
    Agent 2 Analysis Endpoint:
    1. Classifies ticket category, subcategory, priority using Gemini LLM.
    2. Checks for duplicate tickets using BGE embeddings + ChromaDB cosine similarity.
    """
    classification = classification_service.classify_ticket(request.title, request.description)
    duplicate_info = duplicate_service.check_duplicate(
        title=request.title,
        description=request.description,
        ticket_id=request.ticket_id,
        classification_service=classification_service
    )

    needs_review = classification.get("needs_human_review", False) or duplicate_info.get("needsHumanReview", False)

    return {
        "category": classification["category"],
        "subcategory": classification["subcategory"],
        "priority": classification["priority"],
        "reasoning": classification["reasoning"],
        "classificationConfidence": classification.get("confidence", 0.85),
        "isDuplicate": duplicate_info["isDuplicate"],
        "duplicateTicketId": duplicate_info["duplicateTicketId"],
        "possibleDuplicateOfTicketId": duplicate_info["possibleDuplicateOfTicketId"],
        "needsHumanReview": needs_review,
        "duplicateReasoning": duplicate_info["duplicateReasoning"],
        "similarityScore": duplicate_info["similarityScore"]
    }


@app.post("/indexTicket")
def index_ticket(request: TicketIndexRequest):
    """
    Indexes a created ticket into ChromaDB tickets_collection.
    """
    text = f"{request.title} - {request.description}"
    embedding = embedding_service.generate_embedding(text)
    chroma_service.add_ticket(request.ticket_id, text, embedding)
    return {"status": "indexed", "ticket_id": request.ticket_id}