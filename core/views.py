"""
REST API Views and Page Handlers for DukaanSaathi.
Handles Wholesalers, Catalog, Orders, Inventory, Passbook, Voice NLP, and Demo State.
"""

import json
from django.shortcuts import render
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from .db import db
from .nlp import parse_voice_command

def index_view(request):
    """Serves the single-page application."""
    status = db.get_status()
    return render(request, "index.html", {
        "db_status": status
    })

# ================= STATUS & SYSTEM =================
def api_status(request):
    """Returns database connection status and collection statistics."""
    return JsonResponse(db.get_status())

@csrf_exempt
@require_http_methods(["POST"])
def api_reset_seed(request):
    """Resets the database or demo data store to fresh seed data."""
    success = db.reset_database()
    return JsonResponse({"success": success, "status": db.get_status()})

# ================= VOICE NLP =================
@csrf_exempt
@require_http_methods(["POST"])
def api_voice_process(request):
    """Processes spoken or typed voice transcript and maps to actions."""
    try:
        data = json.loads(request.body)
        transcript = data.get("transcript", "").strip()
        language = data.get("language", "auto")
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    parsed = parse_voice_command(transcript, db, current_language=language)
    return JsonResponse(parsed)

# ================= WHOLESALERS =================
def api_wholesalers(request):
    """Lists wholesalers with optional search query and supplier_type filter."""
    query = request.GET.get("q", None)
    supplier_type = request.GET.get("type", None)
    wholesalers = db.get_wholesalers(query=query, supplier_type=supplier_type)
    return JsonResponse({"wholesalers": wholesalers, "count": len(wholesalers)})

def api_wholesaler_detail(request, wholesaler_id):
    """Returns detail of a specific wholesaler."""
    w = db.get_wholesaler(wholesaler_id)
    if not w:
        return JsonResponse({"error": "Wholesaler not found"}, status=404)
    products = db.get_products(wholesaler_id=wholesaler_id)
    return JsonResponse({"wholesaler": w, "products": products})

def api_wholesaler_summary(request):
    """Provides sales, revenue, and order metrics for the wholesaler dashboard."""
    wholesaler_id = request.GET.get("wholesaler_id", "wholesaler_sharma")
    orders = db.get_orders(wholesaler_id=wholesaler_id)
    products = db.get_products(wholesaler_id=wholesaler_id)

    total_revenue = sum(o.get("total_amount", 0) for o in orders if o.get("status") in ["accepted", "out_for_delivery", "delivered"])
    pending_orders = [o for o in orders if o.get("status") == "pending"]
    active_orders = [o for o in orders if o.get("status") in ["accepted", "out_for_delivery"]]
    completed_orders = [o for o in orders if o.get("status") == "delivered"]

    return JsonResponse({
        "wholesaler_id": wholesaler_id,
        "total_revenue": total_revenue,
        "total_orders": len(orders),
        "pending_count": len(pending_orders),
        "active_count": len(active_orders),
        "completed_count": len(completed_orders),
        "catalogue_count": len(products),
        "recent_orders": orders[:5]
    })

# ================= PRODUCTS / CATALOGUE =================
def api_products(request):
    """Lists catalogue products with filters."""
    wholesaler_id = request.GET.get("wholesaler_id", None)
    category = request.GET.get("category", None)
    query = request.GET.get("q", None)

    products = db.get_products(wholesaler_id=wholesaler_id, category=category, query=query)
    return JsonResponse({"products": products, "count": len(products)})

@csrf_exempt
@require_http_methods(["POST"])
def api_create_product(request):
    """Wholesaler adds a new product to catalogue."""
    try:
        data = json.loads(request.body)
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    # Server-side validation
    required_fields = ["name_hinglish", "name_hindi", "wholesaler_id", "price_per_unit", "min_order_qty"]
    for f in required_fields:
        if f not in data or data[f] is None:
            return JsonResponse({"error": f"Missing required field: {f}"}, status=400)

    try:
        data["price_per_unit"] = float(data["price_per_unit"])
        data["min_order_qty"] = int(data["min_order_qty"])
        data["stock_available"] = int(data.get("stock_available", 50))
        data["mrp"] = float(data.get("mrp", data["price_per_unit"] * 1.15))
        data["in_stock"] = data["stock_available"] > 0
    except ValueError:
        return JsonResponse({"error": "Invalid numeric format for price, qty or stock"}, status=400)

    product = db.create_product(data)
    return JsonResponse({"success": True, "product": product}, status=201)

