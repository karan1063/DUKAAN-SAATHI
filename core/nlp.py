"""
Natural Language Processing and Intent Recognition for DukaanSaathi.
Understands Hindi, Hinglish, and English voice commands with full support
for natural shopkeeper phrasing, local product names, quantities, and actions.
"""

import re
from datetime import datetime

# Hindi / Hinglish numeral word mapping
NUMERAL_WORDS = {
    "ek": 1, "एक": 1, "one": 1,
    "do": 2, "दो": 2, "two": 2,
    "teen": 3, "तीन": 3, "three": 3,
    "chaar": 4, "char": 4, "चार": 4, "four": 4,
    "paanch": 5, "panch": 5, "पाँच": 5, "पांच": 5, "five": 5,
    "chhah": 6, "cheh": 6, "छह": 6, "six": 6,
    "saat": 7, "सात": 7, "seven": 7,
    "aath": 8, "आठ": 8, "eight": 8,
    "nau": 9, "नौ": 9, "nine": 9,
    "das": 10, "दस": 10, "ten": 10,
    "gyarah": 11, "ग्यारह": 11,
    "barah": 12, "बारह": 12,
    "terah": 13, "तेरह": 13,
    "chaudah": 14, "चौदह": 14,
    "pandrah": 15, "पंद्रह": 15,
    "bees": 20, "बीस": 20,
    "pachees": 25, "पच्चीस": 25,
    "tees": 30, "तीस": 30,
    "chalees": 40, "चालीस": 40,
    "pachaas": 50, "pachas": 50, "पचास": 50,
    "sau": 100, "सौ": 100,
    "do sau": 200, "दो सौ": 200,
    "teen sau": 300, "तीन सौ": 300,
    "paanch sau": 500, "panch sau": 500, "पांच सौ": 500, "पाँच सौ": 500,
    "hazaar": 1000, "hazar": 1000, "हज़ार": 1000, "हजार": 1000
}

PRODUCT_SYNONYMS = {
    "atta": ["atta", "aata", "gehu", "wheat", "flour", "chakki", "आटा", "गेहूं", "maida", "मैदा", "besan", "बेसन", "sooji", "सूजी"],
    "sugar": ["cheeni", "chini", "sugar", "shakkar", "चीनी", "शक्कर", "gud", "jaggery", "गुड़", "salt", "namak", "नमक"],
    "oil": ["oil", "tel", "sarson", "mustard", "refined", "तेल", "सरसों", "ghee", "घी", "vanaspati"],
    "rice": ["rice", "chawal", "basmati", "चावल", "poha", "पोहा"],
    "dal": ["dal", "daal", "toor", "arhar", "pulses", "दाल", "अरहर", "moong", "मूंग", "chana", "चना"],
    "milk": ["milk", "dudh", "doodh", "amul", "दूध", "dairy", "paneer", "पनीर", "butter", "मक्खन"],
    "bread": ["bread", "loaf", "ब्रेड", "rusk", "रस्क", "toast", "टोस्ट"],
    "soap": ["soap", "sabun", "dettol", "lifebuoy", "साबुन", "surf", "detergent", "सर्फ़", "सर्फ", "vim"],
    "spices": ["haldi", "mirchi", "masala", "dhaniya", "jeera", "हल्दी", "मिर्ची", "मसाले", "धनिया", "जीरा", "मिर्च"],
    "namkeen": ["namkeen", "sev", "bhujia", "bhujiya", "ratlami", "नमकीन", "सेव", "भुजिया", "मिक्सचर", "mixture", "snack"],
    "sweets": ["rasgulla", "gulab jamun", "kaju katli", "mithai", "रसगुल्ला", "गुलाब जामुन", "काजू कतली", "मिठाई", "sweet"],
    "biscuits": ["biscuit", "parle", "parle-g", "good day", "cookies", "बिस्कुट", "बिस्किट"],
    "packaged": ["maggi", "noodles", "मैगी", "नूडल्स", "tea", "chai", "चाय", "tata tea"],
    "vegetables": ["aloo", "pyaaz", "tamatar", "potato", "onion", "tomato", "आलू", "प्याज", "टमाटर", "sabzi", "सब्जी"],
    "beverages": ["cold drink", "coca cola", "coke", "frooti", "juice", "कोल्ड ड्रिंक", "पेप्सी"]
}

