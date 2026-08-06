import chromadb

class ChromaService:

    def __init__(self):
        self.client = chromadb.PersistentClient(path="./chroma_db")

        self.collection = self.client.get_or_create_collection(
            name="knowledge_base",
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