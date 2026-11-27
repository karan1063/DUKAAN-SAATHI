"""
Bilingual Seed Data for DukaanSaathi (Hinglish & Hindi)
Covers Wholesalers, Wholesaler Catalog Products, Kirana Shop Inventory,
Customer Passbook / Udhaar records, and Initial Orders.
"""

WHOLESALERS = [
    {
        "id": "wholesaler_sharma",
        "name": "Sharma Traders",
        "name_hindi": "शर्मा ट्रेडर्स",
        "name_hinglish": "Sharma Traders",
        "owner": "Rameshwar Sharma",
        "phone": "+91 98765 43210",
        "location": "Chawri Bazar, Old Delhi",
        "location_hindi": "चावड़ी बाजार, पुरानी दिल्ली",
        "location_hinglish": "Chawri Bazar, Old Delhi",
        "distance_km": 1.4,
        "rating": 4.8,
        "review_count": 142,
        "delivery_estimate": "Same Day (2-4 hrs)",
        "delivery_estimate_hindi": "आज ही (2-4 घंटे में डिलीवरी)",
        "delivery_estimate_hinglish": "Same Day (2-4 ghante me delivery)",
        "min_order_value": 1500,
        "service_radius_km": 8.0,
        "categories": ["Atta & Grains", "Sugar & Salt", "Oils & Ghee"],
        "categories_hindi": ["आटा और अनाज", "चीनी और नमक", "तेल और घी"],
        "categories_hinglish": ["Atta aur Anaaj", "Cheeni aur Namak", "Tel aur Ghee"],
        "description_hinglish": "Purani Delhi ka sabse vishwasniya chakki atta aur anaaj ka wholesaler. Seedha mill se delivery.",
        "description_hindi": "पुरानी दिल्ली का सबसे विश्वसनीय चक्की आटा और अनाज का थोक विक्रेता। सीधा मिल से डिलीवरी।",
        "verified": True,
        "badge": "Top Rated"
    },
    {
        "id": "wholesaler_gupta",
        "name": "Gupta Kirana Wholesale",
        "name_hindi": "गुप्ता किराना होलसेल",
        "name_hinglish": "Gupta Kirana Wholesale",
        "owner": "Suresh Gupta",
        "phone": "+91 98111 88776",
        "location": "Chandni Chowk, Delhi",
        "location_hindi": "चांदनी चौक, दिल्ली",
        "location_hinglish": "Chandni Chowk, Delhi",
        "distance_km": 2.1,
        "rating": 4.6,
        "review_count": 98,
        "delivery_estimate": "Next Day Morning",
        "delivery_estimate_hindi": "कल सुबह डिलीवरी",
        "delivery_estimate_hinglish": "Kal subah delivery",
        "min_order_value": 2000,
        "service_radius_km": 10.0,
        "categories": ["Atta & Grains", "Pulses & Dal", "Packaged Goods"],
        "categories_hindi": ["आटा और अनाज", "दालें", "पैक्ड सामान"],
        "categories_hinglish": ["Atta aur Anaaj", "Daalein", "Packed Samaan"],
        "description_hinglish": "Sabhi branded kirana aitem best wholesale rate par uplabdh.",
        "description_hindi": "सभी ब्रांडेड किराना सामान सर्वोत्तम थोक दरों पर उपलब्ध।",
        "verified": True,
        "badge": "Best Prices"
    },
    {
        "id": "wholesaler_bharat",
        "name": "Bharat Provisions & Oils",
        "name_hindi": "भारत प्रोविजन्स एंड ऑयल्स",
        "name_hinglish": "Bharat Provisions & Oils",
        "owner": "Bharat Bhushan",
        "phone": "+91 97112 44556",
        "location": "Khari Baoli, Delhi",
        "location_hindi": "खारी बावली, दिल्ली",
        "location_hinglish": "Khari Baoli, Delhi",
        "distance_km": 2.8,
        "rating": 4.7,
        "review_count": 115,
        "delivery_estimate": "Same Day (4-6 hrs)",
        "delivery_estimate_hindi": "आज ही (4-6 घंटे में)",
        "delivery_estimate_hinglish": "Same Day (4-6 ghante me)",
        "min_order_value": 2500,
        "service_radius_km": 12.0,
        "categories": ["Atta & Flours", "Cooking Oils", "Basmati Rice"],
        "categories_hindi": ["आटा और मैदा", "खाने का तेल", "बासमती चावल"],
        "categories_hinglish": ["Atta aur Maida", "Khane ka Tel", "Basmati Chawal"],
        "description_hinglish": "Khari Baoli ka bulk tel aur khadyann distributor. GST invoice aur doorstep delivery.",
        "description_hindi": "खारी बावली का बल्क तेल और खाद्यान्न डिस्ट्रीब्यूटर। जीएसटी इनवॉइस और डोरस्टेप डिलीवरी।",
        "verified": True,
        "badge": "Fast Delivery"
    },
    {
        "id": "wholesaler_laxmi",
        "name": "Laxmi FMCG Distributors",
        "name_hindi": "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स",
        "name_hinglish": "Laxmi FMCG Distributors",
        "owner": "Mahesh Kumar",
        "phone": "+91 98991 33221",
        "location": "Sadar Bazar, Delhi",
        "location_hindi": "सदर बाजार, दिल्ली",
        "location_hinglish": "Sadar Bazar, Delhi",
        "distance_km": 3.4,
        "rating": 4.5,
        "review_count": 76,
        "delivery_estimate": "24 to 48 Hours",
        "delivery_estimate_hindi": "24 से 48 घंटे में",
        "delivery_estimate_hinglish": "24 se 48 ghante me",
        "min_order_value": 1800,
        "service_radius_km": 15.0,
        "categories": ["Soaps & Detergents", "Biscuits & Snacks", "Spices"],
        "categories_hindi": ["साबुन और डिटर्जेंट", "बिस्कुट और नमकीन", "मसाले"],
        "categories_hinglish": ["Sabun aur Detergent", "Biscuit aur Namkeen", "Masale"],
        "description_hinglish": "FMCG, soaps, detergents aur packaged grocery ke direct company dealer.",
        "description_hindi": "एफएमसीजी, साबुन, डिटर्जेंट और पैक्ड किराना के डायरेक्ट कंपनी डीलर।",
        "verified": True,
        "badge": "Wide Catalog"
    }
]