@csrf_exempt
@require_http_methods(["PUT", "PATCH"])
def api_update_product(request, product_id):
    """Wholesaler updates product details."""
    try:
        data = json.loads(request.body)
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    product = db.update_product(product_id, data)
    if not product:
        return JsonResponse({"error": "Product not found"}, status=404)
    return JsonResponse({"success": True, "product": product})

@csrf_exempt
@require_http_methods(["DELETE"])
def api_delete_product(request, product_id):
    """Wholesaler removes a product from catalogue."""
    deleted = db.delete_product(product_id)
    if not deleted:
        return JsonResponse({"error": "Product not found"}, status=404)
    return JsonResponse({"success": True})

# ================= ORDERS =================
def api_orders(request):
    """Lists orders with optional filters by wholesaler or status."""
    wholesaler_id = request.GET.get("wholesaler_id", None)
    status = request.GET.get("status", None)
    orders = db.get_orders(wholesaler_id=wholesaler_id, status=status)
    return JsonResponse({"orders": orders, "count": len(orders)})

def api_order_detail(request, order_id):
    order = db.get_order(order_id)
    if not order:
        return JsonResponse({"error": "Order not found"}, status=404)
    return JsonResponse({"order": order})

@csrf_exempt
@require_http_methods(["POST"])
def api_create_order(request):
    """Places a new order from Kirana to Wholesaler with server-side validation."""
    try:
        data = json.loads(request.body)
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    # Validate wholesaler
    wholesaler_id = data.get("wholesaler_id")
    if not wholesaler_id:
        return JsonResponse({"error": "wholesaler_id is required"}, status=400)

    wholesaler = db.get_wholesaler(wholesaler_id)
    if not wholesaler:
        return JsonResponse({"error": "Invalid wholesaler_id"}, status=400)

    items = data.get("items", [])
    if not items or not isinstance(items, list):
        return JsonResponse({"error": "At least one item is required in order"}, status=400)

    # Server-side validation of items, prices, and MOQs
    validated_items = []
    subtotal = 0

    for item in items:
        prod_id = item.get("product_id")
        qty = int(item.get("quantity", 0))
        if qty <= 0:
            return JsonResponse({"error": f"Quantity must be greater than 0 for product {prod_id}"}, status=400)

        product = db.get_product(prod_id)
        if not product:
            return JsonResponse({"error": f"Product not found: {prod_id}"}, status=404)

        min_moq = product.get("min_order_qty", 1)
        if qty < min_moq:
            return JsonResponse({
                "error": f"Minimum order quantity for '{product.get('name_hinglish')}' is {min_moq}. You ordered {qty}."
            }, status=400)

        unit_price = float(product.get("price_per_unit", item.get("unit_price", 0)))
        item_total = unit_price * qty
        subtotal += item_total

        validated_items.append({
            "product_id": prod_id,
            "name_hinglish": product.get("name_hinglish"),
            "name_hindi": product.get("name_hindi"),
            "quantity": qty,
            "unit_hinglish": product.get("unit_hinglish", "units"),
            "unit_hindi": product.get("unit_hindi", "इकाई"),
            "unit_price": unit_price,
            "total_price": item_total
        })

    order_payload = {
        "wholesaler_id": wholesaler_id,
        "wholesaler_name": wholesaler.get("name"),
        "wholesaler_name_hindi": wholesaler.get("name_hindi"),
        "wholesaler_name_hinglish": wholesaler.get("name_hinglish"),
        "kirana_name": data.get("kirana_name", "Jai Durga Kirana Store"),
        "kirana_phone": data.get("kirana_phone", "+91 90000 00001"),
        "kirana_address": data.get("kirana_address", "Shop 12, Main Market, Karkardooma"),
        "items": validated_items,
        "subtotal": subtotal,
        "delivery_fee": 0,
        "total_amount": subtotal,
        "status": "pending",
        "payment_method": data.get("payment_method", "Pay on Delivery (Cash/UPI)"),
        "estimated_delivery": wholesaler.get("delivery_estimate", "Same Day (2-4 hrs)"),
        "estimated_delivery_hindi": wholesaler.get("delivery_estimate_hindi", "आज ही"),
        "estimated_delivery_hinglish": wholesaler.get("delivery_estimate_hinglish", "Same Day"),
        "created_via": data.get("created_via", "voice")
    }

    created_order = db.create_order(order_payload)
    return JsonResponse({"success": True, "order": created_order}, status=201)

