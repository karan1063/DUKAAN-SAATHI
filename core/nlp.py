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
    """Extracts integer quantity or amount from digits or word numbers."""
    text_lower = text.lower()
    # Check digits first
    digit_match = re.search(r'\b(\d+)\b', text)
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
    cleaned = re.sub(r'haldiram\'?s?|हल्दीराम|bikanervala|बीकानेरवाला|everest|एवरेस्ट|sharma|शर्मा|gupta|गुप्ता', ' ', text_lower)
    for cat, synonyms in PRODUCT_SYNONYMS.items():
        for syn in synonyms:
            if syn in cleaned:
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
    if "haldiram" in text_lower or "हल्दीराम" in text or "diram" in text_lower:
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
    action, parameters, and spoken responses in Hindi and Hinglish.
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
        "reply_hinglish": "",
        "reply_hindi": "",
        "requires_confirmation": False,
        "action_payload": {},
        "target_tab": None
    }

    if not text:
        result["reply_hinglish"] = "Maine koi aawaz nahi suni. Kripya dobara bolein."
        result["reply_hindi"] = "मैंने कोई आवाज़ नहीं सुनी। कृपया दोबारा बोलें।"
        return result

    # 0. INTENT: Feature Navigation (e.g. "Khata book", "Booking pe jana hai", "Stock dekhna hai", "Passbook", "Mere order")
    c_id, _, _ = detect_customer_name(text)
    prod_cat = detect_product_category(text)
    num = extract_number(text)

    # 0a. Navigate to Passbook / Khata Book
    is_nav_passbook = (
        ("passbook" in text_lower or "khata" in text_lower or "खाता" in text or "पासबुक" in text) and
        not c_id and not ("lauta" in text_lower or "लौटा" in text or "jama" in text_lower or "जमा" in text or "reminder" in text_lower or "तकादा" in text)
    )
    if is_nav_passbook:
        result["intent"] = "navigate_passbook"
        result["action"] = "navigate_tab"
        result["target_tab"] = "passbook"
        result["interpreted_summary_hinglish"] = "Khata book par jana"
        result["interpreted_summary_hindi"] = "खाता बुक (उधार-जमा) पर जाना"
        result["reply_hinglish"] = "Khata book open ho rahi hai. Yahan aap customer udhaar, crates aur WhatsApp reminder dekh sakte hain."
        result["reply_hindi"] = "खाता बुक खोली जा रही है। यहाँ आप ग्राहकों का उधार, खाली क्रेट/बोतलें और व्हाट्सएप तकादा देख सकते हैं।"
        return result

    # 0b. Navigate to Booking / Wholesale Suppliers
    is_nav_booking = (
        ("booking" in text_lower or "बुकिंग" in text or "supplier" in text_lower or "सप्लायर" in text or "mandi" in text_lower or "मंडी" in text) and
        not num and not prod_cat and not ("sharma" in text_lower or "gupta" in text_lower or "bharat" in text_lower or "laxmi" in text_lower)
    ) or (("samaan mangana" in text_lower or "सामान मंगाना" in text) and not prod_cat and not num)
    if is_nav_booking:
        result["intent"] = "navigate_wholesalers"
        result["action"] = "navigate_tab"
        result["target_tab"] = "wholesalers"
        result["interpreted_summary_hinglish"] = "Thok suppliers & booking par jana"
        result["interpreted_summary_hindi"] = "थोक सप्लायर व सामान बुकिंग पर जाना"
        result["reply_hinglish"] = "Wholesale suppliers list open ho rahi hai. Yahan se aap naya samaan book kar sakte hain."
        result["reply_hindi"] = "थोक सप्लायर लिस्ट खोली जा रही है। यहाँ से आप आटा, चीनी, तेल आदि थोक भाव पर मंगा सकते हैं।"
        return result

    # 0c. Navigate to Shop Stock / Inventory
    is_nav_inventory = (
        (("stock" in text_lower or "स्टॉक" in text or "inventory" in text_lower or "इन्वेंटरी" in text) and
         not prod_cat and not num and not ("kitne" in text_lower or "kitna" in text_lower or "कितने" in text or "कितना" in text)) or
        ("dukaan ka samaan" in text_lower or "दुकान का सामान" in text)
    )
    if is_nav_inventory:
        result["intent"] = "navigate_inventory"
        result["action"] = "navigate_tab"
        result["target_tab"] = "inventory"
        result["interpreted_summary_hinglish"] = "Dukaan ka stock par jana"
        result["interpreted_summary_hindi"] = "दुकान का सामान (स्टॉक) पर जाना"
        result["reply_hinglish"] = "Shop inventory aur stock list open ho rahi hai. Yahan aap low stock aur expiry check kar sakte hain."
        result["reply_hindi"] = "दुकान का सामान और स्टॉक लिस्ट खोली जा रही है। यहाँ आप कम स्टॉक और एक्सपायरी जांच सकते हैं।"
        return result

    # 0d. Navigate to Orders / Tracking
    is_nav_orders = (
        ("mere order" in text_lower or "मेरे ऑर्डर" in text or "tracking" in text_lower or "ट्रैकिंग" in text or
         "order status" in text_lower or "order tracking" in text_lower) and
        not ("book" in text_lower or "mangao" in text_lower or "मंगाओ" in text or "खरीद" in text)
    )
    if is_nav_orders:
        result["intent"] = "navigate_orders"
        result["action"] = "navigate_tab"
        result["target_tab"] = "orders"
        result["interpreted_summary_hinglish"] = "Orders & tracking par jana"
        result["interpreted_summary_hindi"] = "ऑर्डर और डिलीवरी स्थिति पर जाना"
        result["reply_hinglish"] = "Aapke orders ki tracking status open ho rahi hai."
        result["reply_hindi"] = "आपके ऑर्डर्स की ट्रैकिंग स्थिति खोली जा रही है।"
        return result

    # 0e. Navigate to Dashboard
    if "dashboard" in text_lower or "डैशबोर्ड" in text or "home" in text_lower or "होम" in text:
        result["intent"] = "navigate_dashboard"
        result["action"] = "navigate_tab"
        result["target_tab"] = "dashboard"
        result["interpreted_summary_hinglish"] = "Dashboard par jana"
        result["interpreted_summary_hindi"] = "डैशबोर्ड पर जाना"
        result["reply_hinglish"] = "Dashboard open ho gaya hai."
        result["reply_hindi"] = "डैशबोर्ड खोला जा रहा है।"
        return result

    # 0f. Wholesaler navigation commands
    if "naye order" in text_lower or "नए ऑर्डर" in text or "incoming order" in text_lower:
        result["intent"] = "navigate_incoming_orders"
        result["action"] = "navigate_tab"
        result["target_tab"] = "incoming_orders"
        result["interpreted_summary_hinglish"] = "Naye orders par jana"
        result["interpreted_summary_hindi"] = "दुकानदारों से आए नए ऑर्डर पर जाना"
        result["reply_hinglish"] = "Dukaandaaron se aaye naye orders open ho rahe hain."
        result["reply_hindi"] = "दुकानदारों से आए हुए नए ऑर्डर्स खोले जा रहे हैं।"
        return result

    if "catalogue" in text_lower or "कैटलॉग" in text or "rate list" in text_lower or "रेट लिस्ट" in text:
        result["intent"] = "navigate_catalogue"
        result["action"] = "navigate_tab"
        result["target_tab"] = "catalogue"
        result["interpreted_summary_hinglish"] = "Catalogue par jana"
        result["interpreted_summary_hindi"] = "कैटलॉग और थोक भाव पर जाना"
        result["reply_hinglish"] = "Product catalogue aur wholesale rate list open ho rahi hai."
        result["reply_hindi"] = "सामान का कैटलॉग व रेट लिस्ट खोली जा रही है।"
        return result

    if "sales" in text_lower or "bikri" in text_lower or "बिक्री" in text or "revenue" in text_lower:
        result["intent"] = "navigate_sales"
        result["action"] = "navigate_tab"
        result["target_tab"] = "sales"
        result["interpreted_summary_hinglish"] = "Sales report par jana"
        result["interpreted_summary_hindi"] = "कुल बिक्री रिपोर्ट पर जाना"
        result["reply_hinglish"] = "Sales summary aur revenue report open ho rahi hai."
        result["reply_hindi"] = "कुल बिक्री और आमदनी रिपोर्ट खोली जा रही है।"
        return result

    # 1. INTENT: Find nearby wholesalers (e.g., "Mere paas ke atta wholesalers dikhao", "आटा थोक विक्रेता दिखाओ")
    if (("wholesaler" in text_lower or "thok" in text_lower or "थोक" in text or "विक्रेता" in text or "supplier" in text_lower) and
        ("dikhao" in text_lower or "batao" in text_lower or "show" in text_lower or "find" in text_lower or "dikhayein" in text_lower or "दिखाओ" in text or "बताओ" in text or "पास" in text or "near" in text_lower)):
        
        cat = detect_product_category(text) or "atta"
        matching_wholesalers = db.get_wholesalers(query=cat)
        if not matching_wholesalers:
            matching_wholesalers = db.get_wholesalers()

        nearest = matching_wholesalers[0] if matching_wholesalers else None
        count = len(matching_wholesalers)
        cat_display_hi = "आटा" if cat == "atta" else "किराना"
        cat_display_en = "Atta" if cat == "atta" else "Kirana"

        result["intent"] = "find_wholesalers"
        result["action"] = "show_wholesalers"
        result["target_tab"] = "wholesalers"
        result["parameters"] = {
            "category": cat,
            "wholesalers_found": count
        }
        result["interpreted_summary_hinglish"] = f"Nearby {cat_display_en} wholesalers search kiya gaya"
        result["interpreted_summary_hindi"] = f"आस-पास के {cat_display_hi} थोक विक्रेता खोजे गए"
        
        if nearest:
            result["reply_hinglish"] = (
                f"Aapke paas {count} {cat_display_en} wholesalers mile hain. "
                f"{nearest['name']} sabse paas hai, sirf {nearest['distance_km']} kilometer door. "
                f"Inka delivery estimate {nearest['delivery_estimate_hinglish']} hai."
            )
            result["reply_hindi"] = (
                f"आपके पास {count} {cat_display_hi} थोक विक्रेता मिले हैं। "
                f"{nearest['name_hindi']} सबसे पास है, सिर्फ {nearest['distance_km']} किलोमीटर दूर। "
                f"डिलीवरी का समय: {nearest['delivery_estimate_hindi']}।"
            )
        else:
            result["reply_hinglish"] = "Aapke paas koi wholesaler nahi mila."
            result["reply_hindi"] = "आपके पास कोई थोक विक्रेता नहीं मिला।"
        return result

    # 2. INTENT: Draft Order (e.g. "Sharma Traders se 5 bag atta book karo", "10 kilo aata book kar do", "Cheeni ke 10 packet mangao")
    is_order_intent = bool(re.search(
        r'\b(book|order|mangao|mangwa|mangva|bhejo|bhej|kharid|chahiye|chaiye|lao|de do|बुक|मंगाओ|मंगवा|भेज|ऑर्डर|चाहिए|लाओ)\b',
        text_lower
    )) or "book" in text_lower or "मंगा" in text or "बुक" in text or "ऑर्डर" in text

    if is_order_intent and not ("status" in text_lower or "track" in text_lower or "kahan hai" in text_lower):

        qty = extract_number(text) or 5
        cat = detect_product_category(text) or "atta"
        w_id, w_name, w_name_hi = detect_wholesaler_name(text)

        # Smart category-based wholesaler selection if unspecified by user
        if not w_id:
            if cat == "sugar":
                if "packet" in text_lower or "पैकेट" in text or qty <= 10:
                    w_id, w_name, w_name_hi = "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल"
                else:
                    w_id, w_name, w_name_hi = "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स"
            elif cat in ["oil", "tel", "sarson", "ghee"]:
                w_id, w_name, w_name_hi = "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स"
            elif cat in ["soap", "personal_care"]:
                w_id, w_name, w_name_hi = "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स"
            elif cat == "pulses":
                w_id, w_name, w_name_hi = "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल"
            elif cat == "rice":
                w_id, w_name, w_name_hi = "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो"
            elif cat == "spices":
                w_id, w_name, w_name_hi = "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी"
            elif cat == "namkeen":
                w_id, w_name, w_name_hi = "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस"
            elif cat == "sweets":
                w_id, w_name, w_name_hi = "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस"
            elif cat == "biscuits":
                w_id, w_name, w_name_hi = "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी"
            elif cat == "dairy":
                w_id, w_name, w_name_hi = "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस"
            elif cat == "vegetables":
                w_id, w_name, w_name_hi = "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट"
            elif cat in ["packaged", "beverages"]:
                w_id, w_name, w_name_hi = "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब"
            else:
                w_id, w_name, w_name_hi = "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स"

        # Find matching product from wholesaler's catalog
        products = db.get_products(wholesaler_id=w_id, query=cat)
        if not products and cat:
            # Try searching individual tokens from text
            for word in text_lower.split():
                if len(word) > 2 and word not in ["se", "ko", "book", "karo", "mangao", "hai", "ke", "ka", "ki", "packet", "dibbe"]:
                    products = db.get_products(wholesaler_id=w_id, query=word)
                    if products:
                        break
        if not products:
            products = db.get_products(wholesaler_id=w_id)
        if not products:
            products = db.get_products(query=cat)
        
        target_product = products[0] if products else None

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
                "wholesaler_name": w_name,
                "wholesaler_name_hindi": w_name_hi,
                "items": [
                    {
                        "product_id": target_product.get("id"),
                        "name_hinglish": prod_name_en,
                        "name_hindi": prod_name_hi,
                        "quantity": qty,
                        "unit_hinglish": unit_name_en,
                        "unit_hindi": unit_name_hi,
                        "unit_price": unit_price,
                        "total_price": total_est
                    }
                ],
                "subtotal": total_est,
                "delivery_fee": 0,
                "total_amount": total_est,
                "created_via": "voice"
            }
            result["interpreted_summary_hinglish"] = f"{w_name} se {qty} {unit_name_en} {prod_name_en} (₹{total_est})"
            result["interpreted_summary_hindi"] = f"{w_name_hi} से {qty} {unit_name_hi} {prod_name_hi} (₹{total_est})"
            result["reply_hinglish"] = (
                f"{w_name} se {qty} {unit_name_en} {prod_name_en} ka order draft kar liya hai. "
                f"Rate ₹{unit_price} prati {unit_name_en}, kul juka ₹{total_est} banega. "
                f"Order confirm karne ke liye 'Haan book karo' bolein ya button dabayein."
            )
            result["reply_hindi"] = (
                f"{w_name_hi} से {qty} {unit_name_hi} {prod_name_hi} का ऑर्डर तैयार कर लिया है। "
                f"भाव ₹{unit_price} प्रति {unit_name_hi}, कुल अनुमान ₹{total_est} है। "
                f"ऑर्डर पक्का करने के लिए 'हाँ बुक करो' बोलें या कन्फर्म बटन दबाएं।"
            )
            return result

    # 3. INTENT: Check inventory stock (e.g. "Cheeni ke kitne packet bache hain?", "चीनी के कितने पैकेट बचे हैं?")
    if (("kitne" in text_lower or "kitna" in text_lower or "bache" in text_lower or "stock" in text_lower or "kitni" in text_lower or
         "कितने" in text or "कितना" in text or "बचे" in text or "स्टॉक" in text) and
        not ("expire" in text_lower or "udhaar" in text_lower)):

        cat = detect_product_category(text) or "sugar"
        inventory_items = db.get_inventory(query=cat)
        item = inventory_items[0] if inventory_items else None

        result["intent"] = "check_stock"
        result["action"] = "show_inventory"
        result["target_tab"] = "inventory"

        if item:
            stock = item.get("current_stock", 0)
            threshold = item.get("low_stock_threshold", 10)
            name_en = item.get("name_hinglish", "Product")
            name_hi = item.get("name_hindi", "उत्पाद")
            unit_en = item.get("unit_hinglish", "packets")
            unit_hi = item.get("unit_hindi", "पैकेट")

            result["parameters"] = {
                "item_id": item.get("id"),
                "current_stock": stock,
                "low_stock_threshold": threshold,
                "is_low_stock": stock <= threshold
            }
            result["interpreted_summary_hinglish"] = f"{name_en}: {stock} {unit_en} stock bacha hai"
            result["interpreted_summary_hindi"] = f"{name_hi}: {stock} {unit_hi} स्टॉक बचा है"

            if stock <= threshold:
                result["reply_hinglish"] = (
                    f"{name_en} ke sirf {stock} {unit_en} bache hain! "
                    f"Aapka minimum stock {threshold} hona chahiye. Low-stock alert hai, kya wholesaler se mangana hai?"
                )
                result["reply_hindi"] = (
                    f"{name_hi} के सिर्फ {stock} {unit_hi} बचे हैं! "
                    f"आपका न्यूनतम स्टॉक {threshold} होना चाहिए। यह कम स्टॉक है, क्या थोक व्यापारी से नया ऑर्डर मंगाना है?"
                )
            else:
                result["reply_hinglish"] = f"{name_en} ke {stock} {unit_en} bache hain. Stock paryapt hai."
                result["reply_hindi"] = f"{name_hi} के {stock} {unit_hi} बचे हैं। स्टॉक पर्याप्त है।"
        else:
            result["reply_hinglish"] = "Yeh item inventory me nahi mila."
            result["reply_hindi"] = "यह उत्पाद आपकी इन्वेंटरी में नहीं मिला।"
        return result

    # 4. INTENT: Check expiring products (e.g. "Kaunse products agle mahine expire honge?", "कौनसे प्रोडक्ट्स अगले महीने एक्सपायर होंगे?")
    if ("expire" in text_lower or "expiry" in text_lower or "एक्सपायर" in text or "खराब" in text):
        expiring = db.get_inventory(filter_type="expiring_soon")
        count = len(expiring)

        result["intent"] = "check_expiry"
        result["action"] = "show_expiry"
        result["target_tab"] = "inventory"
        result["parameters"] = {
            "expiring_count": count,
            "items": [i.get("name_hinglish") for i in expiring]
        }
        result["interpreted_summary_hinglish"] = f"{count} products agle mahine expire ho rahe hain"
        result["interpreted_summary_hindi"] = f"{count} उत्पाद अगले महीने एक्सपायर हो रहे हैं"

        if count > 0:
            names_en = ", ".join([f"{i['name_hinglish']} ({i['current_stock']} unit)" for i in expiring[:2]])
            names_hi = ", ".join([f"{i['name_hindi']} ({i['current_stock']} यूनिट)" for i in expiring[:2]])
            result["reply_hinglish"] = (
                f"Agle mahine {count} products expire ho rahe hain: {names_en}. "
                f"Kripya inka clearance sale karein ya supplier se replace karwayein."
            )
            result["reply_hindi"] = (
                f"अगले महीने {count} उत्पाद एक्सपायर हो रहे हैं: {names_hi}। "
                f"कृपया इन्हें पहले बेचें या सप्लायर से रिप्लेस करवाएं।"
            )
        else:
            result["reply_hinglish"] = "Agle mahine koi bhi product expire nahi ho raha hai. Sabhi stock safe hai."
            result["reply_hindi"] = "अगले महीने कोई भी उत्पाद एक्सपायर नहीं हो रहा है। सारा स्टॉक सुरक्षित है।"
        return result

    # 5. INTENT: Check Udhaar / Khata Book (e.g. "Ramesh ne kya udhaar liya tha?", "रमेश का खाता दिखाओ", "रमेश का हिसाब")
    if (("udhaar" in text_lower or "kya liya" in text_lower or "baaki" in text_lower or "passbook" in text_lower or
         "khata" in text_lower or "hisab" in text_lower or "hisaab" in text_lower or
         "उधार" in text or "क्या लिया" in text or "बाकी" in text or "खाता" in text or "हिसाब" in text) and
        not ("lauta" in text_lower or "payment" in text_lower or "लौटा" in text or "reminder" in text_lower or "takada" in text_lower or "तकादा" in text)):

        c_id, c_name, c_name_hi = detect_customer_name(text)
        if not c_id:
            c_id = "cust_ramesh"
            c_name = "Ramesh Kumar"
            c_name_hi = "रमेश कुमार"

        entry = db.get_passbook_entry(c_id)
        result["intent"] = "check_udhaar"
        result["action"] = "show_passbook"
        result["target_tab"] = "passbook"

        if entry:
            balance = entry.get("udhaar_balance", 0)
            items = entry.get("borrowed_items", [])
            items_desc_en = "; ".join([i.get("item_hinglish", "") for i in items])
            items_desc_hi = "; ".join([i.get("item_hindi", "") for i in items])

            result["parameters"] = {
                "customer_id": c_id,
                "customer_name": c_name,
                "udhaar_balance": balance,
                "borrowed_items": items
            }
            result["interpreted_summary_hinglish"] = f"{c_name}: ₹{balance} udhaar aur {len(items)} items"
            result["interpreted_summary_hindi"] = f"{c_name_hi}: ₹{balance} बकाया उधार और {len(items)} सामान/क्रेट"
            result["reply_hinglish"] = (
                f"{c_name} ka kul udhaar baaki ₹{balance} hai. "
                f"Unhone liya tha: {items_desc_en}."
            )
            result["reply_hindi"] = (
                f"{c_name_hi} का कुल उधार बाकी ₹{balance} है। "
                f"उधार सामान: {items_desc_hi}।"
            )
        else:
            result["reply_hinglish"] = f"{c_name} ka khata nahi mila."
            result["reply_hindi"] = f"{c_name_hi} का खाता नहीं मिला।"
        return result

    # 6. INTENT: Show Reminder / WhatsApp Takada (e.g. "Suresh ko reminder bhejo", "सुरेश को तकादा दिखाओ")
    if ("reminder" in text_lower or "remind" in text_lower or "takada" in text_lower or "takaza" in text_lower or
        "याद" in text or "रिमाइंडर" in text or "तकादा" in text or "whatsapp" in text_lower):
        c_id, c_name, c_name_hi = detect_customer_name(text)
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
            phone = entry.get("phone", "+91 97112 34567")
            template = entry.get("whatsapp_reminder_template", {})
            msg_en = template.get("message_hinglish", f"Namaste {c_name} ji, aapka ₹{balance} udhaar baaki hai. Kripya dukan par aakar hisab clear karein.")
            msg_hi = template.get("message_hindi", f"नमस्ते {c_name_hi} जी, आपका ₹{balance} उधार बाकी है। कृपया दुकान पर आकर हिसाब पूरा करें।")

            msg_en = msg_en.format(balance=balance)
            msg_hi = msg_hi.format(balance=balance)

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
            result["reply_hinglish"] = (
                f"{c_name} ke liye udhaar aur samaan lautane ka WhatsApp reminder taiyaar hai. "
                f"Aap preview dekh kar 'Send Reminder' par click kar sakte hain."
            )
            result["reply_hindi"] = (
                f"{c_name_hi} के लिए उधार और सामान लौटाने का व्हाट्सएप रिमाइंडर तैयार है। "
                f"आप प्रीव्यू देखकर रिमाइंडर भेज सकते हैं।"
            )
        return result

    # 7. INTENT: Record Payment / Return (e.g. "Ramesh ne 500 rupaye lauta diye", "रमेश ने 500 रुपये लौटा दिए")
    if (("lauta" in text_lower or "chukta" in text_lower or "diye" in text_lower or "jama" in text_lower or
         "लौटा" in text or "दिए" in text or "जमा" in text or "payment" in text_lower) and
        not ("reminder" in text_lower or "remind" in text_lower or "रिमाइंडर" in text)):

        c_id, c_name, c_name_hi = detect_customer_name(text)
        if not c_id:
            c_id = "cust_ramesh"
            c_name = "Ramesh Kumar"
            c_name_hi = "रमेश कुमार"

        amount = extract_number(text) or 500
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
        result["reply_hinglish"] = (
            f"{c_name} se ₹{amount} ka payment record karne ke liye confirm karein. "
            f"Pehle ka baaki ₹{current_bal} tha, ab sirf ₹{remaining_bal} bachega."
        )
        result["reply_hindi"] = (
            f"{c_name_hi} से ₹{amount} का भुगतान दर्ज करने के लिए पुष्टि करें। "
            f"पहले का बकाया ₹{current_bal} था, अब केवल ₹{remaining_bal} बचेगा।"
        )
        return result

    # Fallback for unrecognized voice queries
    result["intent"] = "general_query"
    result["reply_hinglish"] = (
        f"Aapne kaha: '{text}'. Main aapke wholesalers dikha sakta hoon, order book kar sakta hoon, "
        f"stock aur expiry check kar sakta hoon, ya udhaar passbook dekh sakta hoon."
    )
    result["reply_hindi"] = (
        f"आपने कहा: '{text}'। मैं थोक व्यापारी खोज सकता हूँ, नया ऑर्डर बुक कर सकता हूँ, "
        f"स्टॉक और एक्सपायरी बता सकता हूँ, या उधार खाता देख सकता हूँ।"
    )
    return result