PRODUCTS = [
    # Sharma Traders Products
    {
        "id": "prod_sharma_atta_10kg",
        "wholesaler_id": "wholesaler_sharma",
        "wholesaler_name": "Sharma Traders",
        "wholesaler_name_hindi": "शर्मा ट्रेडर्स",
        "wholesaler_name_hinglish": "Sharma Traders",
        "category": "atta",
        "name_hinglish": "Chakki Fresh Sharbati Atta (10kg Bag)",
        "name_hindi": "चक्की फ्रेश शरबती आटा (10 किलो बोरी)",
        "description_hinglish": "100% MP Sharbati gehu se pisa taaza chakki atta. Roti naram aur fuli banti hai.",
        "description_hindi": "100% एमपी शरबती गेहूं से पिसा ताज़ा चक्की आटा। रोटी नरम और फूली बनती है।",
        "unit_hinglish": "bag (10kg)",
        "unit_hindi": "बोरी (10 किग्रा)",
        "price_per_unit": 380,
        "mrp": 440,
        "min_order_qty": 5,
        "stock_available": 140,
        "in_stock": True,
        "keywords": ["atta", "aata", "wheat flour", "chakki", "gehu", "आटा"],
        "image_url": "/static/images/products/atta.svg"
    },
    {
        "id": "prod_sharma_atta_25kg",
        "wholesaler_id": "wholesaler_sharma",
        "wholesaler_name": "Sharma Traders",
        "wholesaler_name_hindi": "शर्मा ट्रेडर्स",
        "wholesaler_name_hinglish": "Sharma Traders",
        "category": "atta",
        "name_hinglish": "MP Premium Atta (25kg Sack)",
        "name_hindi": "एमपी प्रीमियम आटा (25 किलो कट्टा)",
        "description_hinglish": "Badi 25kg bori, commercial aur kirana resale ke liye behtareen munafa.",
        "description_hindi": "बड़ी 25 किग्रा बोरी, कमर्शियल और किराना रीसेल के लिए बेहतरीन मुनाफा।",
        "unit_hinglish": "sack (25kg)",
        "unit_hindi": "कट्टा (25 किग्रा)",
        "price_per_unit": 920,
        "mrp": 1050,
        "min_order_qty": 2,
        "stock_available": 60,
        "in_stock": True,
        "keywords": ["atta", "aata", "25kg", "sack", "bori", "katta", "आटा"],
        "image_url": "/static/images/products/atta.svg"
    },
    {
        "id": "prod_sharma_sugar_50kg",
        "wholesaler_id": "wholesaler_sharma",
        "wholesaler_name": "Sharma Traders",
        "wholesaler_name_hindi": "शर्मा ट्रेडर्स",
        "wholesaler_name_hinglish": "Sharma Traders",
        "category": "sugar",
        "name_hinglish": "Madhur Pure Crystal Sugar (50kg Bag)",
        "name_hindi": "मधुर शुद्ध क्रिस्टल चीनी (50 किलो बोरी)",
        "description_hinglish": "Sulphur-free safed crystal cheeni, wholesale rate me.",
        "description_hindi": "सल्फर-फ्री सफेद क्रिस्टल चीनी, थोक भाव में।",
        "unit_hinglish": "bag (50kg)",
        "unit_hindi": "बोरी (50 किग्रा)",
        "price_per_unit": 2100,
        "mrp": 2350,
        "min_order_qty": 1,
        "stock_available": 75,
        "in_stock": True,
        "keywords": ["cheeni", "sugar", "chini", "shakkar", "चीनी"],
        "image_url": "/static/images/products/sugar.svg"
    },
    {
        "id": "prod_sharma_oil_15l",
        "wholesaler_id": "wholesaler_sharma",
        "wholesaler_name": "Sharma Traders",
        "wholesaler_name_hindi": "शर्मा ट्रेडर्स",
        "wholesaler_name_hinglish": "Sharma Traders",
        "category": "oil",
        "name_hinglish": "Fortune Kachi Ghani Mustard Oil (15L Tin)",
        "name_hindi": "फॉर्च्यून कच्ची घानी सरसों तेल (15 लीटर टिन)",
        "description_hinglish": "Teekha swaad aur shuddh kachi ghani sarson tel tin.",
        "description_hindi": "तीखा स्वाद और शुद्ध कच्ची घानी सरसों तेल टिन।",
        "unit_hinglish": "tin (15L)",
        "unit_hindi": "टिन (15 लीटर)",
        "price_per_unit": 1850,
        "mrp": 2100,
        "min_order_qty": 2,
        "stock_available": 40,
        "in_stock": True,
        "keywords": ["oil", "tel", "sarson", "mustard oil", "tin", "तेल"],
        "image_url": "/static/images/products/oil.svg"
    },

    # Gupta Kirana Wholesale Products
    {
        "id": "prod_gupta_atta_10kg",
        "wholesaler_id": "wholesaler_gupta",
        "wholesaler_name": "Gupta Kirana Wholesale",
        "wholesaler_name_hindi": "गुप्ता किराना होलसेल",
        "wholesaler_name_hinglish": "Gupta Kirana Wholesale",
        "category": "atta",
        "name_hinglish": "Sharbati Gold Chakki Atta (10kg Bag)",
        "name_hindi": "शरबती गोल्ड चक्की आटा (10 किलो बोरी)",
        "description_hinglish": "Gupta wholesale ka premium chuna hua gehu atta.",
        "description_hindi": "गुप्ता होलसेल का प्रीमियम चुना हुआ गेहूं आटा।",
        "unit_hinglish": "bag (10kg)",
        "unit_hindi": "बोरी (10 किग्रा)",
        "price_per_unit": 395,
        "mrp": 450,
        "min_order_qty": 5,
        "stock_available": 90,
        "in_stock": True,
        "keywords": ["atta", "aata", "wheat", "sharbati", "आटा"],
        "image_url": "/static/images/products/atta.svg"
    },
    {
        "id": "prod_gupta_sugar_1kg_pack",
        "wholesaler_id": "wholesaler_gupta",
        "wholesaler_name": "Gupta Kirana Wholesale",
        "wholesaler_name_hindi": "गुप्ता किराना होलसेल",
        "wholesaler_name_hinglish": "Gupta Kirana Wholesale",
        "category": "sugar",
        "name_hinglish": "Madhur Sugar 1kg (Bundle of 10 Packets)",
        "name_hindi": "मधुर चीनी 1 किग्रा (10 पैकेट का बंडल)",
        "description_hinglish": "Ready retail pack, direct dukan par bechne ke liye 10 packet bundle.",
        "description_hindi": "रेडी रिटेल पैक, सीधे दुकान पर बेचने के लिए 10 पैकेट बंडल।",
        "unit_hinglish": "bundle (10 packets)",
        "unit_hindi": "बंडल (10 पैकेट)",
        "price_per_unit": 430,
        "mrp": 480,
        "min_order_qty": 2,
        "stock_available": 110,
        "in_stock": True,
        "keywords": ["cheeni", "sugar", "packet", "chini", "चीनी"],
        "image_url": "/static/images/products/sugar.svg"
    },
    {
        "id": "prod_gupta_dal_toor",
        "wholesaler_id": "wholesaler_gupta",
        "wholesaler_name": "Gupta Kirana Wholesale",
        "wholesaler_name_hindi": "गुप्ता किराना होलसेल",
        "wholesaler_name_hinglish": "Gupta Kirana Wholesale",
        "category": "pulses",
        "name_hinglish": "Desi Toor / Arhar Dal (30kg Bag)",
        "name_hindi": "देसी तूर / अरहर दाल (30 किलो बोरी)",
        "description_hinglish": "Unpolished desi arhar daal, chamakdaar aur swadisht.",
        "description_hindi": "अनपॉलिश देसी अरहर दाल, चमकदार और स्वादिष्ट।",
        "unit_hinglish": "bag (30kg)",
        "unit_hindi": "बोरी (30 किग्रा)",
        "price_per_unit": 3900,
        "mrp": 4350,
        "min_order_qty": 1,
        "stock_available": 35,
        "in_stock": True,
        "keywords": ["dal", "daal", "toor", "arhar", "दाल"],
        "image_url": "/static/images/products/pulses.svg"
    },

    # Bharat Provisions Products
    {
        "id": "prod_bharat_atta_10kg",
        "wholesaler_id": "wholesaler_bharat",
        "wholesaler_name": "Bharat Provisions & Oils",
        "wholesaler_name_hindi": "भारत प्रोविजन्स एंड ऑयल्स",
        "wholesaler_name_hinglish": "Bharat Provisions & Oils",
        "category": "atta",
        "name_hinglish": "Ashoka Shuddh Atta (10kg Bag)",
        "name_hindi": "अशोका शुद्ध आटा (10 किलो बोरी)",
        "description_hinglish": "Bulk kirana supply ke liye sabse kifayati rate.",
        "description_hindi": "थोक किराना आपूर्ति के लिए सबसे किफायती रेट।",
        "unit_hinglish": "bag (10kg)",
        "unit_hindi": "बोरी (10 किग्रा)",
        "price_per_unit": 375,
        "mrp": 430,
        "min_order_qty": 10,
        "stock_available": 200,
        "in_stock": True,
        "keywords": ["atta", "aata", "ashoka", "flour", "आटा"],
        "image_url": "/static/images/products/atta.svg"
    },
    {
        "id": "prod_bharat_rice_basmati",
        "wholesaler_id": "wholesaler_bharat",
        "wholesaler_name": "Bharat Provisions & Oils",
        "wholesaler_name_hindi": "भारत प्रोविजन्स एंड ऑयल्स",
        "wholesaler_name_hinglish": "Bharat Provisions & Oils",
        "category": "rice",
        "name_hinglish": "Rozana Basmati Rice (25kg Bag)",
        "name_hindi": "रोजाना बासमती चावल (25 किलो बोरी)",
        "description_hinglish": "Lamba dana aur sugandhit khushboo, rozana upyog ke liye.",
        "description_hindi": "लंबा दाना और सुगंधित खुशबू, रोजाना उपयोग के लिए।",
        "unit_hinglish": "bag (25kg)",
        "unit_hindi": "बोरी (25 किग्रा)",
        "price_per_unit": 1850,
        "mrp": 2150,
        "min_order_qty": 2,
        "stock_available": 50,
        "in_stock": True,
        "keywords": ["rice", "chawal", "basmati", "चावल"],
        "image_url": "/static/images/products/rice.svg"
    },

    # Laxmi FMCG Products
    {
        "id": "prod_laxmi_soap_dettol",
        "wholesaler_id": "wholesaler_laxmi",
        "wholesaler_name": "Laxmi FMCG Distributors",
        "wholesaler_name_hindi": "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स",
        "wholesaler_name_hinglish": "Laxmi FMCG Distributors",
        "category": "personal_care",
        "name_hinglish": "Dettol Original Soap 125g (Case of 36 Bars)",
        "name_hindi": "डेटॉल ओरिजिनल साबुन 125 ग्राम (36 बार का केस)",
        "description_hinglish": "99.9% kitanu se suraksha, standard distributor carton.",
        "description_hindi": "99.9% कीटाणुओं से सुरक्षा, स्टैंडर्ड डिस्ट्रीब्यूटर कार्टन।",
        "unit_hinglish": "case (36 bars)",
        "unit_hindi": "केस (36 साबुन)",
        "price_per_unit": 1440,
        "mrp": 1620,
        "min_order_qty": 1,
        "stock_available": 45,
        "in_stock": True,
        "keywords": ["soap", "sabun", "dettol", "साबुन"],
        "image_url": "/static/images/products/soap.svg"
    }
]

