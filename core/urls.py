from django.urls import path, re_path
from . import views

urlpatterns = [
    # Status & Seed
    re_path(r"^api/status/?$", views.api_status, name="api_status"),
    re_path(r"^api/seed/reset/?$", views.api_reset_seed, name="api_reset_seed"),

    # Voice NLP Processing
    re_path(r"^api/voice/process/?$", views.api_voice_process, name="api_voice_process"),

    # Wholesalers & Summary
    re_path(r"^api/wholesalers/?$", views.api_wholesalers, name="api_wholesalers"),
    re_path(r"^api/wholesalers/(?P<wholesaler_id>[^/]+)/?$", views.api_wholesaler_detail, name="api_wholesaler_detail"),
    re_path(r"^api/wholesaler/summary/?$", views.api_wholesaler_summary, name="api_wholesaler_summary"),

    # Products / Catalogue
    re_path(r"^api/products/?$", views.api_products, name="api_products"),
    re_path(r"^api/products/create/?$", views.api_create_product, name="api_create_product"),
    re_path(r"^api/products/(?P<product_id>[^/]+)/?$", views.api_update_product, name="api_update_product"),
    re_path(r"^api/products/(?P<product_id>[^/]+)/delete/?$", views.api_delete_product, name="api_delete_product"),

    # Orders & Tracking
    re_path(r"^api/orders/?$", views.api_orders, name="api_orders"),
    re_path(r"^api/orders/create/?$", views.api_create_order, name="api_create_order"),
    re_path(r"^api/orders/(?P<order_id>[^/]+)/?$", views.api_order_detail, name="api_order_detail"),
    re_path(r"^api/orders/(?P<order_id>[^/]+)/status/?$", views.api_update_order_status, name="api_update_order_status"),

    # Shop Inventory
    re_path(r"^api/inventory/?$", views.api_inventory, name="api_inventory"),
    re_path(r"^api/inventory/(?P<item_id>[^/]+)/?$", views.api_update_inventory, name="api_update_inventory"),

    # Customer Passbook & Reminders
    re_path(r"^api/passbook/?$", views.api_passbook, name="api_passbook"),
    re_path(r"^api/passbook/(?P<customer_id>[^/]+)/?$", views.api_passbook_detail, name="api_passbook_detail"),
    re_path(r"^api/passbook/(?P<customer_id>[^/]+)/payment/?$", views.api_record_payment, name="api_record_payment"),
    re_path(r"^api/passbook/(?P<customer_id>[^/]+)/reminder/?$", views.api_whatsapp_preview, name="api_whatsapp_preview"),

    # App Single Page Root
    path("", views.index_view, name="index"),
]
