import os
os.environ["USE_TF"] = "0"
os.environ["USE_TORCH"] = "1"
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

from typing import Optional
from fastapi import FastAPI
from pydantic import BaseModel

from services.embedding_service import EmbeddingService
from services.chroma_service import ChromaService
from services.classification_service import ClassificationService
from services.duplicate_service import DuplicateService
from services.resolution_service import ResolutionService
from services.risk_assessment_service import RiskAssessmentService
from services.routing_service import RoutingService
from services.notification_service import NotificationService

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
resolution_service = ResolutionService()
risk_assessment_service = RiskAssessmentService()
routing_service = RoutingService()
notification_service = NotificationService()


class TextRequest(BaseModel):
    text: str


class TicketAnalysisRequest(BaseModel):
    title: str
    description: str
    ticket_id: Optional[str] = None
    force_create: Optional[bool] = False


class TicketIndexRequest(BaseModel):
    ticket_id: str
    title: str
    description: str


class ResolutionContextRequest(BaseModel):
    ticketId: Optional[int] = None
    issue: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    priority: Optional[str] = None
    knowledgeSolutionFound: Optional[bool] = False
    knowledgeSolutionRelevant: Optional[bool] = False
    similarityScore: Optional[float] = None
    previousResolution: Optional[str] = None
    previousResolutionFailed: Optional[bool] = False


class ActionContextRequest(BaseModel):
    action: str
    reversible: Optional[bool] = None
    requiresAdmin: Optional[bool] = None
    affectsSystemConfiguration: Optional[bool] = None
    affectsUserData: Optional[bool] = None
    affectsMultipleUsers: Optional[bool] = None
    serviceImpact: Optional[str] = "UNKNOWN"


class RoutingContextRequest(BaseModel):
    ticketId: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    priority: Optional[str] = None
    resolutionDecision: Optional[str] = None
    riskLevel: Optional[str] = None
    automationAllowed: Optional[bool] = None
    requiresApproval: Optional[bool] = None
    engineers: Optional[list] = None
    executeAssignment: Optional[bool] = False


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


# ── Per-spec: knowledge match fires at ≥ 0.80 (was incorrectly 0.88) ─────────
KNOWLEDGE_MATCH_THRESHOLD = 0.80


def _parse_chroma_hits(result):
    raw_ids = result["ids"]
    ids = raw_ids[0] if isinstance(raw_ids[0], (list, tuple)) else raw_ids

    raw_dist = result.get("distances", [])
    distances = raw_dist[0] if raw_dist and isinstance(raw_dist[0], (list, tuple)) else raw_dist

    raw_docs = result.get("documents", [])
    documents = raw_docs[0] if raw_docs and isinstance(raw_docs[0], (list, tuple)) else raw_docs

    hits = []
    for i in range(len(ids)):
        dist_val = distances[i] if i < len(distances) else None
        similarity = 1 - dist_val if dist_val is not None else 0
        try:
            doc_id = int(ids[i])
        except Exception:
            doc_id = ids[i]

        doc_text = documents[i] if i < len(documents) else None
        hits.append({
            "doc_id": doc_id,
            "similarity": similarity,
            "document": doc_text
        })
    return hits


