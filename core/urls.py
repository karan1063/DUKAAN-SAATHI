from django.urls import path
from . import views

urlpatterns = [
    # Status & Seed
    path("api/status", views.api_status, name="api_status"),
    path("api/seed/reset", views.api_reset_seed, name="api_reset_seed"),

    # Voice NLP Processing
    path("api/voice/process", views.api_voice_process, name="api_voice_process"),

    # Wholesalers & Summary
    path("api/wholesalers", views.api_wholesalers, name="api_wholesalers"),
    path("api/wholesalers/<str:wholesaler_id>", views.api_wholesaler_detail, name="api_wholesaler_detail"),
    path("api/wholesaler/summary", views.api_wholesaler_summary, name="api_wholesaler_summary"),

    # Products / Catalogue
    path("api/products", views.api_products, name="api_products"),
    path("api/products/create", views.api_create_product, name="api_create_product"),
    path("api/products/<str:product_id>", views.api_update_product, name="api_update_product"),
    path("api/products/<str:product_id>/delete", views.api_delete_product, name="api_delete_product"),

    # Orders & Tracking
    path("api/orders", views.api_orders, name="api_orders"),
    path("api/orders/create", views.api_create_order, name="api_create_order"),
    path("api/orders/<str:order_id>", views.api_order_detail, name="api_order_detail"),
    path("api/orders/<str:order_id>/status", views.api_update_order_status, name="api_update_order_status"),

    # Shop Inventory
    path("api/inventory", views.api_inventory, name="api_inventory"),
    path("api/inventory/<str:item_id>", views.api_update_inventory, name="api_update_inventory"),

    # Customer Passbook & Reminders
    path("api/passbook", views.api_passbook, name="api_passbook"),
    path("api/passbook/<str:customer_id>", views.api_passbook_detail, name="api_passbook_detail"),
    path("api/passbook/<str:customer_id>/payment", views.api_record_payment, name="api_record_payment"),
    path("api/passbook/<str:customer_id>/reminder", views.api_whatsapp_preview, name="api_whatsapp_preview"),

    # App Single Page Root
    path("", views.index_view, name="index"),
]
