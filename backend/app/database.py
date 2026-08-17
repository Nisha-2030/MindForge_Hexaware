import logging
from typing import Dict, List, Any, Optional
import pymongo
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from app.config import settings

logger = logging.getLogger("surveytrust.database")

class InMemoryCollection:
    """In-memory MongoDB-compatible collection fallback."""
    def __init__(self, name: str):
        self.name = name
        self.documents: List[Dict[str, Any]] = []

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for key, val in query.items():
            if key == "$or" and isinstance(val, list):
                if not any(self._matches(doc, subq) for subq in val):
                    return False
                continue
            if isinstance(val, dict):
                doc_val = doc.get(key)
                if "$in" in val:
                    if doc_val not in val["$in"]:
                        return False
                if "$gte" in val:
                    if doc_val is None or doc_val < val["$gte"]:
                        return False
                if "$lte" in val:
                    if doc_val is None or doc_val > val["$lte"]:
                        return False
                if "$gt" in val:
                    if doc_val is None or doc_val <= val["$gt"]:
                        return False
                if "$lt" in val:
                    if doc_val is None or doc_val >= val["$lt"]:
                        return False
                if "$ne" in val:
                    if doc_val == val["$ne"]:
                        return False
            else:
                if doc.get(key) != val:
                    return False
        return True

    def find(self, query: Optional[Dict[str, Any]] = None, projection: Optional[Dict[str, Any]] = None):
        query = query or {}
        matched = [dict(d) for d in self.documents if self._matches(d, query)]
        return InMemoryCursor(matched)

    def find_one(self, query: Optional[Dict[str, Any]] = None):
        query = query or {}
        for d in self.documents:
            if self._matches(d, query):
                return dict(d)
        return None

    def insert_one(self, doc: Dict[str, Any]):
        doc_copy = dict(doc)
        if "_id" not in doc_copy:
            import uuid
            doc_copy["_id"] = str(uuid.uuid4())
        self.documents.append(doc_copy)
        class InsertResult:
            inserted_id = doc_copy["_id"]
        return InsertResult()

    def insert_many(self, docs: List[Dict[str, Any]]):
        ids = []
        for doc in docs:
            res = self.insert_one(doc)
            ids.append(res.inserted_id)
        class InsertManyResult:
            inserted_ids = ids
        return InsertManyResult()

    def update_one(self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False):
        found = False
        for i, d in enumerate(self.documents):
            if self._matches(d, query):
                found = True
                if "$set" in update:
                    self.documents[i].update(update["$set"])
                break
        if not found and upsert:
            new_doc = dict(query)
            if "$set" in update:
                new_doc.update(update["$set"])
            self.insert_one(new_doc)

    def delete_one(self, query: Dict[str, Any]):
        for i, d in enumerate(self.documents):
            if self._matches(d, query):
                del self.documents[i]
                break

    def delete_many(self, query: Dict[str, Any]):
        self.documents = [d for d in self.documents if not self._matches(d, query)]

    def count_documents(self, query: Optional[Dict[str, Any]] = None) -> int:
        query = query or {}
        return sum(1 for d in self.documents if self._matches(d, query))

    def create_index(self, *args, **kwargs):
        pass


class InMemoryCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self.docs = docs

    def sort(self, key_or_list, direction=None):
        if isinstance(key_or_list, list):
            for key, d in reversed(key_or_list):
                reverse = (d == pymongo.DESCENDING or d == -1)
                self.docs.sort(key=lambda x: (x.get(key) is None, x.get(key, 0)), reverse=reverse)
        else:
            key = key_or_list
            reverse = (direction == pymongo.DESCENDING or direction == -1)
            self.docs.sort(key=lambda x: (x.get(key) is None, x.get(key, 0)), reverse=reverse)
        return self

    def skip(self, n: int):
        self.docs = self.docs[n:]
        return self

    def limit(self, n: int):
        self.docs = self.docs[:n]
        return self

    def __iter__(self):
        return iter(self.docs)

    def __list__(self):
        return list(self.docs)


class DatabaseManager:
    def __init__(self):
        self.client = None
        self.db = None
        self.is_connected_to_mongo = False
        self.in_memory_collections: Dict[str, InMemoryCollection] = {}

    def connect(self):
        try:
            self.client = pymongo.MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=1500,
                connectTimeoutMS=1500
            )
            # Trigger server connection test
            self.client.admin.command('ping')
            self.db = self.client[settings.DATABASE_NAME]
            self.is_connected_to_mongo = True
            logger.info("Successfully connected to live MongoDB instance at %s", settings.MONGODB_URI)
        except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
            self.is_connected_to_mongo = False
            self.db = None
            logger.warning(
                "MongoDB not reachable at %s. Initialized seamless high-speed in-memory datastore fallback. Error: %s",
                settings.MONGODB_URI, str(e)
            )

    def get_collection(self, collection_name: str):
        if self.is_connected_to_mongo and self.db is not None:
            return self.db[collection_name]
        if collection_name not in self.in_memory_collections:
            self.in_memory_collections[collection_name] = InMemoryCollection(collection_name)
        return self.in_memory_collections[collection_name]

    @property
    def surveys(self):
        return self.get_collection("surveys")

    @property
    def responses(self):
        return self.get_collection("responses")

    @property
    def validation_results(self):
        return self.get_collection("validation_results")

    @property
    def rules(self):
        return self.get_collection("rules")

    @property
    def reviews(self):
        return self.get_collection("reviews")

    @property
    def analysis_runs(self):
        return self.get_collection("analysis_runs")

    @property
    def settings_coll(self):
        return self.get_collection("settings")

db_manager = DatabaseManager()
