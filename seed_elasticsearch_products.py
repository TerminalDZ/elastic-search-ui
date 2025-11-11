import random
import string
import time
from datetime import datetime, timedelta
from elasticsearch import Elasticsearch, helpers, ApiError

# ==========================
# CONFIGURATION
# ==========================
ES_HOST = ""
ES_USER = ""
ES_PASS = ""
INDEX_NAME = "products"
TOTAL_DOCS = 100_000_0
BATCH_SIZE = 10000

# ==========================
# SAMPLE DATA
# ==========================
BRANDS = [
    "Apple", "Samsung", "Xiaomi", "Huawei", "Oppo",
    "Vivo", "OnePlus", "Nokia", "Google", "Motorola"
]
MODELS = ["Pro", "Ultra", "Lite", "Max", "Plus", "Note", "Edge", "Mini", "Neo", "Prime"]
STORAGE_OPTIONS = [64, 128, 256, 512, 1024]
COLORS = ["Black", "White", "Blue", "Silver", "Gold", "Gray", "Green", "Red"]

# ==========================
# CONNECT TO ELASTICSEARCH
# ==========================
es = Elasticsearch(
    ES_HOST,
    basic_auth=(ES_USER, ES_PASS),
    verify_certs=False
)

# ==========================
# CREATE INDEX SAFELY
# ==========================
def create_index_if_not_exists():
    try:
        if not es.indices.exists(index=INDEX_NAME):
            print(f"Creating index '{INDEX_NAME}'...")
            es.indices.create(
                index=INDEX_NAME,
                body={
                    "mappings": {
                        "properties": {
                            "name": {"type": "text"},
                            "brand": {"type": "keyword"},
                            "price": {"type": "float"},
                            "storage": {"type": "integer"},
                            "color": {"type": "keyword"},
                            "release_date": {"type": "date"},
                            "sku": {"type": "keyword"}
                        }
                    }
                },
                ignore=400  # ignore if already exists
            )
        else:
            print(f"Index '{INDEX_NAME}' already exists.")
    except ApiError as e:
        print(f"⚠️ Index check/create failed: {e}")
        print("Continuing anyway...")

# ==========================
# RANDOM DATA GENERATOR
# ==========================
def random_phone():
    brand = random.choice(BRANDS)
    model = random.choice(MODELS)
    storage = random.choice(STORAGE_OPTIONS)
    color = random.choice(COLORS)
    price = round(random.uniform(150, 2000), 2)
    release_date = datetime.now() - timedelta(days=random.randint(0, 1000))
    sku = ''.join(random.choices(string.ascii_uppercase + string.digits, k=10))

    return {
        "name": f"{brand} {model} {storage}GB {color}",
        "brand": brand,
        "price": price,
        "storage": storage,
        "color": color,
        "release_date": release_date.strftime("%Y-%m-%d"),
        "sku": sku
    }

# ==========================
# BULK INSERT
# ==========================
def bulk_insert():
    total = 0
    start_time = time.time()
    while total < TOTAL_DOCS:
        batch = [{"_index": INDEX_NAME, "_source": random_phone()} for _ in range(BATCH_SIZE)]
        try:
            helpers.bulk(es, batch)
        except Exception as e:
            print(f"⚠️ Bulk insert error: {e}")
            time.sleep(1)
            continue

        total += BATCH_SIZE
        if total % 100_000 == 0:
            elapsed = time.time() - start_time
            print(f"Inserted {total:,} documents in {elapsed:.2f}s")

    print(f"\n✅ Done. Total inserted: {total:,} products.")

# ==========================
# MAIN
# ==========================
if __name__ == "__main__":
    print("Connecting to Elasticsearch...")
    if not es.ping():
        print("❌ Cannot connect to Elasticsearch. Check host and credentials.")
    else:
        print("✅ Connected successfully.")
        create_index_if_not_exists()
        bulk_insert()
