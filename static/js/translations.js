/**
 * DukaanSaathi - Unified Bilingual Dictionary (Hindi & English)
 * Pure Devanagari Hindi for 'hi' and clean, standard English for 'en'.
 */

const translations = {
  hi: {
    // Brand & Top Navigation
    brand_name: "दुकानसाथी",
    brand_tagline: "बोलकर चलाएं अपनी दुकान",
    nav_home: "होम",
    nav_khata: "खाता बुक",
    nav_stock: "स्टॉक और एक्सपायरी",
    nav_wholesale: "थोक विक्रेता",
    nav_orders: "मेरे ऑर्डर",
    lang_toggle_btn: "English",
    store_profile_name: "जय दुर्गा किराना",
    dropdown_store_title: "जय दुर्गा किराना स्टोर",
    dropdown_store_sub: "राजेश गुप्ता • कड़कड़डूमा, दिल्ली",
    menu_reset_data: "डेमो डेटा रीसेट करें",
    menu_contrast: "हाई कंट्रास्ट मोड",
    menu_db_status: "डेटाबेस स्थिति",
    menu_logout: "लॉगआउट",

    // Voice Subtitle Bar
    voice_badge: "आवाज़",
    voice_greeting: "नमस्ते! खाता बुक, बुकिंग या स्टॉक बोलिए।",
    btn_stop: "रोकें",
    btn_replay: "दोबारा सुनें",

    // Hero Section
    hero_heading: "बोलकर चलाएं अपनी दुकान",
    hero_subtitle: "थोक सामान मंगाना हो, स्टॉक जांचना हो या ग्राहकों का उधार हिसाब—बस बोलकर पूरा करें।",
    hero_mic_caption: "बोलने के लिए माइक दबाएं",
    chips_prompt: "यह बोलकर देखें:",
    chip_1: "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो",
    chip_2: "खाता बुक दिखाओ",
    chip_3: "स्टॉक दिखाओ",
    chip_4: "बीकानेरवाला से 5 पैकेट रतलामी सेव मंगाओ",

    // Home Stat Cards
    stat_wholesalers: "आस-पास थोक विक्रेता",
    stat_pending_orders: "सक्रिय ऑर्डर (प्रगति पर)",
    stat_low_stock: "कम स्टॉक सामान अलर्ट",
    stat_expiring: "जल्द एक्सपायरी सामान",

    // Home Feeds
    home_khata_title: "आज का उधार व बकाया ग्राहक",
    home_khata_sub: "कुल बकाया उधार:",
    home_khata_view_all: "पूरा खाता खोलें ➔",
    home_stock_title: "दुकान स्टॉक व एक्सपायरी अलर्ट",
    home_stock_sub: "कम सामान और अगले महीने समाप्त होने वाली वस्तुएं",
    home_stock_view_all: "पूरा स्टॉक देखें ➔",
    home_orders_title: "हाल के थोक ऑर्डर",
    home_orders_sub: "सप्लायर को भेजे गए ऑर्डर्स की ताज़ा स्थिति",
    home_orders_view_all: "सभी ऑर्डर देखें ➔",

    // Page 1: Khata Book
    khata_page_title: "खाता बुक (उधार-जमा हिसाब)",
    khata_page_sub: "ग्राहकों का बकाया उधार देखें, भुगतान दर्ज करें और एक क्लिक में विनम्र व्हाट्सएप तकादा भेजें।",
    khata_stat_total: "कुल बकाया उधार",
    khata_stat_accounts: "कुल ग्राहक खाते",
    khata_stat_cleared: "चुकता खाते",
    th_customer_name: "ग्राहक का नाम",
    th_phone: "फोन नंबर",
    th_balance_due: "बकाया उधार",
    th_due_date: "अंतिम तारीख",
    th_items_crates: "सामान / क्रेट",
    th_actions: "कार्रवाई",
    btn_wa_reminder: "व्हाट्सएप तकादा",
    btn_record_payment: "पैसे जमा करें",
    status_cleared: "✓ चुकता",
    status_pending: "उधार बाकी",
    no_crates_borrowed: "कोई खाली सामान बकाया नहीं",
    due_prefix: "नियत",

    // Page 2: Stock & Expiry
    stock_page_title: "दुकान का सामान (स्टॉक और एक्सपायरी)",
    stock_page_sub: "ज़रूरत के अनुसार क्रमबद्ध: लाल = 7 दिन में एक्सपायर, नारंगी = कम स्टॉक, हरा = पर्याप्त।",
    search_stock_placeholder: "सामान का नाम खोजें (आटा, चीनी, तेल, दाल)...",
    filter_stock_all: "सभी सामान",
    filter_stock_low: "कम स्टॉक अलर्ट",
    filter_stock_exp: "जल्द एक्सपायरी",
    stock_available: "उपलब्ध स्टॉक",
    stock_cost_sell: "खरीद / बिक्री",
    stock_expiry: "एक्सपायरी तारीख",
    badge_exp_7_days: "7 दिन में एक्सपायर",
    badge_low_stock: "कम स्टॉक",
    badge_stock_ok: "स्टॉक पर्याप्त",
    lbl_supplier: "सप्लायर",
    lbl_batch: "बैच",
    btn_reorder_stock: "थोक ऑर्डर करें",

    // Page 3: Wholesalers & Delivery Hubs
    wholesale_page_title: "थोक सप्लायर व ऑनलाइन डिलीवरी हब",
    wholesale_page_sub: "आस-पास के 12 थोक विक्रेता, मिलें और 40 मिनट एक्सप्रेस फ़ूड डिलीवरी हब्स से थोक भाव में सामान मंगाएं।",
    search_wholesale_placeholder: "सप्लायर या सामान खोजें (रसगुल्ला, सेव, आटा, हल्दी)...",
    cat_all: "सभी सामान",
    cat_flour: "आटा व मैदा",
    cat_rice: "बासमती चावल",
    cat_pulses: "दालें",
    cat_oil: "तेल व देसी घी",
    cat_spices: "मसाले",
    cat_snacks: "नमकीन व मिठाई",
    cat_dairy: "डेयरी व दूध",
    cat_biscuits: "बिस्कुट व बेकरी",
    cat_veggies: "सब्जी मंडी (आलू-प्याज)",
    cat_fmcg: "साबुन व डिटर्जेंट",
    cat_drinks: "कोल्ड ड्रिंक्स व नूडल्स",
    lbl_distance: "दूरी",
    lbl_min_order: "न्यूनतम ऑर्डर",
    lbl_delivery: "डिलीवरी समय",
    btn_order_now: "ऑर्डर बुक करें",
    btn_call: "कॉल करें",
    btn_catalog: "कैटलॉग",
    km_distance: "km दूर",

    // Page 4: My Orders & Tracking
    orders_page_title: "मेरे थोक ऑर्डर व लाइव ट्रैकिंग",
    orders_page_sub: "थोक विक्रेताओं को दिए गए सभी ऑर्डर्स की डिलीवरी स्थिति और टाइमलाइन।",
    step_placed: "ऑर्डर हुआ",
    step_packed: "पैक हुआ",
    step_out_for_delivery: "रास्ते में",
    step_delivered: "डिलीवर हुआ",
    lbl_latest_update: "ताज़ा स्थिति",
    lbl_est_delivery: "अनुमानित डिलीवरी",
    lbl_total_amount: "कुल राशि",
    lbl_wholesaler: "थोक सप्लायर",
    status_order_confirmed: "ऑर्डर दर्ज हो चुका है",
    status_order_packed: "सामान पैक हो गया है",
    status_out_delivery: "रास्ते में है (डिलीवरी पार्टनर निकल चुका है)",
    status_delivered: "दुकान पर डिलीवर हो चुका है",

    // Common Buttons & Actions
    btn_refresh: "रिफ्रेश करें",
    btn_cancel: "रद्द करें",
    btn_close: "बंद करें",
    btn_save: "जमा करें",
    btn_send: "भेजें",

    // Popups & Modals
    // 1. Payment Modal
    modal_pay_title: "उधार पैसे जमा करें",
    lbl_pay_customer: "ग्राहक का नाम",
    lbl_pay_amount: "जमा राशि (₹)",
    lbl_pay_note: "विवरण (वैकल्पिक)",
    btn_save_payment: "जमा दर्ज करें",

    // 2. WhatsApp Modal
    modal_wa_title: "व्हाट्सएप तकादा संदेश",
    lbl_wa_customer: "ग्राहक",
    btn_send_whatsapp: "व्हाट्सएप पर भेजें",

    // 3. Database Info Modal
    modal_db_title: "डेटाबेस स्थिति",
    lbl_db_status: "स्थिति:",
    lbl_db_mode: "मोड:",
    lbl_db_name: "डेटाबेस नाम:",

    // 4. Catalog Modal
    modal_catalog_title: "थोक सामान की लिस्ट",
    btn_order_prod: "ऑर्डर",

    // 5. Voice Assistant Modal
    voice_modal_title: "दुकानसाथी वॉयस असिस्टेंट",
    voice_listening: "आपकी आवाज़ सुन रहे हैं... बोलिए!",
    voice_tap_again: "दोबारा बोलें",
    voice_sample_prompt: "बोलिए: 'हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो'...",
    voice_text_fallback_title: "माइक काम न करे तो यहाँ लिखकर भी भेज सकते हैं:",
    voice_text_placeholder: "जैसे: 5 बोरी आटा बुक करो, चीनी का स्टॉक बताओ...",
    voice_quick_chips_label: "या इनमें से 1-टैप करके ऑर्डर दें:",

    // Footer
    footer_desc: "भारत के छोटे किराना दुकानदारों को आवाज़ की शक्ति देकर डिजिटल बनाने का मंच।",
    footer_made_for: "किराना दुकानदारों के लिए समर्पित",
    footer_quick_links: "त्वरित लिंक",
    footer_features: "मुख्य सुविधाएं",
    footer_link_home: "होम डैशबोर्ड",
    footer_link_khata: "खाता बुक",
    footer_link_stock: "दुकान का स्टॉक",
    footer_link_wholesale: "थोक सप्लायर",
    footer_link_orders: "ऑर्डर ट्रैकिंग",
    footer_feat_1: "✓ आवाज़ से 1-टैप ऑर्डर बुकिंग",
    footer_feat_2: "✓ ग्राहक उधार व व्हाट्सएप तकादा",
    footer_feat_3: "✓ 7 दिन में एक्सपायरी चेतावनी",
    footer_feat_4: "✓ 12 थोक मंडी व ऑनलाइन फ़ूड हब",
    footer_copyright: "© 2026 DukaanSaathi • सभी अधिकार सुरक्षित।",
    footer_tagline: "DukaanSaathi: बोलकर चलाएं अपनी दुकान",
    view_full_khata: "पूरा खाता खोलें ➔",
    view_full_stock: "पूरा स्टॉक देखें ➔",
    view_all_orders: "सभी ऑर्डर देखें ➔",

    // Toast & State Notifications
    toast_payment_success: "भुगतान सफलतापूर्वक दर्ज किया गया!",
    toast_wa_opened: "व्हाट्सएप संदेश खोला गया!",
    toast_reset_success: "डेमो डेटा सफलतापूर्वक रीसेट किया गया!",
    toast_order_placed: "ऑर्डर सफलतापूर्वक भेजा गया!",
    empty_items: "कोई सामान नहीं मिला।",
    empty_orders: "अभी तक कोई ऑर्डर नहीं है।",
    empty_khata: "कोई ग्राहक खाता नहीं मिला।",
    empty_all_cleared: "सभी ग्राहकों का हिसाब चुकता है!",
    voice_replay_error: "सुनाने के लिए कोई संदेश नहीं है।"
  },

  en: {
    // Brand & Top Navigation
    brand_name: "DukaanSaathi",
    brand_tagline: "Run Your Kirana Store by Voice",
    nav_home: "Home",
    nav_khata: "Khata Book",
    nav_stock: "Stock & Expiry",
    nav_wholesale: "Wholesalers",
    nav_orders: "My Orders",
    lang_toggle_btn: "हिन्दी",
    store_profile_name: "Jai Durga Kirana",
    dropdown_store_title: "Jai Durga Kirana Store",
    dropdown_store_sub: "Rajesh Gupta • Karkardooma, Delhi",
    menu_reset_data: "Reset Demo Data",
    menu_contrast: "High Contrast Mode",
    menu_db_status: "Database Status",
    menu_logout: "Logout",

    // Voice Subtitle Bar
    voice_badge: "VOICE",
    voice_greeting: "Hello! Speak Khata book, order booking, or stock.",
    btn_stop: "Stop",
    btn_replay: "Replay",

    // Hero Section
    hero_heading: "Run Your Kirana Store by Voice",
    hero_subtitle: "Order wholesale supplies, check expiry alerts, and track customer balances—all powered by voice.",
    hero_mic_caption: "Click mic to speak",
    chips_prompt: "Try saying:",
    chip_1: "Order 2 tins of rasgulla from Haldiram",
    chip_2: "Show khata book",
    chip_3: "Show inventory stock",
    chip_4: "Order 5 packets ratlami sev from Bikanervala",

    // Home Stat Cards
    stat_wholesalers: "Nearby Wholesalers",
    stat_pending_orders: "Active Orders",
    stat_low_stock: "Low Stock Items",
    stat_expiring: "Expiring Soon",

    // Home Feeds
    home_khata_title: "Customer Khata & Pending Dues",
    home_khata_sub: "Total Balance Due:",
    home_khata_view_all: "Open Full Khata ➔",
    home_stock_title: "Shop Stock & Expiry Alerts",
    home_stock_sub: "Low stock items and upcoming shelf expirations",
    home_stock_view_all: "View Full Stock ➔",
    home_orders_title: "Recent Wholesale Orders",
    home_orders_sub: "Live delivery status of orders placed to suppliers",
    home_orders_view_all: "View All Orders ➔",

    // Page 1: Khata Book
    khata_page_title: "Khata Book (Customer Balance)",
    khata_page_sub: "Track customer credit, record payments, and send polite WhatsApp reminders in 1 click.",
    khata_stat_total: "Total Balance Due",
    khata_stat_accounts: "Total Accounts",
    khata_stat_cleared: "Cleared Accounts",
    th_customer_name: "Customer Name",
    th_phone: "Phone",
    th_balance_due: "Balance Due",
    th_due_date: "Due Date",
    th_items_crates: "Items / Crates",
    th_actions: "Actions",
    btn_wa_reminder: "WhatsApp Reminder",
    btn_record_payment: "Record Payment",
    status_cleared: "✓ Cleared",
    status_pending: "Balance Due",
    no_crates_borrowed: "No borrowed crates/items",
    due_prefix: "Due",

    // Page 2: Stock & Expiry
    stock_page_title: "Shop Inventory (Stock & Expiry)",
    stock_page_sub: "Sorted by urgency: Red = expires in 7 days, Orange = low stock, Green = OK.",
    search_stock_placeholder: "Search items (flour, sugar, oil, pulses)...",
    filter_stock_all: "All Items",
    filter_stock_low: "Low Stock Alert",
    filter_stock_exp: "Expiring Soon",
    stock_available: "Available Stock",
    stock_cost_sell: "Cost / Sell",
    stock_expiry: "Expiry Date",
    badge_exp_7_days: "Expires in 7 Days",
    badge_low_stock: "Low Stock",
    badge_stock_ok: "Stock OK",
    lbl_supplier: "Supplier",
    lbl_batch: "Batch",
    btn_reorder_stock: "Order Wholesale",

    // Page 3: Wholesalers & Delivery Hubs
    wholesale_page_title: "Wholesale Suppliers & Delivery Hubs",
    wholesale_page_sub: "Nearby 12 wholesale mandis, flour mills and express food delivery hubs at wholesale prices.",
    search_wholesale_placeholder: "Search supplier or product (rasgulla, sev, atta, spices)...",
    cat_all: "All Supplies",
    cat_flour: "Flour & Grains",
    cat_rice: "Basmati Rice",
    cat_pulses: "Pulses & Dal",
    cat_oil: "Oils & Pure Ghee",
    cat_spices: "Spices & Masala",
    cat_snacks: "Sweets & Namkeen",
    cat_dairy: "Dairy & Milk",
    cat_biscuits: "Biscuits & Bakery",
    cat_veggies: "Vegetable Mandi (Potatoes & Onions)",
    cat_fmcg: "Soaps & Detergents",
    cat_drinks: "Cold Drinks & Noodles",
    lbl_distance: "Distance",
    lbl_min_order: "Min Order",
    lbl_delivery: "Delivery",
    btn_order_now: "Order Now",
    btn_call: "Call",
    btn_catalog: "Catalog",
    km_distance: "km away",

    // Page 4: My Orders & Tracking
    orders_page_title: "My Wholesale Orders & Tracking",
    orders_page_sub: "Live tracking timeline of all wholesale supplies placed to suppliers.",
    step_placed: "Placed",
    step_packed: "Packed",
    step_out_for_delivery: "Out for Delivery",
    step_delivered: "Delivered",
    lbl_latest_update: "Latest Update",
    lbl_est_delivery: "Est. Delivery",
    lbl_total_amount: "Total Amount",
    lbl_wholesaler: "Wholesaler",
    status_order_confirmed: "Order confirmed with wholesaler",
    status_order_packed: "Order packed and ready",
    status_out_delivery: "Out for delivery with delivery partner",
    status_delivered: "Delivered to your store",

    // Common Buttons & Actions
    btn_refresh: "Refresh",
    btn_cancel: "Cancel",
    btn_close: "Close",
    btn_save: "Save",
    btn_send: "Send",

    // Popups & Modals
    // 1. Payment Modal
    modal_pay_title: "Record Customer Payment",
    lbl_pay_customer: "Customer Name",
    lbl_pay_amount: "Payment Amount (₹)",
    lbl_pay_note: "Note (Optional)",
    btn_save_payment: "Record Payment",

    // 2. WhatsApp Modal
    modal_wa_title: "WhatsApp Reminder Preview",
    lbl_wa_customer: "Customer",
    btn_send_whatsapp: "Send on WhatsApp",

    // 3. Database Info Modal
    modal_db_title: "Database Status",
    lbl_db_status: "Status:",
    lbl_db_mode: "Mode:",
    lbl_db_name: "Database Name:",

    // 4. Catalog Modal
    modal_catalog_title: "Wholesale Product Catalog",
    btn_order_prod: "Order",

    // 5. Voice Assistant Modal
    voice_modal_title: "DukaanSaathi Voice Assistant",
    voice_listening: "Listening to your voice... Speak now!",
    voice_tap_again: "Tap to Speak Again",
    voice_sample_prompt: "Say: 'Order 2 tins of rasgulla from Haldiram'...",
    voice_text_fallback_title: "If mic is not working, you can type your order:",
    voice_text_placeholder: "E.g.: Order 5 bags of atta, check sugar stock...",
    voice_quick_chips_label: "Or 1-Tap to order instantly:",

    // Footer
    footer_desc: "Empowering small Indian kirana shopkeepers with seamless voice-first digital commerce.",
    footer_made_for: "Made for kirana shopkeepers",
    footer_quick_links: "Quick Links",
    footer_features: "Key Features",
    footer_link_home: "Home Dashboard",
    footer_link_khata: "Khata Book",
    footer_link_stock: "Shop Stock",
    footer_link_wholesale: "Wholesale Suppliers",
    footer_link_orders: "Order Tracking",
    footer_feat_1: "✓ 1-Tap Voice Order Booking",
    footer_feat_2: "✓ Customer Khata & WhatsApp Reminders",
    footer_feat_3: "✓ 7-Day Expiry & Low Stock Alerts",
    footer_feat_4: "✓ 12 Wholesale Mandis & Online Delivery Hubs",
    footer_copyright: "© 2026 DukaanSaathi • All Rights Reserved.",
    footer_tagline: "DukaanSaathi: Bolkar chalayein apni dukaan",
    view_full_khata: "Open Full Khata ➔",
    view_full_stock: "View Full Stock ➔",
    view_all_orders: "View All Orders ➔",

    // Toast & State Notifications
    toast_payment_success: "Payment recorded successfully!",
    toast_wa_opened: "WhatsApp reminder opened!",
    toast_reset_success: "Demo data reset successfully!",
    toast_order_placed: "Order placed successfully!",
    empty_items: "No items found.",
    empty_orders: "No orders placed yet.",
    empty_khata: "No customer accounts found.",
    empty_all_cleared: "All customer accounts are clear!",
    voice_replay_error: "No previous message to replay."
  }
};