@app.post("/analyzeTicket")
def analyze_ticket(request: TicketAnalysisRequest):
    """
    Unified Knowledge + Analysis Agent Endpoint.

    STRICT EXECUTION ORDER (enforced):
      1. Generate embedding ONCE for the combined title+description text.
      2. Knowledge Agent (FIRST): search knowledge_base collection.
         - If similarity >= 0.80 and not force_create → return solution immediately.
           Classification and duplicate detection are NOT called.
           createTicketNeeded = False.
      3. (Only if no knowledge match or force_create is True) Analysis Agent:
         a. Classify via Gemini LLM (category, subcategory, priority).
         b. Duplicate detection — REUSES the SAME embedding from Step 1.
            DuplicateService receives precomputed_embedding; model is NOT called again.
         createTicketNeeded = True (unless confirmed duplicate).
    """
    text = f"{request.title} - {request.description}"

    # ── Step 1: Generate embedding ONCE ────────────────────────────────────────
    embedding = embedding_service.generate_embedding(text)

    # ── Step 2: Knowledge Agent — FIRST PRIORITY ───────────────────────────────
    knowledge_match = None
    top_hit = None
    knowledge_result = chroma_service.search_knowledge(embedding)
    if knowledge_result and "ids" in knowledge_result and knowledge_result["ids"]:
        hits = _parse_chroma_hits(knowledge_result)
        if hits:
            top_hit = hits[0]
            for hit in hits:
                if hit["similarity"] >= KNOWLEDGE_MATCH_THRESHOLD:
                    knowledge_match = hit
                    break  # Best hit already first; stop immediately

    if knowledge_match and not request.force_create:
        # ── STOP: known solution exists — do NOT call LLM, do NOT run duplicate ─
        return {
            "category": None,
            "subcategory": None,
            "priority": None,
            "reasoning": None,
            "classificationConfidence": None,
            "knowledgeMatch": True,
            "knowledgeDocId": knowledge_match["doc_id"],
            "knowledgeText": knowledge_match["document"],
            "knowledgeSimilarity": round(knowledge_match["similarity"], 4),
            "createTicketNeeded": False,      # ← Ticket must NOT be created
            "isDuplicate": False,
            "possibleDuplicateOfTicketId": None,
            "needsHumanReview": False,
            "duplicateReasoning": None,
            "similarityScore": None,
        }

    # ── Step 3A: Analysis Agent — Classification (only runs if no knowledge hit or force_create) ─
    classification = classification_service.classify_ticket(request.title, request.description)

    # ── Step 3B: Analysis Agent — Duplicate Detection (REUSE same embedding) ───
    duplicate_info = duplicate_service.check_duplicate(
        title=request.title,
        description=request.description,
        ticket_id=request.ticket_id,
        classification_service=classification_service,
        precomputed_embedding=embedding,      # ← PASS THROUGH — no re-generation
    )

    needs_review = (
        classification.get("needs_human_review", False)
        or duplicate_info.get("needsHumanReview", False)
    )
    create_ticket_needed = (
        not duplicate_info["isDuplicate"]
        and not duplicate_info["possibleDuplicateOfTicketId"]
    )

    knowledge_doc_id = knowledge_match["doc_id"] if knowledge_match else (top_hit["doc_id"] if top_hit else None)
    knowledge_text = knowledge_match["document"] if knowledge_match else (top_hit["document"] if top_hit else None)
    knowledge_sim = round(knowledge_match["similarity"], 4) if knowledge_match else (round(top_hit["similarity"], 4) if top_hit else None)

    return {
        "category": classification["category"],
        "subcategory": classification["subcategory"],
        "priority": classification["priority"],
        "reasoning": classification["reasoning"],
        "classificationConfidence": classification.get("confidence", 0.85),
        "knowledgeMatch": knowledge_match is not None,
        "knowledgeDocId": knowledge_doc_id,
        "knowledgeText": knowledge_text,
        "knowledgeSimilarity": knowledge_sim,
        "isDuplicate": duplicate_info["isDuplicate"],
        "duplicateTicketId": duplicate_info["duplicateTicketId"],
        "possibleDuplicateOfTicketId": duplicate_info["possibleDuplicateOfTicketId"],
        "needsHumanReview": needs_review,
        "createTicketNeeded": create_ticket_needed,
        "duplicateReasoning": duplicate_info["duplicateReasoning"],
        "similarityScore": duplicate_info["similarityScore"],
    }


@app.post("/indexTicket")
def index_ticket(request: TicketIndexRequest):
    """
    Indexes a newly created ticket into ChromaDB tickets_collection.
    Only call this after createTicketNeeded == True has been confirmed.
    """
    text = f"{request.title} - {request.description}"
    embedding = embedding_service.generate_embedding(text)
    chroma_service.add_ticket(request.ticket_id, text, embedding)
    return {"status": "indexed", "ticket_id": request.ticket_id}


@app.post("/resolveTicket")
def resolve_ticket(request: ResolutionContextRequest):
    """
    Resolution Agent Step 1 Endpoint.
    Determines resolution path from ResolutionContext without invoking LLM or automation.
    """
    context_dict = request.model_dump()
    return resolution_service.resolve(context_dict)


@app.post("/assessRisk")
def assess_risk(request: ActionContextRequest):
    """
    Resolution Agent Step 2 Endpoint.
    Evaluates risk and safety properties of an action deterministically.
    """
    action_dict = request.model_dump()
    return risk_assessment_service.assess_risk(action_dict)


@app.post("/routeTicket")
@app.post("/routingContext")
def route_ticket(request: RoutingContextRequest):
    """
    Routing Agent Endpoint.
    Routes ticket to appropriate support team based on category, priority, and resolution context.
    """
    context_dict = request.model_dump()
    return routing_service.route_ticket(context_dict)


@app.post("/notifyRouting")
def notify_routing(routing_result: dict):
    """
    Routing Agent Step 6 Endpoint.
    Generates structured notification payload and routing confirmation for assigned tickets.
    """
    return notification_service.confirm_routing_and_notify(routing_result)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)