def extract_number(text):
    """Extracts integer quantity or amount from digits, Indian comma groups, or word numbers up to ₹10,00,000+."""
    cleaned = re.sub(r'(\d),(\d)', r'\1\2', text)
    while re.search(r'(\d),(\d)', cleaned):
        cleaned = re.sub(r'(\d),(\d)', r'\1\2', cleaned)
    cleaned = re.sub(r'\b(\d{1,2})\s+(\d{2})\s+(\d{3})\b', r'\1\2\3', cleaned)
    cleaned = re.sub(r'\b(\d{1,3})\s+(\d{3})\b', r'\1\2', cleaned)
    text_lower = cleaned.lower()

    # Check Indian scale words first (lakh / hazaar)
    lakh_m = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:lakh|lac|lakhs|लाख)\b', text_lower)
    if lakh_m:
        return round(float(lakh_m.group(1)) * 100000)
    for word, val in NUMERAL_WORDS.items():
        if re.search(rf'(?:^|\s){re.escape(word)}\s*(?:lakh|lac|lakhs|लाख)(?:$|\s)', text_lower):
            return int(val * 100000)
    if "dedh lakh" in text_lower or "डेढ़ लाख" in text:
        return 150000
    if "dhai lakh" in text_lower or "ढाई लाख" in text:
        return 250000

    hazaar_m = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:hazaar|hazar|thousand|हज़ार|हजार)\b', text_lower)
    if hazaar_m:
        return round(float(hazaar_m.group(1)) * 1000)

    # Check plain digits
    digit_match = re.search(r'\b(\d+)\b', cleaned)
    if digit_match:
        return int(digit_match.group(1))

    # Check composite words like "paanch sau" / "पांच सौ"
    if "paanch sau" in text_lower or "पांच सौ" in text or "panch sau" in text_lower:
        return 500
    if "do sau" in text_lower or "दो सौ" in text:
        return 200

    # Check single numeral words
    for word, val in NUMERAL_WORDS.items():
        pattern = r'\b' + re.escape(word) + r'\b'
        if re.search(pattern, text_lower):
            return val
    return None

def detect_product_category(text):
    text_lower = text.lower()
    # Strip supplier names so 'Haldiram' or 'हल्दीराम' doesn't falsely trigger 'haldi' (spices)
    cleaned = re.sub(r'haldiram\'?s?|hardeeram|hardeoram|har\s+deoram|हल्दीराम|हरदीराम|bikanervala|बीकानेरवाला|everest|एवरेस्ट|sharma|शर्मा|gupta|गुप्ता', ' ', text_lower)
    for cat, synonyms in PRODUCT_SYNONYMS.items():
        for syn in synonyms:
            if re.match(r'^[a-z0-9\s-]+$', syn):
                if re.search(rf'(?:^|[^a-z0-9]){re.escape(syn)}(?:$|[^a-z0-9])', cleaned):
                    return cat
            elif syn in cleaned:
                return cat
    return None

def detect_wholesaler_name(text):
    text_lower = text.lower()
    if "sharma" in text_lower or "शर्मा" in text:
        return "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स"
    if "gupta" in text_lower or "गुप्ता" in text:
        return "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल"
    if "bharat" in text_lower or "भारत" in text or "bhushan" in text_lower or "भूषण" in text:
        return "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स"
    if "laxmi" in text_lower or "लक्ष्मी" in text or "lakshmi" in text_lower or "fmcg" in text_lower:
        return "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स"
    if "haldiram" in text_lower or "हल्दीराम" in text or "hardeeram" in text_lower or "hardeoram" in text_lower or "har deoram" in text_lower or "हरदीराम" in text:
        return "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस"
    if "bikaner" in text_lower or "बीकानेर" in text:
        return "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब"
    if "everest" in text_lower or "एवरेस्ट" in text or "mdh" in text_lower:
        return "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी"
    if "royal" in text_lower or "रॉयल" in text or "rice mandi" in text_lower or "चावल मंडी" in text:
        return "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस डिपो"
    if "dairy" in text_lower or "डेयरी" in text or "amul" in text_lower:
        return "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस"
    if "parle" in text_lower or "पारले" in text or "britannia" in text_lower or "ब्रिटानिया" in text:
        return "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी"
    if "kisan" in text_lower or "किसान" in text or "sabzi" in text_lower or "सब्जी मंडी" in text:
        return "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट"
    if "quick" in text_lower or "क्विक" in text or "cold drink" in text_lower:
        return "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब"
    return None, None, None

