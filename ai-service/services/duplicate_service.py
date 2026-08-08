class DuplicateService:

    def __init__(self, embedding_service, chroma_service, high_threshold: float = 0.92, low_threshold: float = 0.80):
        self.embedding_service = embedding_service
        self.chroma_service = chroma_service
        self.high_threshold = high_threshold
        self.low_threshold = low_threshold

    def check_duplicate(
        self,
        title: str,
        description: str,
        ticket_id: str = None,
        classification_service=None,
        precomputed_embedding: list = None,   # ← REUSE embedding from knowledge search
    ) -> dict:
        """
        Check whether the given ticket is a duplicate of an existing one.

        IMPORTANT: If `precomputed_embedding` is supplied (always the case when called
        from /analyzeTicket), the embedding is reused directly — the model is NOT called
        again. This enforces the single-embedding-per-request rule.
        """
        text = f"{title} - {description}"

        # ── Embedding lifecycle: generate ONLY if not already computed ──────────
        if precomputed_embedding is not None:
            embedding = precomputed_embedding          # Reuse — zero extra inference
        else:
            # Standalone / legacy call path — generate fresh embedding
            embedding = self.embedding_service.generate_embedding(text)

        result = self.chroma_service.search_tickets(embedding, top_k=3)

        is_duplicate = False
        duplicate_ticket_id = None
        possible_duplicate_of_ticket_id = None
        needs_human_review = False
        duplicate_reasoning = None
        highest_similarity = 0.0

        if result and "ids" in result and result["ids"]:
            raw_ids = result["ids"]
            ids = raw_ids[0] if isinstance(raw_ids[0], (list, tuple)) else raw_ids

            raw_dist = result.get("distances", [])
            distances = raw_dist[0] if raw_dist and isinstance(raw_dist[0], (list, tuple)) else raw_dist

            best_matched_id = None

            for i in range(len(ids)):
                matched_id_str = str(ids[i])
                if ticket_id and matched_id_str == str(ticket_id):
                    continue

                dist_val = distances[i] if i < len(distances) else None
                similarity = (1.0 - dist_val) if dist_val is not None else 0.0

                if similarity > highest_similarity:
                    highest_similarity = similarity
                    best_matched_id = matched_id_str

            if best_matched_id:
                try:
                    parsed_matched_id = int(best_matched_id)
                except ValueError:
                    parsed_matched_id = best_matched_id

                if highest_similarity > self.high_threshold:
                    # Tier 1: > 0.92 → Auto confirmed duplicate
                    is_duplicate = True
                    duplicate_ticket_id = parsed_matched_id
                elif highest_similarity >= self.low_threshold:
                    # Tier 2: 0.80–0.92 → Possible duplicate, flag for human review
                    possible_duplicate_of_ticket_id = parsed_matched_id
                    needs_human_review = True

                # Generate 1-sentence AI reasoning if LLM classifier is available
                matched_target_id = duplicate_ticket_id or possible_duplicate_of_ticket_id
                if matched_target_id:
                    matched_doc = self.chroma_service.get_ticket_document(matched_target_id)
                    if matched_doc and classification_service:
                        duplicate_reasoning = classification_service.explain_duplicate_reasoning(text, matched_doc)
                    else:
                        duplicate_reasoning = f"Same incident pattern detected matching ticket #{matched_target_id}."

        if highest_similarity < self.low_threshold and ticket_id:
            try:
                self.chroma_service.add_ticket(ticket_id, text, embedding)
            except Exception as e:
                print(f"[DuplicateService] Failed to index ticket {ticket_id} into ChromaDB: {e}")

        return {
            "isDuplicate": is_duplicate,
            "duplicateTicketId": duplicate_ticket_id,
            "possibleDuplicateOfTicketId": possible_duplicate_of_ticket_id,
            "needsHumanReview": needs_human_review,
            "duplicateReasoning": duplicate_reasoning,
            "similarityScore": round(highest_similarity, 4),
        }