# Kirana Shop's own internal inventory (Shelf and stockroom)
INVENTORY = [
    {
        "id": "inv_atta_1",
        "name_hinglish": "Aashirvaad Shuddh Chakki Atta (5kg)",
        "name_hindi": "आशीर्वाद शुद्ध चक्की आटा (5 किग्रा)",
        "category": "atta",
        "current_stock": 8,
        "unit_hinglish": "packets",
        "unit_hindi": "पैकेट",
        "low_stock_threshold": 10,
        "is_low_stock": True,
        "cost_price": 210,
        "selling_price": 245,
        "expiry_date": "2027-03-15",
        "batch_no": "AASH-26-881",
        "supplier_wholesaler": "Sharma Traders"
    },
    {
        "id": "inv_cheeni_1",
        "name_hinglish": "Madhur Pure Crystal Sugar (1kg)",
        "name_hindi": "मधुर शुद्ध चीनी (1 किग्रा)",
        "category": "sugar",
        "current_stock": 4,  # Triggers: "Cheeni ke kitne packet bache hain?" -> 4 packets!
        "unit_hinglish": "packets",
        "unit_hindi": "पैकेट",
        "low_stock_threshold": 15,
        "is_low_stock": True,
        "cost_price": 42,
        "selling_price": 48,
        "expiry_date": "2027-04-10",
        "batch_no": "MDH-26-104",
        "supplier_wholesaler": "Sharma Traders"
    },
    {
        "id": "inv_milk_1",
        "name_hinglish": "Amul Taaza Toned Milk (Carton 1L)",
        "name_hindi": "अमूल ताज़ा टोंड दूध (1 लीटर कार्टन)",
        "category": "dairy",
        "current_stock": 18,
        "unit_hinglish": "cartons",
        "unit_hindi": "कार्टन",
        "low_stock_threshold": 8,
        "is_low_stock": False,
        "cost_price": 64,
        "selling_price": 72,
        "expiry_date": "2026-12-18",  # EXPIRES NEXT MONTH (~3 weeks away!)
        "is_expiring_soon": True,
        "batch_no": "AMUL-TZ-992",
        "supplier_wholesaler": "Laxmi FMCG Distributors"
    },
    {
        "id": "inv_bread_1",
        "name_hinglish": "Britannia Whole Wheat Bread (400g)",
        "name_hindi": "ब्रिटानिया होल व्हीट ब्रेड (400 ग्राम)",
        "category": "bakery",
        "current_stock": 12,
        "unit_hinglish": "loaves",
        "unit_hindi": "पैकेट",
        "low_stock_threshold": 6,
        "is_low_stock": False,
        "cost_price": 38,
        "selling_price": 45,
        "expiry_date": "2026-12-08",  # EXPIRES NEXT MONTH (~10 days away!)
        "is_expiring_soon": True,
        "batch_no": "BRIT-WW-402",
        "supplier_wholesaler": "Laxmi FMCG Distributors"
    },
    {
        "id": "inv_oil_1",
        "name_hinglish": "Fortune Kachi Ghani Mustard Oil (1L)",
        "name_hindi": "फॉर्च्यून कच्ची घानी सरसों तेल (1 लीटर)",
        "category": "oil",
        "current_stock": 22,
        "unit_hinglish": "bottles",
        "unit_hindi": "बोतल",
        "low_stock_threshold": 10,
        "is_low_stock": False,
        "cost_price": 132,
        "selling_price": 150,
        "expiry_date": "2027-08-20",
        "is_expiring_soon": False,
        "batch_no": "FORT-KG-771",
        "supplier_wholesaler": "Sharma Traders"
    },
    {
        "id": "inv_dal_1",
        "name_hinglish": "Tata Sampann Toor Dal (1kg)",
        "name_hindi": "टाटा सम्पन्न तूर दाल (1 किग्रा)",
        "category": "pulses",
        "current_stock": 7,
        "unit_hinglish": "packets",
        "unit_hindi": "पैकेट",
        "low_stock_threshold": 12,
        "is_low_stock": True,
        "cost_price": 145,
        "selling_price": 165,
        "expiry_date": "2027-06-15",
        "is_expiring_soon": False,
        "batch_no": "TATA-TD-301",
        "supplier_wholesaler": "Gupta Kirana Wholesale"
    },
    {
        "id": "inv_rice_1",
        "name_hinglish": "India Gate Basmati Rice Feast (1kg)",
        "name_hindi": "इंडिया गेट बासमती चावल फीस्ट (1 किग्रा)",
        "category": "rice",
        "current_stock": 25,
        "unit_hinglish": "packets",
        "unit_hindi": "पैकेट",
        "low_stock_threshold": 10,
        "is_low_stock": False,
        "cost_price": 95,
        "selling_price": 115,
        "expiry_date": "2027-10-30",
        "is_expiring_soon": False,
        "batch_no": "ING-FST-904",
        "supplier_wholesaler": "Bharat Provisions & Oils"
    },
    {
        "id": "inv_soap_1",
        "name_hinglish": "Lifebuoy Total Germ Protection (125g)",
        "name_hindi": "लाइफ़बॉय टोटल जर्म प्रोटेक्शन (125 ग्राम)",
        "category": "personal_care",
        "current_stock": 35,
        "unit_hinglish": "bars",
        "unit_hindi": "साबुन",
        "low_stock_threshold": 15,
        "is_low_stock": False,
        "cost_price": 32,
        "selling_price": 38,
        "expiry_date": "2027-11-20",
        "is_expiring_soon": False,
        "batch_no": "LBY-TOT-512",
        "supplier_wholesaler": "Laxmi FMCG Distributors"
    }
]

