"""
Database Integration Layer for DukaanSaathi.
Supports live MongoDB persistence via PyMongo, with an automatic, graceful,
and clearly-labeled fallback to an in-memory/JSON-synced Demo Data Store
when MongoDB is not running or unreachable.
"""

import os
import re
import json
import copy
import logging
from datetime import datetime
from django.conf import settings
from .seed import WHOLESALERS, PRODUCTS, INVENTORY, PASSBOOK, ORDERS

logger = logging.getLogger(__name__)

class DemoDataStore:
    """In-memory data store for Demo Mode when MongoDB is not running."""
    def __init__(self):
        self.wholesalers = []
        self.products = []
        self.inventory = []
        self.passbook = []
        self.orders = []
        self.reset_to_seed()

    def reset_to_seed(self):
        self.wholesalers = copy.deepcopy(WHOLESALERS)
        self.products = copy.deepcopy(PRODUCTS)
        self.inventory = copy.deepcopy(INVENTORY)
        self.passbook = copy.deepcopy(PASSBOOK)
        self.orders = copy.deepcopy(ORDERS)


class DukaanSaathiDB:
    def __init__(self):
        self.client = None
        self.db = None
        self.is_connected = False
        self.is_demo_mode = True
        self.connection_message = "Initializing..."
        self.demo_store = DemoDataStore()
        self._init_connection()

    def _init_connection(self):
        mongodb_uri = getattr(settings, 'MONGODB_URI', 'mongodb://localhost:27017/')
        db_name = getattr(settings, 'MONGODB_DB_NAME', 'dukaansaathi_db')
        timeout_ms = getattr(settings, 'MONGODB_TIMEOUT_MS', 1500)

        try:
            from pymongo import MongoClient
            from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

            # Attempt live connection
            client = MongoClient(mongodb_uri, serverSelectionTimeoutMS=timeout_ms)
            # Ping database to confirm live connectivity
            client.admin.command('ping')
            self.client = client
            self.db = client[db_name]
            self.is_connected = True
            self.is_demo_mode = False
            self.connection_message = f"Live MongoDB Connected: {db_name}"
            logger.info("Successfully connected to live MongoDB: %s", db_name)

            # Ensure seed data exists in MongoDB
            self._ensure_seed_data_in_mongo()

        except Exception as e:
            self.is_connected = False
            self.is_demo_mode = True
            self.connection_message = (
                f"Demo Mode Active (MongoDB unreachable at {mongodb_uri}). "
                f"Data runs in high-fidelity mock store. To persist in MongoDB, start mongod or configure MONGODB_URI in .env."
            )
            logger.warning("MongoDB not reachable (%s). Falling back to Demo Mode.", e)

    def _ensure_seed_data_in_mongo(self):
        """Populate MongoDB with bilingual sample data if empty."""
        try:
            if self.db.wholesalers.count_documents({}) == 0:
                self.db.wholesalers.insert_many(copy.deepcopy(WHOLESALERS))
            if self.db.products.count_documents({}) == 0:
                self.db.products.insert_many(copy.deepcopy(PRODUCTS))
            if self.db.inventory.count_documents({}) == 0:
                self.db.inventory.insert_many(copy.deepcopy(INVENTORY))
            if self.db.passbook.count_documents({}) == 0:
                self.db.passbook.insert_many(copy.deepcopy(PASSBOOK))
            if self.db.orders.count_documents({}) == 0:
                self.db.orders.insert_many(copy.deepcopy(ORDERS))
        except Exception as e:
            logger.error("Error ensuring MongoDB seed data: %s", e)

    def get_status(self):
        """Returns database connectivity and statistics."""
        wholesalers_cnt = len(self.get_wholesalers())
        products_cnt = len(self.get_products())
        orders_cnt = len(self.get_orders())
        inventory_cnt = len(self.get_inventory())
        passbook_cnt = len(self.get_passbook())

        return {
            "connected": self.is_connected,
            "is_demo_mode": self.is_demo_mode,
            "db_name": getattr(settings, 'MONGODB_DB_NAME', 'dukaansaathi_db'),
            "message": self.connection_message,
            "counts": {
                "wholesalers": wholesalers_cnt,
                "products": products_cnt,
                "orders": orders_cnt,
                "inventory": inventory_cnt,
                "passbook": passbook_cnt
            }
        }

    # ================= WHOLESALERS =================
    def get_wholesalers(self, query=None, supplier_type=None):
        if not self.is_demo_mode:
            criteria = {}
            if supplier_type:
                criteria["supplier_type"] = supplier_type
            if query:
                criteria["$or"] = [
                    {"name": {"$regex": query, "$options": "i"}},
                    {"name_hindi": {"$regex": query, "$options": "i"}},
                    {"categories": {"$regex": query, "$options": "i"}}
                ]
            cursor = self.db.wholesalers.find(criteria, {"_id": 0})
            return list(cursor)
        else:
            res = self.demo_store.wholesalers
            if supplier_type:
                res = [w for w in res if w.get("supplier_type") == supplier_type]
            if not query:
                return res
            q = query.lower()
            return [
                w for w in res
                if q in w.get("name", "").lower()
                or q in w.get("name_hindi", "").lower()
                or any(q in c.lower() for c in w.get("categories", []))
            ]

    def get_wholesaler(self, wholesaler_id):
        if not self.is_demo_mode:
            return self.db.wholesalers.find_one({"id": wholesaler_id}, {"_id": 0})
        for w in self.demo_store.wholesalers:
            if w.get("id") == wholesaler_id:
                return w
        return None

    # ================= PRODUCTS =================
    def get_products(self, wholesaler_id=None, category=None, query=None):
        if not self.is_demo_mode:
            criteria = {}
            if wholesaler_id:
                criteria["wholesaler_id"] = wholesaler_id
            if category:
                criteria["category"] = category
            if query:
                q_esc = re.escape(query.strip())
                pat = rf"\b{q_esc}\b" if re.match(r"^[A-Za-z0-9\s_-]+$", query.strip()) else q_esc
                criteria["$or"] = [
                    {"name_hinglish": {"$regex": pat, "$options": "i"}},
                    {"name_hindi": {"$regex": pat, "$options": "i"}},
                    {"keywords": {"$regex": pat, "$options": "i"}}
                ]
            cursor = self.db.products.find(criteria, {"_id": 0})
            return list(cursor)
        else:
            res = self.demo_store.products
            if wholesaler_id:
                res = [p for p in res if p.get("wholesaler_id") == wholesaler_id]
            if category:
                res = [p for p in res if p.get("category") == category]
            if query:
                q = query.strip().lower()
                pat = re.compile(rf"(?:^|[^a-z0-9]){re.escape(q)}(?:$|[^a-z0-9])", re.I) if re.match(r"^[a-z0-9\s-]+$", q) else None
                res = [
                    p for p in res
                    if (pat.search(p.get("name_hinglish", "")) if pat else q in p.get("name_hinglish", "").lower())
                    or q in p.get("name_hindi", "").lower()
                    or any((pat.search(kw) if pat else q in kw.lower()) for kw in p.get("keywords", []))
                ]
            return res

    def get_product(self, product_id):
        if not self.is_demo_mode:
            return self.db.products.find_one({"id": product_id}, {"_id": 0})
        for p in self.demo_store.products:
            if p.get("id") == product_id:
                return p
        return None

    def create_product(self, product_data):
        if "id" not in product_data:
            product_data["id"] = f"prod_{datetime.now().strftime('%Y%m%d%H%M%S')}"
        if not self.is_demo_mode:
            self.db.products.insert_one(copy.deepcopy(product_data))
        else:
            self.demo_store.products.insert(0, copy.deepcopy(product_data))
        return product_data

    def update_product(self, product_id, updates):
        if not self.is_demo_mode:
            self.db.products.update_one({"id": product_id}, {"$set": updates})
            return self.get_product(product_id)
        for i, p in enumerate(self.demo_store.products):
            if p.get("id") == product_id:
                self.demo_store.products[i].update(updates)
                return self.demo_store.products[i]
        return None

    def delete_product(self, product_id):
        if not self.is_demo_mode:
            res = self.db.products.delete_one({"id": product_id})
            return res.deleted_count > 0
        initial_len = len(self.demo_store.products)
        self.demo_store.products = [p for p in self.demo_store.products if p.get("id") != product_id]
        return len(self.demo_store.products) < initial_len

    # ================= ORDERS =================
    def get_orders(self, wholesaler_id=None, status=None):
        if not self.is_demo_mode:
            criteria = {}
            if wholesaler_id:
                criteria["wholesaler_id"] = wholesaler_id
            if status:
                criteria["status"] = status
            cursor = self.db.orders.find(criteria, {"_id": 0}).sort("created_at", -1)
            return list(cursor)
        else:
            res = self.demo_store.orders
            if wholesaler_id:
                res = [o for o in res if o.get("wholesaler_id") == wholesaler_id]
            if status:
                res = [o for o in res if o.get("status") == status]
            return sorted(res, key=lambda x: x.get("created_at", ""), reverse=True)

    def get_order(self, order_id):
        if not self.is_demo_mode:
            return self.db.orders.find_one({"id": order_id}, {"_id": 0})
        for o in self.demo_store.orders:
            if o.get("id") == order_id:
                return o
        return None

    def create_order(self, order_data):
        if "id" not in order_data:
            order_data["id"] = f"ORD-{datetime.now().strftime('%Y%m%d%H%M%S')}"
        if "created_at" not in order_data:
            order_data["created_at"] = datetime.now().isoformat()
        if "status" not in order_data:
            order_data["status"] = "pending"
        if "status_history" not in order_data:
            order_data["status_history"] = [
                {
                    "status": "placed",
                    "timestamp": datetime.now().isoformat(),
                    "note": "Voice order placed",
                    "note_hinglish": "Order kirana dukan se place kiya gaya.",
                    "note_hindi": "ऑर्डर किराना दुकान से दर्ज किया गया।"
                }
            ]

        if not self.is_demo_mode:
            self.db.orders.insert_one(copy.deepcopy(order_data))
        else:
            self.demo_store.orders.insert(0, copy.deepcopy(order_data))
        return order_data

    def update_order_status(self, order_id, new_status, note=None):
        order = self.get_order(order_id)
        if not order:
            return None

        status_entry = {
            "status": new_status,
            "timestamp": datetime.now().isoformat(),
            "note_hinglish": note or f"Status updated to {new_status}",
            "note_hindi": note or f"स्थिति बदलकर {new_status} कर दी गई"
        }

        if not self.is_demo_mode:
            self.db.orders.update_one(
                {"id": order_id},
                {
                    "$set": {"status": new_status},
                    "$push": {"status_history": status_entry}
                }
            )
            return self.get_order(order_id)
        else:
            for o in self.demo_store.orders:
                if o.get("id") == order_id:
                    o["status"] = new_status
                    if "status_history" not in o:
                        o["status_history"] = []
                    o["status_history"].append(status_entry)
                    return o
        return None

    # ================= INVENTORY =================
    def get_inventory(self, filter_type=None, query=None):
        """
        filter_type: 'all', 'low_stock', 'expiring_soon'
        """
        if not self.is_demo_mode:
            criteria = {}
            if filter_type == "low_stock":
                criteria["$expr"] = {"$lte": ["$current_stock", "$low_stock_threshold"]}
            elif filter_type == "expiring_soon":
                criteria["expiry_date"] = {"$lte": "2027-01-15"}
            if query:
                criteria["$or"] = [
                    {"name_hinglish": {"$regex": query, "$options": "i"}},
                    {"name_hindi": {"$regex": query, "$options": "i"}},
                    {"category": {"$regex": query, "$options": "i"}}
                ]
            cursor = self.db.inventory.find(criteria, {"_id": 0})
            items = list(cursor)
        else:
            items = copy.deepcopy(self.demo_store.inventory)
            if filter_type == "low_stock":
                items = [i for i in items if i.get("current_stock", 0) <= i.get("low_stock_threshold", 0)]
            elif filter_type == "expiring_soon":
                # Items expiring on or before Jan 2027
                items = [i for i in items if i.get("expiry_date", "") <= "2027-01-15" or i.get("is_expiring_soon")]
            if query:
                q = query.lower()
                items = [
                    i for i in items
                    if q in i.get("name_hinglish", "").lower()
                    or q in i.get("name_hindi", "").lower()
                    or q in i.get("category", "").lower()
                ]

        # Calculate dynamic flags
        for item in items:
            item["is_low_stock"] = item.get("current_stock", 0) <= item.get("low_stock_threshold", 0)
            item["is_expiring_soon"] = item.get("expiry_date", "") <= "2027-01-15"
        return items

    def get_inventory_item(self, item_id):
        if not self.is_demo_mode:
            return self.db.inventory.find_one({"id": item_id}, {"_id": 0})
        for i in self.demo_store.inventory:
            if i.get("id") == item_id:
                return i
        return None

    def update_inventory_stock(self, item_id, new_stock):
        if not self.is_demo_mode:
            self.db.inventory.update_one({"id": item_id}, {"$set": {"current_stock": int(new_stock)}})
            return self.get_inventory_item(item_id)
        for i in self.demo_store.inventory:
            if i.get("id") == item_id:
                i["current_stock"] = int(new_stock)
                i["is_low_stock"] = i["current_stock"] <= i.get("low_stock_threshold", 0)
                return i
        return None

    # ================= PASSBOOK / UDHAAR =================
    def get_passbook(self, query=None):
        if not self.is_demo_mode:
            criteria = {}
            if query:
                criteria["$or"] = [
                    {"customer_name": {"$regex": query, "$options": "i"}},
                    {"customer_name_hindi": {"$regex": query, "$options": "i"}},
                    {"phone": {"$regex": query, "$options": "i"}}
                ]
            cursor = self.db.passbook.find(criteria, {"_id": 0})
            return list(cursor)
        else:
            if not query:
                return self.demo_store.passbook
            q = query.lower()
            return [
                c for c in self.demo_store.passbook
                if q in c.get("customer_name", "").lower()
                or q in c.get("customer_name_hindi", "").lower()
                or q in c.get("phone", "").lower()
            ]

    def get_passbook_entry(self, customer_id_or_name):
        q = str(customer_id_or_name).lower().strip()
        if not self.is_demo_mode:
            entry = self.db.passbook.find_one({
                "$or": [
                    {"id": customer_id_or_name},
                    {"customer_name": {"$regex": f"^{q}$", "$options": "i"}},
                    {"customer_name_hindi": {"$regex": q, "$options": "i"}}
                ]
            }, {"_id": 0})
            return entry
        for c in self.demo_store.passbook:
            if (c.get("id") == customer_id_or_name or
                q in c.get("customer_name", "").lower() or
                q in c.get("customer_name_hindi", "").lower()):
                return c
        return None

    def record_passbook_payment(self, customer_id, amount, note="Payment received", method="Cash"):
        amt = float(amount)
        record = {
            "amount": amt,
            "date": datetime.now().strftime("%Y-%m-%d"),
            "time": datetime.now().strftime("%H:%M"),
            "method": method,
            "note_hinglish": note,
            "note_hindi": "भुगतान प्राप्त हुआ"
        }

        entry = self.get_passbook_entry(customer_id)
        if not entry:
            return None

        new_balance = max(0, entry.get("udhaar_balance", 0) - amt)
        new_status = "all_cleared" if new_balance == 0 else "active"

        if not self.is_demo_mode:
            self.db.passbook.update_one(
                {"id": entry["id"]},
                {
                    "$set": {"udhaar_balance": new_balance, "status": new_status},
                    "$push": {"payment_history": record}
                }
            )
            return self.get_passbook_entry(entry["id"])
        else:
            for c in self.demo_store.passbook:
                if c.get("id") == entry["id"]:
                    c["udhaar_balance"] = new_balance
                    c["status"] = new_status
                    if "payment_history" not in c:
                        c["payment_history"] = []
                    c["payment_history"].append(record)
                    return c
        return None

    def reset_database(self):
        """Force reset to sample seed data."""
        self.demo_store.reset_to_seed()
        if not self.is_demo_mode:
            try:
                self.db.wholesalers.delete_many({})
                self.db.products.delete_many({})
                self.db.inventory.delete_many({})
                self.db.passbook.delete_many({})
                self.db.orders.delete_many({})
                self._ensure_seed_data_in_mongo()
            except Exception as e:
                logger.error("Error resetting Mongo DB: %s", e)
        return True


# Global database instance
db = DukaanSaathiDB()
