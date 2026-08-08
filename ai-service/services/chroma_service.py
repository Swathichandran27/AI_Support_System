import chromadb

class ChromaService:

    def __init__(self):
        self.client = chromadb.PersistentClient(path="./chroma_db")

        self.collection = self.client.get_or_create_collection(
            name="knowledge_base",
            metadata={"hnsw:space": "cosine"}
        )

        self.tickets_collection = self.client.get_or_create_collection(
            name="tickets_collection",
            metadata={"hnsw:space": "cosine"}
        )

    def reset_collection(self):
        try:
            self.client.delete_collection("knowledge_base")
        except Exception:
            pass
        self.collection = self.client.get_or_create_collection(
            name="knowledge_base",
            metadata={"hnsw:space": "cosine"}
        )

    def add_document(self, doc_id, text, embedding):

        self.collection.add(
            ids=[str(doc_id)],
            documents=[text],
            embeddings=[embedding]
        )

    def search(self, embedding, top_k=3):

        # Explicitly request distances to ensure consistent response shape
        result = self.collection.query(
            query_embeddings=[embedding],
            n_results=top_k,
            include=["distances"]
        )

        return result

    def search_knowledge(self, embedding, top_k=3):
        result = self.collection.query(
            query_embeddings=[embedding],
            n_results=top_k,
            include=["distances", "documents"]
        )
        return result

    def get_knowledge_document(self, doc_id):
        try:
            res = self.collection.get(ids=[str(doc_id)], include=["documents"])
            if res and "documents" in res and res["documents"]:
                docs = res["documents"]
                if docs and len(docs) > 0:
                    return docs[0]
        except Exception:
            pass
        return None

    def add_ticket(self, ticket_id, text, embedding):

        self.tickets_collection.add(
            ids=[str(ticket_id)],
            documents=[text],
            embeddings=[embedding]
        )

    def search_tickets(self, embedding, top_k=3):

        result = self.tickets_collection.query(
            query_embeddings=[embedding],
            n_results=top_k,
            include=["distances", "documents"]
        )

        return result

    def get_ticket_document(self, ticket_id):
        try:
            res = self.tickets_collection.get(ids=[str(ticket_id)], include=["documents"])
            if res and "documents" in res and res["documents"]:
                docs = res["documents"]
                if docs and len(docs) > 0:
                    return docs[0]
        except Exception:
            pass
        return None