# Customer Passbook / Udhaar Records
PASSBOOK = [
    {
        "id": "cust_ramesh",
        "customer_name": "Ramesh Kumar",
        "customer_name_hindi": "रमेश कुमार",
        "customer_name_hinglish": "Ramesh Kumar",
        "phone": "+91 98234 56789",
        "address": "Gali No. 4, Model Town",
        "udhaar_balance": 850,
        "status": "overdue",
        "borrowed_items": [
            {
                "id": "item_r1",
                "item_hinglish": "2 crate cold drink botal (Borrowed)",
                "item_hindi": "2 क्रेट कोल्ड ड्रिंक खाली बोतल (उधार सामान)",
                "qty": 2,
                "borrow_date": "2026-11-20",
                "due_date": "2026-11-28",
                "status": "pending_return",
                "is_material_item": True
            },
            {
                "id": "item_r2",
                "item_hinglish": "Aashirvaad Atta 5kg packet",
                "item_hindi": "आशीर्वाद आटा 5 किग्रा पैकेट",
                "amount": 225,
                "date": "2026-11-22",
                "is_material_item": False
            },
            {
                "id": "item_r3",
                "item_hinglish": "1kg Basmati Rice & 1L Mustard Oil",
                "item_hindi": "1 किग्रा बासमती चावल और 1 लीटर सरसों तेल",
                "amount": 625,
                "date": "2026-11-24",
                "is_material_item": False
            }
        ],
        "payment_history": [
            {
                "amount": 300,
                "date": "2026-11-15",
                "method": "Cash",
                "note_hinglish": "Purana udhaar aadha lauta diya",
                "note_hindi": "पुराना उधार आधा लौटा दिया"
            }
        ],
        "whatsapp_reminder_template": {
            "message_hinglish": "Namaste Ramesh ji, DukaanSaathi Kirana se nivedan hai: Aapka kul udhaar baaki ₹{balance} hai aur 2 crate cold drink botal lautani baaki hain. Kripya dukan par aakar hisab clear karein. Dhanyawad!",
            "message_hindi": "नमस्ते रमेश जी, दुकानसाथी किराना से निवेदन है: आपका कुल उधार ₹{balance} बकाया है और 2 क्रेट कोल्ड ड्रिंक बोतल लौटाना बाकी है। कृपया दुकान पर आकर हिसाब पूरा करें। धन्यवाद!"
        }
    },
    {
        "id": "cust_suresh",
        "customer_name": "Suresh Verma",
        "customer_name_hindi": "सुरेश वर्मा",
        "customer_name_hinglish": "Suresh Verma",
        "phone": "+91 97112 34567",
        "address": "Near Shiv Mandir, Main Road",
        "udhaar_balance": 1200,
        "status": "overdue",
        "borrowed_items": [
            {
                "id": "item_s1",
                "item_hinglish": "3 Dudh ke Plastic Crate (Borrowed crates)",
                "item_hindi": "3 दूध के प्लास्टिक क्रेट (उधार सामान)",
                "qty": 3,
                "borrow_date": "2026-11-15",
                "due_date": "2026-11-25",
                "status": "overdue_return",
                "is_material_item": True
            },
            {
                "id": "item_s2",
                "item_hinglish": "Kirana grocery samaan (Cheeni, Chai patti, Desi Ghee)",
                "item_hindi": "किराना सामान (चीनी, चाय पत्ती, देसी घी)",
                "amount": 1200,
                "date": "2026-11-18",
                "is_material_item": False
            }
        ],
        "payment_history": [],
        "whatsapp_reminder_template": {
            "message_hinglish": "Namaste Suresh ji, DukaanSaathi Kirana se yaad dila rahe hain: Aapke paas hamare 3 Dudh ke Plastic Crate udhaar hain jo 25 Nov tak lautane the, aur ₹1200 ka udhaar baaki hai. Kripya samaan lauta kar payment karein. Dhanyawad!",
            "message_hindi": "नमस्ते सुरेश जी, दुकानसाथी किराना से याद दिला रहे हैं: आपके पास हमारे 3 दूध के प्लास्टिक क्रेट उधार हैं जो 25 नवंबर तक लौटाने थे, और ₹1200 का उधार बकाया है। कृपया सामान लौटाकर भुगतान करें। धन्यवाद!"
        }
    },
    {
        "id": "cust_pooja",
        "customer_name": "Pooja Sharma",
        "customer_name_hindi": "पूजा शर्मा",
        "customer_name_hinglish": "Pooja Sharma",
        "phone": "+91 99887 66554",
        "address": "Flat 202, Shanti Apartments",
        "udhaar_balance": 420,
        "status": "active",
        "borrowed_items": [
            {
                "id": "item_p1",
                "item_hinglish": "Everest Garam Masala & Haldi Powder",
                "item_hindi": "एवरेस्ट गरम मसाला और हल्दी पाउडर",
                "amount": 420,
                "date": "2026-11-25",
                "is_material_item": False
            }
        ],
        "payment_history": [
            {
                "amount": 500,
                "date": "2026-11-10",
                "method": "UPI",
                "note_hinglish": "GPay se payment ki thi",
                "note_hindi": "जीपे से भुगतान किया था"
            }
        ],
        "whatsapp_reminder_template": {
            "message_hinglish": "Namaste Pooja ji, aapka dukan ka baaki bill ₹{balance} hai. Agle hafte aate waqt clear kar dijiyega. Dhanyawad!",
            "message_hindi": "नमस्ते पूजा जी, आपका दुकान का बकाया बिल ₹{balance} है। अगले हफ्ते आते समय चुकता कर दीजिएगा। धन्यवाद!"
        }
    },
    {
        "id": "cust_vikram",
        "customer_name": "Vikram Singh",
        "customer_name_hindi": "विक्रम सिंह",
        "customer_name_hinglish": "Vikram Singh",
        "phone": "+91 98101 23456",
        "address": "Sector 9, Pocket B",
        "udhaar_balance": 0,
        "status": "all_cleared",
        "borrowed_items": [],
        "payment_history": [
            {
                "amount": 1450,
                "date": "2026-11-26",
                "method": "Cash",
                "note_hinglish": "Pura hisab chukta kiya",
                "note_hindi": "पूरा हिसाब चुकता किया"
            }
        ],
        "whatsapp_reminder_template": {
            "message_hinglish": "Namaste Vikram ji, aapka pura hisab clear hai. Bahut bahut dhanyawad!",
            "message_hindi": "नमस्ते विक्रम जी, आपका पूरा हिसाब चुकता है। बहुत-बहुत धन्यवाद!"
        }
    }
]

