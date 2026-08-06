"""
Run this to diagnose the Knowledge Agent pipeline.
Usage: python diagnose.py
"""
import sys

# ── 1. Check ChromaDB ──────────────────────────────────────────────────────────
print("\n========== [1] ChromaDB Diagnosis ==========")
try:
    import chromadb
    client = chromadb.PersistentClient(path="./chroma_db")
    try:
        col = client.get_collection("knowledge_base")
        count = col.count()
        print(f"✅ Collection 'knowledge_base' found. Total documents: {count}")
        if count == 0:
            print("❌ EMPTY! Run: python sync_db.py")
            sys.exit(1)
        else:
            # Print what's inside
            items = col.get(limit=10)
            print("   Stored IDs:", items["ids"])
    except Exception as e:
        print(f"❌ Collection not found: {e}")
        print("   Run: python sync_db.py")
        sys.exit(1)
except ImportError:
    print("❌ chromadb not installed. Run: pip install chromadb")
    sys.exit(1)

# ── 1.5 Check MySQL vs ChromaDB ─────────────────────────────────────────────────
print("\n========== [1.5] MySQL vs ChromaDB Check ==========")
try:
    import mysql.connector
    try:
        connection = mysql.connector.connect(
            host="localhost",
            database="ticketing-system",
            user="root",
            password="srijavelusamy@05"
        )
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id FROM knowledge_base")
        mysql_ids = {row['id'] for row in cursor.fetchall()}

        # Get chroma ids
        try:
            items = client.get_collection('knowledge_base').get(limit=10000)
            raw_ids = items.get('ids', [])
            chroma_ids = set()
            for entry in raw_ids:
                if isinstance(entry, (list, tuple)):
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

        print(f"   MySQL records: {len(mysql_ids)}, ChromaDB records: {len(chroma_ids)}")
        missing = mysql_ids - chroma_ids
        if missing:
            print(f"❌ Missing in ChromaDB (will not be found by agent): {sorted(missing)}")
            print("   Run: python sync_db.py to push missing records to ChromaDB")
        else:
            print("✅ MySQL and ChromaDB are in sync for knowledge_base table")

    except mysql.connector.Error as e:
        print(f"❌ Error connecting to MySQL: {e}")
    finally:
        try:
            cursor.close()
            connection.close()
        except Exception:
            pass
except ImportError:
    print("❌ mysql-connector-python not installed. Run: pip install mysql-connector-python")

# ── 2. Test embedding + search ─────────────────────────────────────────────────
print("\n========== [2] Embedding + Search Test ==========")
try:
    from services.embedding_service import EmbeddingService
    from services.chroma_service import ChromaService

    embedding_svc = EmbeddingService()
    chroma_svc = ChromaService()

    test_query = "VPN not connecting after Windows update Cisco AnyConnect disconnecting"
    print(f"   Query: \"{test_query}\"")

    embedding = embedding_svc.generate_embedding(test_query)
    print(f"✅ Embedding generated (dim={len(embedding)})")

    result = chroma_svc.search(embedding, top_k=3)
    ids = result.get("ids", [[]])[0]
    distances = result.get("distances", [[]])[0]

    if not ids:
        print("❌ No results returned from ChromaDB search!")
    else:
        print(f"✅ ChromaDB returned {len(ids)} result(s):")
        for i in range(len(ids)):
            similarity = 1 - distances[i]
            flag = "✅ ABOVE threshold (0.75)" if similarity >= 0.75 else "❌ BELOW threshold (0.75)"
            print(f"   #{ids[i]}  similarity={similarity:.4f}  {flag}")

except Exception as e:
    print(f"❌ Search failed: {e}")
    sys.exit(1)

# ── 3. Test FastAPI endpoint ───────────────────────────────────────────────────
print("\n========== [3] FastAPI /searchKnowledge Endpoint ==========")
try:
    import requests
    payload = {"text": "VPN not connecting after Windows update Cisco AnyConnect disconnecting"}
    resp = requests.post("http://127.0.0.1:8000/searchKnowledge", json=payload, timeout=10)
    print(f"   HTTP Status: {resp.status_code}")
    data = resp.json()
    print(f"✅ Response from FastAPI: {data}")
    if not data:
        print("⚠️  Empty list returned! Check ChromaDB or threshold.")
except requests.exceptions.ConnectionError:
    print("❌ FastAPI server is NOT running!")
    print("   Start it with: uvicorn app:app --reload --port 8000")
except Exception as e:
    print(f"❌ Request failed: {e}")

# ── 4. Test Spring Boot endpoint ───────────────────────────────────────────────
print("\n========== [4] Spring Boot /check-similar Endpoint ==========")
try:
    import requests
    payload = {
        "title": "VPN not connecting after Windows update",
        "description": "My Cisco AnyConnect VPN keeps disconnecting after a recent Windows update."
    }
    # Adjust token below if needed
    resp = requests.post(
        "http://localhost:8080/api/tickets/check-similar",
        json=payload,
        timeout=10
    )
    print(f"   HTTP Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        print(f"✅ Spring Boot returned: {data}")
    else:
        print(f"❌ Spring Boot error: {resp.text}")
except requests.exceptions.ConnectionError:
    print("❌ Spring Boot is NOT running on port 8080!")
except Exception as e:
    print(f"❌ Error: {e}")

print("\n========== Done ==========\n")