@csrf_exempt
@require_http_methods(["PATCH", "POST"])
def api_update_order_status(request, order_id):
    """Wholesaler accepts, rejects, or dispatches order."""
    try:
        data = json.loads(request.body)
        new_status = data.get("status")
        note = data.get("note", None)
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    valid_statuses = ["pending", "accepted", "rejected", "out_for_delivery", "delivered", "cancelled"]
    if new_status not in valid_statuses:
        return JsonResponse({"error": f"Invalid status. Must be one of {valid_statuses}"}, status=400)

    updated_order = db.update_order_status(order_id, new_status, note=note)
    if not updated_order:
        return JsonResponse({"error": "Order not found"}, status=404)
    return JsonResponse({"success": True, "order": updated_order})

# ================= INVENTORY =================
def api_inventory(request):
    """Lists shop inventory with optional low_stock or expiring_soon filter."""
    filter_type = request.GET.get("filter", None)
    query = request.GET.get("q", None)

    items = db.get_inventory(filter_type=filter_type, query=query)
    low_stock_count = sum(1 for i in items if i.get("is_low_stock"))
    expiring_count = sum(1 for i in items if i.get("is_expiring_soon"))

    return JsonResponse({
        "items": items,
        "count": len(items),
        "low_stock_count": low_stock_count,
        "expiring_soon_count": expiring_count
    })

@csrf_exempt
@require_http_methods(["PATCH", "POST"])
def api_update_inventory(request, item_id):
    """Updates inventory stock level."""
    try:
        data = json.loads(request.body)
        new_stock = data.get("current_stock")
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    if new_stock is None:
        return JsonResponse({"error": "current_stock is required"}, status=400)

    updated_item = db.update_inventory_stock(item_id, new_stock)
    if not updated_item:
        return JsonResponse({"error": "Inventory item not found"}, status=404)
    return JsonResponse({"success": True, "item": updated_item})

# ================= PASSBOOK & REMINDERS =================
def api_passbook(request):
    """Lists customer passbook / udhaar accounts."""
    query = request.GET.get("q", None)
    customers = db.get_passbook(query=query)
    total_udhaar = sum(c.get("udhaar_balance", 0) for c in customers)
    return JsonResponse({
        "customers": customers,
        "count": len(customers),
        "total_udhaar_outstanding": total_udhaar
    })

def api_passbook_detail(request, customer_id):
    """Gets single customer passbook details."""
    entry = db.get_passbook_entry(customer_id)
    if not entry:
        return JsonResponse({"error": "Customer not found"}, status=404)
    return JsonResponse({"customer": entry})

@csrf_exempt
@require_http_methods(["POST"])
def api_record_payment(request, customer_id):
    """Records payment / return towards customer's udhaar."""
    try:
        data = json.loads(request.body)
        amount = float(data.get("amount", 0))
        note = data.get("note", "Payment received")
        method = data.get("method", "Cash")
    except Exception:
        return HttpResponseBadRequest("Invalid JSON body")

    if amount <= 0:
        return JsonResponse({"error": "Amount must be greater than zero"}, status=400)

    updated_entry = db.record_passbook_payment(customer_id, amount, note=note, method=method)
    if not updated_entry:
        return JsonResponse({"error": "Customer not found"}, status=404)
    return JsonResponse({"success": True, "customer": updated_entry})

def api_whatsapp_preview(request, customer_id):
    """Returns preview of WhatsApp reminder text (Hindi + Hinglish)."""
    entry = db.get_passbook_entry(customer_id)
    if not entry:
        return JsonResponse({"error": "Customer not found"}, status=404)

    balance = entry.get("udhaar_balance", 0)
    template = entry.get("whatsapp_reminder_template", {})
    msg_en = template.get("message_hinglish", f"Namaste {entry['customer_name']} ji, aapka ₹{balance} udhaar baaki hai.").format(balance=balance)
    msg_hi = template.get("message_hindi", f"नमस्ते {entry['customer_name_hindi']} जी, आपका ₹{balance} उधार बाकी है।").format(balance=balance)

    return JsonResponse({
        "customer_id": entry["id"],
        "customer_name": entry["customer_name"],
        "customer_name_hindi": entry.get("customer_name_hindi"),
        "phone": entry["phone"],
        "balance": balance,
        "message_hinglish": msg_en,
        "message_hindi": msg_hi,
        "is_simulated": True,
        "notice": "WhatsApp API is in Demo Mode. Clicking 'Send' will open WhatsApp Web preview or simulate the sent state with confirmation."
    })
