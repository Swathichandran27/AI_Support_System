import mysql.connector
from services.embedding_service import EmbeddingService
from services.chroma_service import ChromaService

def sync_database():
    print("Connecting to MySQL...")
    try:
        connection = mysql.connector.connect(
            host="localhost",
            database="ticketing-system",
            user="root",
            password="Swathichandran@2704"
        )
        
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT * FROM knowledge_base")
        records = cursor.fetchall()
        
        print(f"Found {len(records)} records in MySQL.")

        if len(records) == 0:
            print("No records found to sync.")
            return

        embedding_service = EmbeddingService()
        chroma_service = ChromaService()

        # Fetch existing IDs from ChromaDB collection
        try:
            existing = chroma_service.collection.get(limit=10000)
            raw_ids = existing.get('ids', [])
            # Flatten possible nested lists
            chroma_ids = set()
            for entry in raw_ids:
                if isinstance(entry, list) or isinstance(entry, tuple):
                    for i in entry:
                        try:
                            chroma_ids.add(int(i))
                        except Exception:
                            pass
                else:
                    try:
                        chroma_ids.add(int(entry))
                    except Exception:
                        pass
        except Exception:
            chroma_ids = set()

        mysql_ids = {r['id'] for r in records}
        missing_ids = mysql_ids - chroma_ids

        if not missing_ids:
            print("No missing records. ChromaDB already in sync with MySQL.")
            return

        print(f"Found {len(missing_ids)} missing record(s) to sync: {sorted(missing_ids)}")

        for record in records:
            doc_id = record['id']
            if doc_id not in missing_ids:
                continue

            # Combine issue and description to create a rich embedding text
            text_to_embed = f"{record.get('issue','')} {record.get('description','')}"

            print(f"Generating embedding for Doc ID: {doc_id} - {record.get('issue')}")
            embedding = embedding_service.generate_embedding(text_to_embed)

            print(f"Adding to ChromaDB... (id={doc_id})")
            chroma_service.add_document(doc_id, text_to_embed, embedding)

            # Optionally update the embedding column in MySQL as well (as a string)
            try:
                update_cursor = connection.cursor()
                update_cursor.execute(
                    "UPDATE knowledge_base SET embedding = %s WHERE id = %s",
                    (str(embedding), doc_id)
                )
                connection.commit()
            except Exception:
                pass

        print("\nSync completed successfully! Missing MySQL records added to ChromaDB.")
        
    except mysql.connector.Error as e:
        print(f"Error connecting to MySQL: {e}")
    finally:
        if 'connection' in locals() and connection.is_connected():
            cursor.close()
            connection.close()
            print("MySQL connection closed.")

if __name__ == "__main__":
    sync_database()