# Initial Sample Orders
ORDERS = [
    {
        "id": "ORD-2026-101",
        "order_number": "ORD-101",
        "created_at": "2026-11-27T10:15:00Z",
        "wholesaler_id": "wholesaler_sharma",
        "wholesaler_name": "Sharma Traders",
        "wholesaler_name_hindi": "शर्मा ट्रेडर्स",
        "wholesaler_name_hinglish": "Sharma Traders",
        "kirana_name": "Jai Durga Kirana Store",
        "kirana_phone": "+91 98111 22334",
        "kirana_address": "Shop 12, Main Market, Model Town",
        "items": [
            {
                "product_id": "prod_sharma_atta_10kg",
                "name_hinglish": "Chakki Fresh Sharbati Atta (10kg Bag)",
                "name_hindi": "चक्की फ्रेश शरबती आटा (10 किलो बोरी)",
                "quantity": 5,
                "unit_hinglish": "bag (10kg)",
                "unit_hindi": "बोरी (10 किग्रा)",
                "unit_price": 380,
                "total_price": 1900
            }
        ],
        "subtotal": 1900,
        "delivery_fee": 0,
        "total_amount": 1900,
        "status": "pending",  # Can be accepted by Wholesaler!
        "status_history": [
            {
                "status": "pending",
                "timestamp": "2026-11-27T10:15:00Z",
                "note_hinglish": "Order kirana dukan se place kiya gaya.",
                "note_hindi": "ऑर्डर किराना दुकान से दर्ज किया गया।"
            }
        ],
        "payment_method": "Pay on Delivery (Cash/UPI)",
        "estimated_delivery": "Today (2-4 hrs)",
        "estimated_delivery_hindi": "आज ही (2-4 घंटे में)",
        "estimated_delivery_hinglish": "Same Day (2-4 ghante me)",
        "created_via": "voice"
    },
    {
        "id": "ORD-2026-100",
        "order_number": "ORD-100",
        "created_at": "2026-11-26T14:20:00Z",
        "wholesaler_id": "wholesaler_gupta",
        "wholesaler_name": "Gupta Kirana Wholesale",
        "wholesaler_name_hindi": "गुप्ता किराना होलसेल",
        "wholesaler_name_hinglish": "Gupta Kirana Wholesale",
        "kirana_name": "Jai Durga Kirana Store",
        "kirana_phone": "+91 98111 22334",
        "kirana_address": "Shop 12, Main Market, Model Town",
        "items": [
            {
                "product_id": "prod_gupta_dal_toor",
                "name_hinglish": "Desi Toor / Arhar Dal (30kg Bag)",
                "name_hindi": "देसी तूर / अरहर दाल (30 किलो बोरी)",
                "quantity": 1,
                "unit_hinglish": "bag (30kg)",
                "unit_hindi": "बोरी (30 किग्रा)",
                "unit_price": 3900,
                "total_price": 3900
            }
        ],
        "subtotal": 3900,
        "delivery_fee": 0,
        "total_amount": 3900,
        "status": "delivered",
        "status_history": [
            {
                "status": "pending",
                "timestamp": "2026-11-26T14:20:00Z",
                "note_hinglish": "Order placed",
                "note_hindi": "ऑर्डर दर्ज हुआ"
            },
            {
                "status": "accepted",
                "timestamp": "2026-11-26T14:35:00Z",
                "note_hinglish": "Order accepted by Gupta Wholesaler",
                "note_hindi": "गुप्ता होलसेलर द्वारा स्वीकार किया गया"
            },
            {
                "status": "out_for_delivery",
                "timestamp": "2026-11-26T16:00:00Z",
                "note_hinglish": "Out for delivery with Tempo Driver",
                "note_hindi": "डिलीवरी टेम्पो से निकल चुका है"
            },
            {
                "status": "delivered",
                "timestamp": "2026-11-26T17:45:00Z",
                "note_hinglish": "Order delivered and payment received",
                "note_hindi": "ऑर्डर डिलीवर हुआ और भुगतान प्राप्त हुआ"
            }
        ],
        "payment_method": "UPI",
        "estimated_delivery": "Delivered",
        "estimated_delivery_hindi": "डिलीवर हो चुका",
        "estimated_delivery_hinglish": "Deliver ho chuka",
        "created_via": "manual"
    }
]
