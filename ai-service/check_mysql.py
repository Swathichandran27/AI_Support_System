"""
Run this to see what's in your MySQL knowledge_base table.
Usage: python check_mysql.py
"""
import mysql.connector

try:
    connection = mysql.connector.connect(
        host="localhost",
        database="ticketing-system",
        user="root",
        password="srijavelusamy@05"
    )
    cursor = connection.cursor(dictionary=True)
    cursor.execute("SELECT id, issue, category FROM knowledge_base")
    records = cursor.fetchall()

    print(f"\n Total records in MySQL knowledge_base: {len(records)}\n")
    print(f"{'ID':<5} {'Category':<15} {'Issue'}")
    print("-" * 60)
    for r in records:
        print(f"{r['id']:<5} {str(r['category']):<15} {r['issue']}")

    cursor.close()
    connection.close()
except Exception as e:
    print(f"Error: {e}")