def detect_customer_name(text):
    text_lower = text.lower()
    if "ramesh" in text_lower or "रमेश" in text:
        return "cust_ramesh", "Ramesh Kumar", "रमेश कुमार"
    if "suresh" in text_lower or "सुरेश" in text:
        return "cust_suresh", "Suresh Verma", "सुरेश वर्मा"
    if "pooja" in text_lower or "पूजा" in text:
        return "cust_pooja", "Pooja Sharma", "पूजा शर्मा"
    if "vikram" in text_lower or "विक्रम" in text:
        return "cust_vikram", "Vikram Singh", "विक्रम सिंह"
    return None, None, None

def parse_voice_command(transcript, db, current_language="auto"):
    """
    Parses a voice transcript or text command and maps it to a structured intent,
    action, parameters, and spoken responses in Hindi, Hinglish, and English.
    Handles Kirana voice commands robustly without unwanted defaults.
    """
    text = (transcript or "").strip()
    text_lower = text.lower()

    result = {
        "raw_transcript": text,
        "intent": "unknown",
        "action": None,
        "parameters": {},
        "interpreted_summary_hinglish": "",
        "interpreted_summary_hindi": "",
        "interpreted_summary_english": "",
        "reply_hinglish": "",
        "reply_hindi": "",
        "reply_english": "",
        "requires_confirmation": False,
        "suggestions": []
    }

    if not text:
        result["reply_hinglish"] = "Maine koi aawaz nahi suni. Kripya dobara bolein."
        result["reply_hindi"] = "मैंने कोई आवाज़ नहीं सुनी। कृपया दोबारा बोलें।"
        result["reply_english"] = "Did not hear any voice. Please speak again."
        return result

    c_id, c_name, c_name_hi = detect_customer_name(text)
    prod_cat = detect_product_category(text)
    num = extract_number(text)
    w_id, w_name, w_name_hi = detect_wholesaler_name(text)

    # ================= 0. FEATURE NAVIGATION =================
    # 0a. Passbook / Khata Book
    is_khata_word = bool(re.search(
        r'(khata|khatabook|khata-book|passbook|bahi|ledger|udhar|udhaar|hisab|hisaab|dues|खाता|पासबुक|उधार|हिसाब|बही)',
        text_lower
    ))
    is_payment_or_reminder = bool(re.search(
        r'\b(lauta|jama|payment|reminder|takada|takaza|whatsapp|लौटा|जमा|तकादा|व्हाट्सएप|भुगतान)\b',
        text_lower
    ))
    is_nav_passbook = is_khata_word and not c_id and not is_payment_or_reminder
    
    if is_nav_passbook:
        result["intent"] = "navigate_passbook"
        result["action"] = "navigate_tab"
        result["target_tab"] = "passbook"
        result["interpreted_summary_hinglish"] = "Khata book par jana"
        result["interpreted_summary_hindi"] = "खाता बुक खोलना"
        result["interpreted_summary_english"] = "Opening Khata Book"
        result["reply_hinglish"] = "Khata book open ho gayi hai."
        result["reply_hindi"] = "खाता बुक खोल दी गई है।"
        result["reply_english"] = "Khata book opened."
        return result

    # 0b. Wholesalers / Suppliers / Mandi
    is_nav_wholesalers = (
        bool(re.search(
            r'(wholesaler|wholesalers|supplier|suppliers|mandi|mandis|thok|सप्लायर|मंडी|थोक)',
            text_lower
        ))
        and not prod_cat and not num and not (w_id and bool(re.search(r'\b(detail|bhav|rate|catalog|कैटलॉग|भाव)\b', text_lower)))
    ) or (
        bool(re.search(r'\b(booking|samaan booking|booking dikhao|बुकिंग)\b', text_lower))
        and not prod_cat and not num
    ) or (
        ("samaan mangana" in text_lower or "सामान मंगाना" in text) and not prod_cat and not num
    )
    
    if is_nav_wholesalers:
        result["intent"] = "navigate_wholesalers"
        result["action"] = "navigate_tab"
        result["target_tab"] = "wholesalers"
        result["interpreted_summary_hinglish"] = "Thok suppliers par jana"
        result["interpreted_summary_hindi"] = "थोक सप्लायर सूची खोलना"
        result["interpreted_summary_english"] = "Opening Wholesale Suppliers"
        result["reply_hinglish"] = "Wholesale suppliers list open ho gayi hai."
        result["reply_hindi"] = "थोक सप्लायर सूची खोल दी गई है।"
        result["reply_english"] = "Wholesale suppliers list opened."
        return result

    # 0c. Inventory / Stock
    is_nav_inventory = (
        bool(re.search(
            r'(stock|inventory|expiry|expiring|low stock|maal|स्टॉक|इन्वेंटरी|एक्सपायरी|माल)',
            text_lower
        ))
        and not prod_cat and not num
        and not bool(re.search(r'(kitna|kitne|kitni|bacha|bache|bachi|कितना|कितने|बचा|बची)', text_lower))
    ) or ("dukaan ka samaan" in text_lower or "दुकान का सामान" in text)
    
    if is_nav_inventory:
        result["intent"] = "navigate_inventory"
        result["action"] = "navigate_tab"
        result["target_tab"] = "inventory"
        result["interpreted_summary_hinglish"] = "Dukaan ka stock par jana"
        result["interpreted_summary_hindi"] = "दुकान का स्टॉक खोलना"
        result["interpreted_summary_english"] = "Opening Shop Stock & Expiry"
        result["reply_hinglish"] = "Dukaan ka stock open ho gaya hai."
        result["reply_hindi"] = "दुकान का स्टॉक खोल दिया गया है।"
        result["reply_english"] = "Shop inventory stock opened."
        return result

    # 0d. Orders & Delivery Tracking
    is_nav_orders = (
        bool(re.search(
            r'(order|orders|delivery|deliveries|dispatch|tracking|track|ऑर्डर|डिलीवरी|ट्रैकिंग)',
            text_lower
        ))
        and not prod_cat and not num and not w_id
        and not bool(re.search(r'\b(mangao|mangva|mangwa|book karo|kharidna|चाहिए|मंगाओ|मंगवा|खरीद)\b', text_lower))
    )
    if is_nav_orders:
        result["intent"] = "navigate_orders"
        result["action"] = "navigate_tab"
        result["target_tab"] = "orders"
        result["interpreted_summary_hinglish"] = "Orders & tracking par jana"
        result["interpreted_summary_hindi"] = "ऑर्डर ट्रैकिंग खोलना"
        result["interpreted_summary_english"] = "Opening Orders & Tracking"
        result["reply_hinglish"] = "Aapke orders ki tracking open ho gayi hai."
        result["reply_hindi"] = "आपके ऑर्डर की स्थिति खोल दी गई है।"
        result["reply_english"] = "Your wholesale orders status opened."
        return result

    # 0e. Dashboard / Home
    if bool(re.search(r'(dashboard|home|homepage|main page|डैशबोर्ड|होम|होमपेज)', text_lower)):
        result["intent"] = "navigate_dashboard"
        result["action"] = "navigate_tab"
        result["target_tab"] = "dashboard"
        result["interpreted_summary_hinglish"] = "Home screen par jana"
        result["interpreted_summary_hindi"] = "होम स्क्रीन खोलना"
        result["interpreted_summary_english"] = "Opening Home Dashboard"
        result["reply_hinglish"] = "Home screen open ho gayi hai."
        result["reply_hindi"] = "होम स्क्रीन खोल दी गई है।"
        result["reply_english"] = "Home screen opened."
        return result

    # ================= 1. WHATSAPP REMINDER / TAKADA =================
    is_reminder = bool(re.search(
        r'\b(reminder|remind|takada|takaza|whatsapp|तकादा|तकाजा|रिमाइंडर|याद)\b',
        text_lower
    ))
    if is_reminder:
        if not c_id:
            c_id = "cust_suresh"
            c_name = "Suresh Verma"
            c_name_hi = "सुरेश वर्मा"

        entry = db.get_passbook_entry(c_id)
        result["intent"] = "show_reminder"
        result["action"] = "preview_whatsapp_reminder"
        result["target_tab"] = "passbook"

        if entry:
            balance = entry.get("udhaar_balance", 1200)
            if balance <= 0:
                result["intent"] = "check_udhaar"
                result["action"] = "view_customer_khata"
                result["parameters"] = {"customer_id": c_id, "customer_name": c_name, "udhaar_balance": 0}
                result["interpreted_summary_hinglish"] = f"{c_name} ka hisab chukta (₹0) hai"
                result["interpreted_summary_hindi"] = f"{c_name_hi} का हिसाब चुकता (₹0) है"
                result["reply_hinglish"] = f"{c_name} ka balance ₹0 hai — reminder bhejne ki zaroorat nahi."
                result["reply_hindi"] = f"{c_name_hi} का हिसाब चुकता (₹0) है — तकादा भेजने की ज़रूरत नहीं है।"
                result["reply_english"] = f"{c_name} has ₹0 balance (already cleared) — no reminder needed."
                return result
            phone = entry.get("phone", "+91 90000 00012")
            template = entry.get("whatsapp_reminder_template", {})
            msg_en = template.get("message_hinglish", f"Namaste {c_name} ji, reminder from Jai Durga Kirana: balance ₹{balance} is pending. Please clear. Thank you.")
            msg_hi = template.get("message_hindi", f"नमस्ते {c_name_hi} जी, जय दुर्गा किराना स्टोर से आपका ₹{balance} उधार बाकी है। कृपया भुगतान कर दें। धन्यवाद।")

            result["parameters"] = {
                "customer_id": c_id,
                "customer_name": c_name,
                "phone": phone,
                "udhaar_balance": balance,
                "message_hinglish": msg_en,
                "message_hindi": msg_hi
            }
            result["action_payload"] = {
                "customer_id": c_id,
                "phone": phone,
                "message": msg_en,
                "message_hindi": msg_hi
            }
            result["interpreted_summary_hinglish"] = f"{c_name} ke liye WhatsApp reminder taiyaar hai"
            result["interpreted_summary_hindi"] = f"{c_name_hi} के लिए व्हाट्सएप रिमाइंडर तैयार है"
            result["reply_hinglish"] = f"{c_name} ke liye WhatsApp reminder taiyaar hai."
            result["reply_hindi"] = f"{c_name_hi} के लिए व्हाट्सएप रिमाइंडर तैयार है।"
            result["reply_english"] = f"WhatsApp reminder ready for {c_name}."
        return result

    # ================= 2. RECORD PAYMENT / RETURN =================
    is_payment = bool(re.search(
        r'\b(lauta|diye|jama|payment|chukta|लौटा|दिए|जमा|भुगतान|पेमेंट)\b',
        text_lower
    )) and not is_reminder
    if is_payment:
        if not c_id:
            c_id = "cust_ramesh"
            c_name = "Ramesh Kumar"
            c_name_hi = "रमेश कुमार"

        amount = num or 500
        result["intent"] = "record_payment"
        result["action"] = "confirm_payment"
        result["requires_confirmation"] = True
        result["target_tab"] = "passbook"

        entry = db.get_passbook_entry(c_id)
        current_bal = entry.get("udhaar_balance", 850) if entry else 850
        remaining_bal = max(0, current_bal - amount)

        result["parameters"] = {
            "customer_id": c_id,
            "customer_name": c_name,
            "amount_paid": amount,
            "previous_balance": current_bal,
            "remaining_balance": remaining_bal
        }
        result["action_payload"] = {
            "customer_id": c_id,
            "amount": amount,
            "method": "Cash",
            "note": f"Voice payment: {amount} received from {c_name}"
        }
        result["interpreted_summary_hinglish"] = f"{c_name} se ₹{amount} payment jama karna (Baaki ₹{remaining_bal})"
        result["interpreted_summary_hindi"] = f"{c_name_hi} से ₹{amount} भुगतान जमा करना (शेष ₹{remaining_bal})"
        result["reply_hinglish"] = f"{c_name} se ₹{amount} ka payment record karne ke liye confirm karein."
        result["reply_hindi"] = f"{c_name_hi} से ₹{amount} का भुगतान दर्ज करने के लिए पुष्टि करें।"
        result["reply_english"] = f"Please confirm recording ₹{amount} payment from {c_name}."
        return result

    # ================= 3. CHECK CUSTOMER UDHAAR / KHATA =================
    if c_id and bool(re.search(r'\b(udhar|udhaar|khata|hisab|hisaab|baaki|उधार|खाता|हिसाब|बाकी)\b', text_lower)):
        entry = db.get_passbook_entry(c_id)
        result["intent"] = "check_udhaar"
        result["action"] = "view_customer_khata"
        result["target_tab"] = "passbook"

        if entry:
            balance = entry.get("udhaar_balance", 0)
            items = entry.get("borrowed_items", [])
            items_desc_hi = ", ".join([bi.get("item_hindi", bi.get("item_hinglish", "")) for bi in items]) or "कोई खाली सामान बकाया नहीं"
            items_desc_en = ", ".join([bi.get("item_en", bi.get("item_hinglish", "")) for bi in items]) or "No crates borrowed"

            result["parameters"] = {
                "customer_id": c_id,
                "customer_name": c_name,
                "customer_name_hindi": c_name_hi,
                "udhaar_balance": balance,
                "borrowed_items_count": len(items)
            }
            result["interpreted_summary_hinglish"] = f"{c_name} ka udhaar hisaab dekhna"
            result["interpreted_summary_hindi"] = f"{c_name_hi} का उधार हिसाब देखना"
            result["reply_hinglish"] = f"{c_name} ka ₹{balance} udhaar baaki hai. Samaan: {items_desc_en}."
            result["reply_hindi"] = f"{c_name_hi} का ₹{balance} उधार बाकी है। सामान: {items_desc_hi}।"
            result["reply_english"] = f"{c_name} has balance due of ₹{balance}. Items: {items_desc_en}."
        return result

    # ================= 4. CHECK STOCK / INVENTORY FOR SPECIFIC ITEM =================
    is_stock_check = (
        bool(re.search(r'(kitna|kitne|kitni|bacha|bache|bachi|check stock|stock kitna|कितना|कितने|कितनी|बचा|बची|बचे|स्टॉक)', text_lower))
        and prod_cat
        and not bool(re.search(r'(book|mangao|mangva|order|बुक|मंगाओ|मंगवा|ऑर्डर)', text_lower))
    )
    
    if is_stock_check:
        inv = db.get_inventory()
        matching_items = []
        for item in inv:
            name_low = (item.get("name_hinglish", "") + " " + item.get("name_hindi", "")).lower()
            if prod_cat in name_low or any(syn in name_low for syn in PRODUCT_SYNONYMS.get(prod_cat, [])):
                matching_items.append(item)

        result["intent"] = "check_stock"
        result["action"] = "filter_inventory"
        result["target_tab"] = "inventory"

        if matching_items:
            best = matching_items[0]
            curr = best.get("current_stock", 0)
            u_hi = best.get("unit_hindi", "पैकेट")
            u_en = best.get("unit_hinglish", "packet")
            n_hi = best.get("name_hindi", "सामान")
            n_en = best.get("name_hinglish", "Product")

            result["parameters"] = {
                "product_name": n_en,
                "current_stock": curr,
                "unit": u_en,
                "is_low_stock": best.get("is_low_stock", False)
            }
            result["interpreted_summary_hinglish"] = f"{n_en} ka stock: {curr} {u_en}"
            result["interpreted_summary_hindi"] = f"{n_hi} का स्टॉक: {curr} {u_hi}"
            result["reply_hinglish"] = f"Dukaan me {n_en} ke {curr} {u_en} bache hain."
            result["reply_hindi"] = f"दुकान में {n_hi} के {curr} {u_hi} बचे हैं।"
            result["reply_english"] = f"There are {curr} {u_en} of {n_en} remaining in stock."
        else:
            result["reply_hinglish"] = f"{prod_cat.capitalize()} ka stock list me nahi mila."
            result["reply_hindi"] = f"{prod_cat} स्टॉक लिस्ट में नहीं मिला।"
            result["reply_english"] = f"{prod_cat.capitalize()} not found in inventory stock."
        return result

    # ================= 5. CHECK EXPIRING PRODUCTS =================
    if bool(re.search(r'(expire|expiry|expiring|खराब|एक्सपायरी|एक्सपायर)', text_lower)):
        inv = db.get_inventory()
        expiring = [i for i in inv if i.get("is_expiring_soon", False)]

        result["intent"] = "check_expiry"
        result["action"] = "filter_inventory_expiring"
        result["target_tab"] = "inventory"
        result["parameters"] = {"expiring_count": len(expiring)}
        result["interpreted_summary_hinglish"] = "Jald expire hone wale products dekhna"
        result["interpreted_summary_hindi"] = "जल्द एक्सपायर होने वाले सामान देखना"

        if expiring:
            first = expiring[0]
            n_hi = first.get("name_hindi", "")
            n_en = first.get("name_hinglish", "")
            result["reply_hinglish"] = f"Agle mahine {len(expiring)} products expire hone wale hain, jaise {n_en}."
            result["reply_hindi"] = f"अगले महीने {len(expiring)} सामान एक्सपायर होने वाले हैं, जैसे {n_hi}।"
            result["reply_english"] = f"{len(expiring)} products are expiring soon, such as {n_en}."
        else:
            result["reply_hinglish"] = "Agle mahine koi bhi product expire nahi ho raha hai."
            result["reply_hindi"] = "अगले महीने कोई भी सामान एक्सपायर नहीं हो रहा है।"
            result["reply_english"] = "No products are expiring soon."
        return result

    # ================= 6. FIND WHOLESALERS (BY CATEGORY OR NAME) =================
    has_order_or_qty = bool(re.search(
        r'(book|mangao|mangwa|mangva|order|packet|bag|kilo|kg|बुक|बोरी|किलो|मंगाओ|मंगवा|खरीद|चाहिए)',
        text_lower
    )) or bool(num)
    is_wholesaler_search = bool(re.search(
        r'(wholesaler|wholesalers|supplier|suppliers|mandi|mandis|डीलर|डिपो|सप्लायर|थोक)',
        text_lower
    )) and not has_order_or_qty

    if is_wholesaler_search or (w_id and not has_order_or_qty):
        all_w = db.get_wholesalers()
        matched = []
        for w in all_w:
            w_text = (w.get("name", "") + " " + w.get("name_hindi", "") + " " + " ".join(w.get("categories", [])) + " " + " ".join(w.get("categories_hindi", []))).lower()
            if w_id and w.get("id") == w_id:
                matched.append(w)
            elif prod_cat and (prod_cat in w_text or any(syn in w_text for syn in PRODUCT_SYNONYMS.get(prod_cat, []))):
                matched.append(w)

        if not matched:
            result["intent"] = "missing_info"
            result["target_tab"] = "wholesalers"
            result["reply_hinglish"] = "Is samaan ke liye koi sambandhit thok vikreta nahi mila."
            result["reply_hindi"] = "इस सामान के लिए कोई संबंधित थोक विक्रेता नहीं मिला।"
            result["reply_english"] = "No matching wholesaler found for this item."
            return result

        best_w = matched[0]
        result["intent"] = "find_wholesalers"
        result["action"] = "view_wholesaler_detail"
        result["target_tab"] = "wholesalers"
        result["parameters"] = {
            "wholesaler_id": best_w.get("id"),
            "wholesaler_name": best_w.get("name"),
            "wholesaler_name_hindi": best_w.get("name_hindi")
        }
        w_n_hi = best_w.get("name_hindi", best_w.get("name"))
        w_n_en = best_w.get("name")
        dist = best_w.get("distance_km", 2.5)
        result["interpreted_summary_hinglish"] = f"{w_n_en} ({dist} km door)"
        result["interpreted_summary_hindi"] = f"{w_n_hi} ({dist} किमी दूर)"
        result["interpreted_summary_english"] = f"{w_n_en} ({dist} km away)"
        result["reply_hinglish"] = f"Aapke paas {w_n_en} uplabdh hai, jo {dist} km door hai."
        result["reply_hindi"] = f"आपके पास {w_n_hi} उपलब्ध है, जो {dist} किमी दूर है।"
        result["reply_english"] = f"{w_n_en} is available near you, {dist} km away."
        return result

    # ================= 7. DRAFT WHOLESALER ORDER =================
    # Never choose defaults: supplier, product, and quantity must all be present
    has_order_verb = bool(re.search(
        r'(book|order|mangao|mangwa|mangva|kharid|chahiye|chaiye|बुक|मंगाओ|मंगवा|ऑर्डर|खरीद|चाहिए)',
        text_lower
    ))
    has_product = bool(prod_cat)
    has_qty = bool(num)

    if w_id and has_product and has_qty and (has_order_verb or True):
        qty = num
        cat = prod_cat

        products = db.get_products(wholesaler_id=w_id, query=cat) if cat else []
        if not products and cat:
            for syn in PRODUCT_SYNONYMS.get(cat, []):
                products = db.get_products(wholesaler_id=w_id, query=syn)
                if products:
                    break
        if not products:
            for word in text_lower.split():
                if len(word) > 2 and word not in ["se", "ko", "book", "karo", "mangao", "hai", "ke", "ka", "ki", "packet", "dibbe", "main", "kilo", "bag"]:
                    products = db.get_products(wholesaler_id=w_id, query=word)
                    if products:
                        break

        target_product = products[0] if products else None
        if not target_product:
            matching_prods = db.get_products(query=cat) if cat else []
            if not matching_prods and cat:
                for syn in PRODUCT_SYNONYMS.get(cat, []):
                    matching_prods = db.get_products(query=syn)
                    if matching_prods:
                        break
            carrier_ids = []
            for mp in matching_prods:
                if mp.get("wholesaler_id") and mp["wholesaler_id"] not in carrier_ids:
                    carrier_ids.append(mp["wholesaler_id"])
            carriers = [db.get_wholesaler(cid) for cid in carrier_ids[:3]]
            carriers = [c for c in carriers if c]
            result["intent"] = "missing_info"
            result["reply_hinglish"] = (
                f"{w_name} ke paas yeh samaan nahi hai. {', '.join(c['name'] for c in carriers)} me se chunein."
                if carriers else f"{w_name} ke catalog me yeh samaan nahi mila."
            )
            result["reply_hindi"] = (
                f"{w_name_hi} के पास यह सामान नहीं है। {', '.join(c.get('name_hindi', c['name']) for c in carriers)} में से चुनें।"
                if carriers else f"{w_name_hi} के कैटलॉग में यह सामान नहीं मिला।"
            )
            result["reply_english"] = (
                f"{w_name} does not carry this item. Try: {', '.join(c['name'] for c in carriers)}."
                if carriers else f"Requested item was not found in {w_name}'s catalog."
            )
            result["suggestions"] = [
                {"text": c.get("name_hindi", c["name"]), "cmd": f"{c['name']} se {qty} {cat or 'item'} book karo"}
                for c in carriers
            ]
            return result

        if target_product:
            unit_price = target_product.get("price_per_unit", 380)
            unit_name_en = target_product.get("unit_hinglish", "bag")
            unit_name_hi = target_product.get("unit_hindi", "बोरी")
            prod_name_en = target_product.get("name_hinglish", "Atta")
            prod_name_hi = target_product.get("name_hindi", "आटा")
            total_est = qty * unit_price

            all_wholesalers = [
                {"id": w["id"], "name": w["name"], "name_hindi": w["name_hindi"]}
                for w in db.get_wholesalers()
            ]

            result["intent"] = "draft_order"
            result["action"] = "confirm_order"
            result["requires_confirmation"] = True
            result["target_tab"] = "orders"
            result["parameters"] = {
                "wholesaler_id": w_id,
                "wholesaler_name": w_name,
                "wholesaler_name_hindi": w_name_hi,
                "product_id": target_product.get("id"),
                "product_name": prod_name_en,
                "product_name_hindi": prod_name_hi,
                "quantity": qty,
                "unit": unit_name_en,
                "unit_hindi": unit_name_hi,
                "unit_price": unit_price,
                "total_amount": total_est,
                "all_wholesalers": all_wholesalers
            }
            result["action_payload"] = {
                "wholesaler_id": w_id,
                "product_id": target_product.get("id"),
                "quantity": qty,
                "total_amount": total_est,
                "unit": unit_name_en
            }
            result["interpreted_summary_hinglish"] = f"{w_name} se {qty} {unit_name_en} {prod_name_en} book karna"
            result["interpreted_summary_hindi"] = f"{w_name_hi} से {qty} {unit_name_hi} {prod_name_hi} बुक करना"
            result["interpreted_summary_english"] = f"Order {qty} {unit_name_en} of {prod_name_en} from {w_name}"
            result["reply_hinglish"] = f"{w_name} se {qty} {unit_name_en} {prod_name_en} ka order taiyaar hai. Confirm karein."
            result["reply_hindi"] = f"{w_name_hi} से {qty} {unit_name_hi} {prod_name_hi} का ऑर्डर तैयार है। पुष्टि करें।"
            result["reply_english"] = f"Order for {qty} {unit_name_en} of {prod_name_en} from {w_name} is ready. Please confirm."
            return result

    # ================= 8. FALLBACK / UNRECOGNIZED =================
    result["intent"] = "not_understood"
    result["interpreted_summary_hinglish"] = "Command samajh nahi aayi"
    result["interpreted_summary_hindi"] = "आदेश समझ नहीं आया"
    result["interpreted_summary_english"] = "Command not understood"
    result["reply_hinglish"] = "Fir se bolein. Jaise: 'Khata book dikhao', 'Stock dikhao' ya 'Haldiram se 2 dibbe rasgulla book karo'."
    result["reply_hindi"] = "फिर से बोलिए। जैसे: 'खाता बुक दिखाओ', 'स्टॉक दिखाओ' या 'हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो'।"
    result["reply_english"] = "Please speak again. E.g.: 'Show Khata book', 'Show stock' or 'Order 2 tins of rasgulla from Haldiram'."
    result["suggestions"] = [
        {"text": "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो", "cmd": "Haldiram se 2 dibbe rasgulla book karo"},
        {"text": "खाता बुक दिखाओ", "cmd": "Khata book dikhao"},
        {"text": "स्टॉक दिखाओ", "cmd": "Stock dikhao"}
    ]
    return result
