/**
 * DukaanSaathi - Client-Side Bilingual Seed Data
 * All phone numbers are clearly fake (90000 00xxx) for demo safety.
 * Each of the 12 wholesalers carries 6-8 realistic wholesale products.
 */

(function (global) {
  function relativeIsoDate(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function relativeIsoDateTime(hoursOffset) {
    const d = new Date(Date.now() + hoursOffset * 3600 * 1000);
    return d.toISOString();
  }

  function makeItem(id, wId, wName, wNameHi, category, nameEn, nameHi, unitEn, unitHi, price, mrp, moq, stock, keywords, descEn = '', descHi = '') {
    return {
      id,
      wholesaler_id: wId,
      wholesaler_name: wName,
      wholesaler_name_hindi: wNameHi,
      wholesaler_name_hinglish: wName,
      category,
      name_hinglish: nameEn,
      name_hindi: nameHi,
      description_hinglish: descEn || `${nameEn} wholesale pack from ${wName}.`,
      description_hindi: descHi || `${wNameHi} से थोक पैक: ${nameHi}।`,
      unit_hinglish: unitEn,
      unit_hindi: unitHi,
      price_per_unit: price,
      mrp,
      min_order_qty: moq,
      stock_available: stock,
      in_stock: stock > 0,
      keywords
    };
  }

  const WHOLESALERS = [
    {
      id: "wholesaler_sharma",
      name: "Sharma Traders",
      name_hindi: "शर्मा ट्रेडर्स (चक्की आटा मिल)",
      name_hinglish: "Sharma Traders (Chakki Atta Mill)",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक मंडी (Wholesale Mandi)",
      owner: "Rameshwar Sharma",
      phone: "+91 90000 00101",
      location: "Chawri Bazar, Old Delhi",
      location_hindi: "चावड़ी बाजार, पुरानी दिल्ली",
      location_hinglish: "Chawri Bazar, Old Delhi",
      distance_km: 1.4,
      rating: 4.8,
      review_count: 142,
      delivery_estimate: "Same Day (2-4 hrs)",
      delivery_estimate_hindi: "आज ही (2-4 घंटे में डिलीवरी)",
      delivery_estimate_hinglish: "Same Day (2-4 hrs)",
      min_order_value: 1500,
      service_radius_km: 8.0,
      categories: ["Flour & Grains", "Atta & Grains", "Sugar & Salt", "Oils & Ghee"],
      categories_hindi: ["आटा और अनाज", "चीनी और नमक", "तेल और घी"],
      description_hinglish: "Old Delhi's trusted chakki flour and grain wholesaler. Direct mill supplies with wholesale bulk discounts.",
      description_hindi: "पुरानी दिल्ली का सबसे विश्वसनीय चक्की आटा, मैदा और सूजी थोक विक्रेता। सीधा मिल से डिलीवरी।",
      verified: true,
      badge: "Top Rated Mandi"
    },
    {
      id: "wholesaler_gupta",
      name: "Gupta Kirana Wholesale",
      name_hindi: "गुप्ता किराना व दाल होलसेल",
      name_hinglish: "Gupta Kirana & Dal Wholesale",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक मंडी (Wholesale Mandi)",
      owner: "Suresh Gupta",
      phone: "+91 90000 00102",
      location: "Chandni Chowk, Delhi",
      location_hindi: "चांदनी चौक, दिल्ली",
      location_hinglish: "Chandni Chowk, Delhi",
      distance_km: 2.1,
      rating: 4.6,
      review_count: 98,
      delivery_estimate: "Next Day Morning",
      delivery_estimate_hindi: "कल सुबह डिलीवरी",
      delivery_estimate_hinglish: "Next Day Morning",
      min_order_value: 2000,
      service_radius_km: 10.0,
      categories: ["Sugar & Salt", "Pulses & Dal", "Flour & Grains"],
      categories_hindi: ["चीनी और नमक", "दालें व चना", "आटा और अनाज"],
      description_hinglish: "All branded grocery items, unpolished pulses and premium sugar at competitive wholesale rates.",
      description_hindi: "सभी ब्रांडेड किराना सामान, अनपॉलिश दालें, चीनी और नमक सर्वोत्तम थोक दरों पर उपलब्ध।",
      verified: true,
      badge: "Best Prices"
    },
    {
      id: "wholesaler_bharat",
      name: "Bharat Provisions & Oils",
      name_hindi: "भारत प्रोविजन्स एंड ऑयल्स",
      name_hinglish: "Bharat Provisions & Oils",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक मंडी (Wholesale Mandi)",
      owner: "Bharat Bhushan",
      phone: "+91 90000 00103",
      location: "Khari Baoli, Delhi",
      location_hindi: "खारी बावली, दिल्ली",
      location_hinglish: "Khari Baoli, Delhi",
      distance_km: 2.8,
      rating: 4.7,
      review_count: 115,
      delivery_estimate: "Same Day (4-6 hrs)",
      delivery_estimate_hindi: "आज ही (4-6 घंटे में)",
      delivery_estimate_hinglish: "Same Day (4-6 hrs)",
      min_order_value: 2500,
      service_radius_km: 12.0,
      categories: ["Oils & Pure Ghee", "Cooking Oils", "Basmati Rice"],
      categories_hindi: ["खाने का तेल", "शुद्ध देसी घी", "बासमती चावल"],
      description_hinglish: "Khari Baoli's premier distributor for bulk cooking oils, vanaspati and pure ghee with doorstep delivery.",
      description_hindi: "खारी बावली का थोक सरसों तेल, रिफाइंड तेल और शुद्ध देसी घी डिस्ट्रीब्यूटर। डोरस्टेप डिलीवरी।",
      verified: true,
      badge: "Oil Specialist"
    },
    {
      id: "wholesaler_laxmi",
      name: "Laxmi FMCG Distributors",
      name_hindi: "लक्ष्मी एफएमसीजी व साबुन डिस्ट्रीब्यूटर",
      name_hinglish: "Laxmi FMCG & Soap Distributors",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक एजेंसी (FMCG Agency)",
      owner: "Mahesh Kumar",
      phone: "+91 90000 00104",
      location: "Sadar Bazar, Delhi",
      location_hindi: "सदर बाजार, दिल्ली",
      location_hinglish: "Sadar Bazar, Delhi",
      distance_km: 3.4,
      rating: 4.5,
      review_count: 76,
      delivery_estimate: "24 to 48 Hours",
      delivery_estimate_hindi: "24 से 48 घंटे में",
      delivery_estimate_hinglish: "24 to 48 Hours",
      min_order_value: 1800,
      service_radius_km: 15.0,
      categories: ["Soaps & Detergents", "Cleaning", "Personal Care"],
      categories_hindi: ["साबुन और डिटर्जेंट", "सफाई का सामान", "पर्सनल केयर"],
      description_hinglish: "Direct authorized FMCG distributor for HUL, Lifebuoy, Surf Excel and Dettol with high retail margins.",
      description_hindi: "हिंदुस्तान यूनिलीवर, लाइफबॉय, सर्फ एक्सेल और डेटॉल के डायरेक्ट कंपनी डिस्ट्रीब्यूटर।",
      verified: true,
      badge: "Wide FMCG Catalog"
    },
    {
      id: "supplier_haldiram",
      name: "Haldiram's Direct Express",
      name_hindi: "हल्दीराम डायरेक्ट एक्सप्रेस (ऑनलाइन फ़ूड डिलीवरी)",
      name_hinglish: "Haldiram's Direct Express (Online Food Delivery)",
      supplier_type: "express_delivery",
      delivery_type_badge: "⚡ ऑनलाइन एक्सप्रेस डिलीवरी (45 मिनट)",
      owner: "Haldiram B2B Hub",
      phone: "+91 90000 00105",
      location: "Daryaganj, Delhi",
      location_hindi: "दरियागंज / कनॉट प्लेस, दिल्ली",
      location_hinglish: "Daryaganj / Connaught Place, Delhi",
      distance_km: 1.8,
      rating: 4.9,
      review_count: 310,
      delivery_estimate: "Express (45 Mins)",
      delivery_estimate_hindi: "एक्सप्रेस 45 मिनट में डिलीवरी",
      delivery_estimate_hinglish: "Express (45 Mins)",
      min_order_value: 800,
      service_radius_km: 6.0,
      categories: ["Namkeen & Snacks", "Sweets & Mithai", "Packaged Food"],
      categories_hindi: ["नमकीन व भुजिया", "रसगुल्ला व डिब्बाबंद मिठाई", "पैक्ड स्नैक्स"],
      description_hinglish: "Express online delivery hub for authentic Haldiram savouries, spongy rasgulla tins and snacks in 45 minutes.",
      description_hindi: "किराना दुकानों के लिए हल्दीराम नमकीन और मिठाई की 45 मिनट की ऑनलाइन एक्सप्रेस डिलीवरी सेवा।",
      verified: true,
      badge: "⚡ 45 Min Express"
    },
    {
      id: "supplier_bikaner",
      name: "Bikanervala Sweets & Namkeen Hub",
      name_hindi: "बीकानेरवाला स्वीट्स एंड नमकीन हब",
      name_hinglish: "Bikanervala Sweets & Namkeen Hub",
      supplier_type: "express_delivery",
      delivery_type_badge: "⚡ ऑनलाइन फ़ूड डिलीवरी (60 मिनट)",
      owner: "Ratan Agarwal",
      phone: "+91 90000 00106",
      location: "Karol Bagh, Delhi",
      location_hindi: "करोल बाग, दिल्ली",
      location_hinglish: "Karol Bagh, Delhi",
      distance_km: 2.3,
      rating: 4.8,
      review_count: 224,
      delivery_estimate: "Express (60 Mins)",
      delivery_estimate_hindi: "एक्सप्रेस 60 मिनट में डिलीवरी",
      delivery_estimate_hinglish: "Express (60 Mins)",
      min_order_value: 1000,
      service_radius_km: 8.0,
      categories: ["Namkeen & Sev", "Sweets & Mithai", "Snacks"],
      categories_hindi: ["रतलामी सेव व नमकीन", "काजू कतली व गुलाब जामुन", "स्नैक्स"],
      description_hinglish: "Wholesale distributor for famous Bikanervala Ratlami sev, sweet mixtures, tinned gulab jamun and confectionery.",
      description_hindi: "बीकानेरवाला की मशहूर रतलामी सेव, खट्टा मीठा, गुलाब जामुन और काजू कतली की ताज़ा ऑनलाइन डिलीवरी।",
      verified: true,
      badge: "⚡ Express Sweets"
    },
    {
      id: "wholesaler_everest",
      name: "Everest & MDH Spices Mandi",
      name_hindi: "एवरेस्ट व एमडीएच मसाला मंडी",
      name_hinglish: "Everest & MDH Spices Mandi",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक मसाला मंडी (Spices Mandi)",
      owner: "Jagdish Masala Wale",
      phone: "+91 90000 00107",
      location: "Khari Baoli Spices Market, Delhi",
      location_hindi: "खारी बावली मसाला मार्केट, दिल्ली",
      location_hinglish: "Khari Baoli Spices Market, Delhi",
      distance_km: 2.5,
      rating: 4.9,
      review_count: 185,
      delivery_estimate: "Same Day (3-5 hrs)",
      delivery_estimate_hindi: "आज ही (3-5 घंटे में)",
      delivery_estimate_hinglish: "Same Day (3-5 hrs)",
      min_order_value: 1200,
      service_radius_km: 12.0,
      categories: ["Spices & Masala", "Haldi & Mirchi", "Whole Spices"],
      categories_hindi: ["हल्दी व लाल मिर्च", "धनिया व गरम मसाले", "साबुत जीरा"],
      description_hinglish: "Authentic wholesale mandi hub for packaged MDH, Everest and Catch spices, whole cumin and turmeric.",
      description_hindi: "एशिया की सबसे बड़ी मसाला मार्केट से एमडीएच, एवरेस्ट, कैच और साबुत जीरे के असली थोक भाव।",
      verified: true,
      badge: "Spices Authority"
    },
    {
      id: "wholesaler_royal_rice",
      name: "Royal Basmati Rice & Grain Depot",
      name_hindi: "रॉयल बासमती राइस व अनाज डिपो",
      name_hinglish: "Royal Basmati Rice & Grain Depot",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 थोक चावल मंडी (Rice Mandi)",
      owner: "Gurpreet Singh",
      phone: "+91 90000 00108",
      location: "Naya Bazar Rice Mandi, Delhi",
      location_hindi: "नया बाजार चावल मंडी, दिल्ली",
      location_hinglish: "Naya Bazar Rice Mandi, Delhi",
      distance_km: 2.9,
      rating: 4.7,
      review_count: 92,
      delivery_estimate: "Same Day (4 hrs)",
      delivery_estimate_hindi: "आज ही (4 घंटे में)",
      delivery_estimate_hinglish: "Same Day (4 hrs)",
      min_order_value: 2500,
      service_radius_km: 14.0,
      categories: ["Basmati Rice", "Flour & Grains", "Poha & Grains"],
      categories_hindi: ["बासमती चावल", "कोलम चावल", "पोहा व दलिया"],
      description_hinglish: "Dedicated grain depot stocking India Gate, Rozana Basmati and Sona Masoori in 25kg and 50kg wholesale bags.",
      description_hindi: "इंडिया गेट, रोजाना, सोना मसूरी और कमर्शियल चावल की 25 किलो और 50 किलो थोक बोरियां।",
      verified: true,
      badge: "Grain Mandi Direct"
    },
    {
      id: "supplier_dairyfresh",
      name: "DairyFresh & Amul Milk Express",
      name_hindi: "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस",
      name_hinglish: "DairyFresh & Amul Milk Express",
      supplier_type: "express_delivery",
      delivery_type_badge: "⚡ ताज़ा डेयरी एक्सप्रेस (30 मिनट)",
      owner: "Vinod Yadav",
      phone: "+91 90000 00109",
      location: "Anand Vihar, Delhi",
      location_hindi: "आनंद विहार, दिल्ली",
      location_hinglish: "Anand Vihar, Delhi",
      distance_km: 1.2,
      rating: 4.9,
      review_count: 280,
      delivery_estimate: "Instant (30 Mins)",
      delivery_estimate_hindi: "तुरंत 30 मिनट में डिलीवरी",
      delivery_estimate_hinglish: "Instant (30 Mins)",
      min_order_value: 500,
      service_radius_km: 5.0,
      categories: ["Dairy & Milk", "Butter & Cheese", "Fresh Paneer"],
      categories_hindi: ["दूध की क्रेट", "अमूल मक्खन व चीज़", "ताज़ा पनीर"],
      description_hinglish: "Early morning daily express delivery for Amul milk crates, butter bricks and fresh paneer within 30 minutes.",
      description_hindi: "अमूल ताज़ा और गोल्ड दूध के पाउच क्रेट, मक्खन और पनीर की 30 मिनट में दुकान पर तेज़ डिलीवरी।",
      verified: true,
      badge: "⚡ 30 Min Dairy"
    },
    {
      id: "wholesaler_biscuit",
      name: "Parle & Britannia Biscuits Agency",
      name_hindi: "पारले व ब्रिटानिया बिस्कुट एजेंसी",
      name_hinglish: "Parle & Britannia Biscuits Agency",
      supplier_type: "wholesale_mandi",
      delivery_type_badge: "🚚 एजेंसी सप्लाई (Biscuits Agency)",
      owner: "Ashok Mittal",
      phone: "+91 90000 00110",
      location: "Shahdara Industrial Area, Delhi",
      location_hindi: "शाहदरा, दिल्ली",
      location_hinglish: "Shahdara, Delhi",
      distance_km: 2.0,
      rating: 4.6,
      review_count: 88,
      delivery_estimate: "Same Day (2-3 hrs)",
      delivery_estimate_hindi: "आज ही (2-3 घंटे में)",
      delivery_estimate_hinglish: "Same Day (2-3 hrs)",
      min_order_value: 1500,
      service_radius_km: 9.0,
      categories: ["Biscuits & Bakery", "Bakery Rusk", "Snacks"],
      categories_hindi: ["पारले-जी व गुड डे", "ब्रिटानिया रस्क व टोस्ट", "स्नैक्स"],
      description_hinglish: "Authorized wholesale distributor for Parle-G, Good Day, Marie, Bourbon and Britannia bakery rusks by carton.",
      description_hindi: "पारले-जी, गुड डे, मैरी, बोरबॉन और ब्रिटानिया रस्क के पूरे कार्टन थोक भाव में दुकान तक।",
      verified: true,
      badge: "Authorized Agency"
    },
    {
      id: "supplier_kisan_mandi",
      name: "Kisan Fresh Mandi Direct",
      name_hindi: "किसान फ्रेश मंडी डायरेक्ट (आलू, प्याज, टमाटर बोरी)",
      name_hinglish: "Kisan Fresh Mandi Direct (Farm Bulk Staples)",
      supplier_type: "express_delivery",
      delivery_type_badge: "⚡ सीधी मंडी डिलीवरी (2 घंटे)",
      owner: "Baldev Singh",
      phone: "+91 90000 00111",
      location: "Ghazipur Sabzi Mandi, Delhi",
      location_hindi: "गाजीपुर सब्जी मंडी, दिल्ली",
      location_hinglish: "Ghazipur Sabzi Mandi, Delhi",
      distance_km: 1.7,
      rating: 4.8,
      review_count: 160,
      delivery_estimate: "Express (2 Hours)",
      delivery_estimate_hindi: "2 घंटे में सीधी मंडी बोरी डिलीवरी",
      delivery_estimate_hinglish: "Express (2 Hours)",
      min_order_value: 1000,
      service_radius_km: 8.0,
      categories: ["Vegetables & Potatoes", "Tomatoes", "Fresh Staples"],
      categories_hindi: ["आलू व प्याज की बोरी", "टमाटर की क्रेट", "अदरक व लहसुन"],
      description_hinglish: "Direct farm-fresh mandi supplies of 50kg potato sacks, 50kg Nashik onions and fresh tomato crates.",
      description_hindi: "मंडी के दैनिक थोक भाव पर 50 किलो आलू, 50 किलो नासिक प्याज और 25 किलो टमाटर क्रेट की सीधी दुकान डिलीवरी।",
      verified: true,
      badge: "⚡ Farm Direct"
    },
    {
      id: "supplier_quickbite",
      name: "QuickBite Snacks & Cold Drink Hub",
      name_hindi: "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब",
      name_hinglish: "QuickBite Snacks & Cold Drink Hub",
      supplier_type: "express_delivery",
      delivery_type_badge: "⚡ इंस्टेंट दुकान डिलीवरी (40 मिनट)",
      owner: "Deepak Khurana",
      phone: "+91 90000 00112",
      location: "Laxmi Nagar, Delhi",
      location_hindi: "लक्ष्मी नगर, दिल्ली",
      location_hinglish: "Laxmi Nagar, Delhi",
      distance_km: 1.5,
      rating: 4.7,
      review_count: 140,
      delivery_estimate: "Instant (40 Mins)",
      delivery_estimate_hindi: "तुरंत 40 मिनट में डिलीवरी",
      delivery_estimate_hinglish: "Instant (40 Mins)",
      min_order_value: 700,
      service_radius_km: 6.0,
      categories: ["Cold Drinks & Noodles", "Instant Noodles", "Tea & Coffee"],
      categories_hindi: ["मैगी नूडल्स कार्टन", "कोका-कोला क्रेट", "टाटा टी प्रीमियम"],
      description_hinglish: "Fast instant restocking partner for Maggi cartons, Coca-Cola crates, Frooti and packaged teas.",
      description_hindi: "मैगी कार्टन, कोका-कोला क्रेट, फ्रूटी और चाय की दुकान पर त्वरित 40 मिनट की डिलीवरी।",
      verified: true,
      badge: "⚡ Instant Restock"
    }
  ];

  // 6-8 items per wholesaler across all 12 wholesalers (76 total products)
  const PRODUCTS = [
    // 1. Sharma Traders (7 items)
    makeItem("prod_sharma_atta_10kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "atta", "Chakki Fresh Sharbati Atta (10kg Bag)", "चक्की फ्रेश शरबती आटा (10 किलो बोरी)", "bag (10kg)", "बोरी (10 किग्रा)", 380, 440, 2, 140, ["atta", "aata", "wheat flour", "chakki", "gehu", "आटा"]),
    makeItem("prod_sharma_atta_25kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "atta", "MP Premium Atta (25kg Sack)", "एमपी प्रीमियम आटा (25 किलो कट्टा)", "sack (25kg)", "कट्टा (25 किग्रा)", 920, 1050, 2, 60, ["atta", "aata", "25kg", "sack", "bori", "katta", "आटा"]),
    makeItem("prod_sharma_maida_25kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "atta", "Super Fine Maida (25kg Sack)", "सुपर फाइन मैदा (25 किलो कट्टा)", "sack (25kg)", "कट्टा (25 किग्रा)", 890, 1020, 2, 50, ["maida", "fine flour", "मैदा"]),
    makeItem("prod_sharma_besan_10kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "atta", "Pure Chana Dal Besan (10kg Bag)", "शुद्ध चना दाल बेसन (10 किलो बोरी)", "bag (10kg)", "बोरी (10 किग्रा)", 780, 900, 2, 70, ["besan", "gram flour", "chana besan", "बेसन"]),
    makeItem("prod_sharma_suji_10kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "atta", "Moti Rawa Sooji (10kg Bag)", "मोटी रवा सूजी (10 किलो बोरी)", "bag (10kg)", "बोरी (10 किग्रा)", 460, 520, 2, 80, ["sooji", "suji", "rava", "सूजी", "रवा"]),
    makeItem("prod_sharma_sugar_50kg", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "sugar", "Madhur Pure Crystal Sugar (50kg Bag)", "मधुर शुद्ध क्रिस्टल चीनी (50 किलो बोरी)", "bag (50kg)", "बोरी (50 किग्रा)", 2100, 2350, 1, 75, ["cheeni", "sugar", "chini", "shakkar", "चीनी"]),
    makeItem("prod_sharma_oil_15l", "wholesaler_sharma", "Sharma Traders", "शर्मा ट्रेडर्स", "oil", "Fortune Mustard Oil (15L Tin)", "फॉर्च्यून सरसों तेल (15 लीटर टिन)", "tin (15L)", "टिन (15 लीटर)", 1850, 2100, 1, 40, ["oil", "tel", "sarson", "mustard oil", "tin", "तेल"]),

    // 2. Gupta Kirana Wholesale (7 items)
    makeItem("prod_gupta_dal_toor", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "pulses", "Desi Toor / Arhar Dal (30kg Bag)", "देसी तूर / अरहर दाल (30 किलो बोरी)", "bag (30kg)", "बोरी (30 किग्रा)", 3900, 4350, 1, 35, ["dal", "daal", "toor", "arhar", "दाल", "तूर"]),
    makeItem("prod_gupta_dal_moong", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "pulses", "Moong Dhuli Special (30kg Bag)", "मूंग धुली दाल स्पेशल (30 किलो बोरी)", "bag (30kg)", "बोरी (30 किग्रा)", 3450, 3850, 1, 40, ["moong", "moong dal", "dal", "daal", "मूंग दाल", "दाल"]),
    makeItem("prod_gupta_dal_chana", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "pulses", "Desi Chana Dal (30kg Bag)", "देसी चना दाल (30 किलो बोरी)", "bag (30kg)", "बोरी (30 किग्रा)", 2550, 2900, 1, 55, ["chana dal", "dal", "daal", "चना दाल", "दाल"]),
    makeItem("prod_gupta_dal_masoor", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "pulses", "Malka Masoor Dal (30kg Bag)", "मलका मसूर दाल (30 किलो बोरी)", "bag (30kg)", "बोरी (30 किग्रा)", 2750, 3100, 1, 45, ["masoor", "dal", "daal", "मसूर दाल", "दाल"]),
    makeItem("prod_gupta_sugar_1kg_pack", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "sugar", "Madhur Sugar 1kg (10 Pack Bundle)", "मधुर चीनी 1 किग्रा (10 पैकेट बंडल)", "bundle (10 packs)", "बंडल (10 पैकेट)", 430, 480, 2, 110, ["cheeni", "sugar", "packet", "chini", "चीनी"]),
    makeItem("prod_gupta_tata_salt", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "sugar", "Tata Salt 1kg (25 Pack Carton)", "टाटा नमक 1 किग्रा (25 पैकेट कार्टन)", "carton (25 packs)", "कार्टन (25 पैकेट)", 625, 700, 2, 150, ["salt", "namak", "tata salt", "नमक"]),
    makeItem("prod_gupta_rajma_chitra", "wholesaler_gupta", "Gupta Kirana Wholesale", "गुप्ता किराना होलसेल", "pulses", "Himachali Rajma Chitra (25kg Bag)", "हिमाचली राजमा चित्रा (25 किलो बोरी)", "bag (25kg)", "बोरी (25 किग्रा)", 3200, 3600, 1, 30, ["rajma", "dal", "pulses", "राजमा"]),

    // 3. Bharat Provisions & Oils (6 items)
    makeItem("prod_bharat_oil_sunflower", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Fortune Sunlite Refined Oil (15L Tin)", "फॉर्च्यून सनलाइट रिफाइंड तेल (15 लीटर टिन)", "tin (15L)", "टिन (15 लीटर)", 1780, 2050, 1, 45, ["oil", "tel", "refined", "sunflower", "तेल"]),
    makeItem("prod_bharat_oil_mustard", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Dhara Kachi Ghani Mustard Oil (15L Tin)", "धारा कच्ची घानी सरसों तेल (15 लीटर टिन)", "tin (15L)", "टिन (15 लीटर)", 1920, 2200, 1, 50, ["oil", "tel", "sarson", "mustard", "तेल", "सरसों"]),
    makeItem("prod_bharat_oil_1l_case", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Fortune Soyabean Oil 1L (12 Pouch Carton)", "फॉर्च्यून सोयाबीन तेल 1 लीटर (12 पाउच कार्टन)", "carton (12L)", "कार्टन (12 लीटर)", 1520, 1740, 2, 70, ["oil", "tel", "soyabean", "pouch", "तेल"]),
    makeItem("prod_bharat_ghee_amul", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Amul Pure Desi Ghee 1L (12 Tin Carton)", "अमूल शुद्ध देसी घी 1 लीटर (12 टिन कार्टन)", "carton (12 tins)", "कार्टन (12 टिन)", 6960, 7800, 1, 30, ["ghee", "amul ghee", "desi ghee", "घी"]),
    makeItem("prod_bharat_ghee_patanjali", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Patanjali Cow Ghee 1L (10 Jar Box)", "पतंजलि गाय का घी 1 लीटर (10 जार बॉक्स)", "box (10 jars)", "बॉक्स (10 जार)", 5400, 6100, 1, 25, ["ghee", "cow ghee", "patanjali", "घी"]),
    makeItem("prod_bharat_dalda_vanaspati", "wholesaler_bharat", "Bharat Provisions & Oils", "भारत प्रोविजन्स एंड ऑयल्स", "oil", "Dalda Vanaspati Ghee (15kg Tin)", "डालडा वनस्पति घी (15 किलो टिन)", "tin (15kg)", "टिन (15 किग्रा)", 1680, 1920, 1, 35, ["dalda", "vanaspati", "ghee", "वनस्पति"]),

    // 4. Laxmi FMCG Distributors (7 items)
    makeItem("prod_soap_dettol_carton", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Dettol Original Soap 125g (36 Bars Case)", "डेटॉल ओरिजिनल साबुन 125 ग्राम (36 बार केस)", "case (36 bars)", "केस (36 साबुन)", 1440, 1620, 1, 45, ["soap", "sabun", "dettol", "साबुन", "डेटॉल"]),
    makeItem("prod_soap_lifebuoy_carton", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Lifebuoy Total Soap 125g (48 Bars Case)", "लाइफबॉय टोटल साबुन 125 ग्राम (48 बार केस)", "case (48 bars)", "केस (48 साबुन)", 1380, 1560, 1, 60, ["soap", "lifebuoy", "sabun", "लाइफबॉय", "साबुन"]),
    makeItem("prod_cleaning_surf_excel", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Surf Excel Quick Wash 5kg (4 Bag Carton)", "सर्फ एक्सेल डिटर्जेंट 5 किग्रा (4 बैग कार्टन)", "carton (4 bags)", "कार्टन (4 बैग)", 2480, 2800, 1, 50, ["surf", "surf excel", "detergent", "सर्फ", "डिटर्जेंट"]),
    makeItem("prod_cleaning_tide_1kg", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Tide Plus Jasmine 1kg (20 Pack Carton)", "टाइड प्लस जैस्मिन 1 किग्रा (20 पैकेट कार्टन)", "carton (20 packs)", "कार्टन (20 पैकेट)", 2150, 2440, 1, 40, ["tide", "detergent", "washing powder", "टाइड"]),
    makeItem("prod_cleaning_vim_bar", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Vim Dishwash Bar 200g (48 Bars Box)", "विम बर्तन साबुन 200 ग्राम (48 बार बॉक्स)", "box (48 bars)", "बॉक्स (48 बार)", 840, 960, 2, 80, ["vim", "dishwash", "soap", "विम"]),
    makeItem("prod_care_colgate_box", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Colgate Strong Teeth 200g (24 Tubes Box)", "कोलगेट स्ट्रॉन्ग टीथ 200 ग्राम (24 पैक बॉक्स)", "box (24 packs)", "बॉक्स (24 पैक)", 2160, 2520, 1, 55, ["colgate", "toothpaste", "पेस्ट", "कोलगेट"]),
    makeItem("prod_cleaning_harpic_case", "wholesaler_laxmi", "Laxmi FMCG Distributors", "लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स", "personal_care", "Harpic Power Plus 1L (12 Bottles Case)", "हार्पिक पावर प्लस 1 लीटर (12 बोतल केस)", "case (12 bottles)", "केस (12 बोतल)", 2040, 2388, 1, 35, ["harpic", "cleaner", "हार्पिक"]),

    // 5. Haldiram's Direct Express (6 items)
    makeItem("prod_haldiram_rasgulla_1kg", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "sweets", "Haldiram's Spongy Rasgulla 1kg (8 Tin Carton)", "हल्दीराम स्पंजी रसगुल्ला 1 किग्रा (8 टिन कार्टन)", "carton (8 tins)", "डिब्बे / कार्टन (8 टिन)", 1840, 2160, 1, 60, ["rasgulla", "rasgula", "haldiram", "sweets", "mithai", "रसगुल्ला", "मिठाई"]),
    makeItem("prod_haldiram_aloo_bhujia", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "namkeen", "Haldiram's Aloo Bhujia 1kg (6 Pack Case)", "हल्दीराम आलू भुजिया 1 किग्रा (6 पैकेट केस)", "case (6 packs)", "केस (6 पैकेट)", 1560, 1800, 1, 100, ["namkeen", "aloo bhujia", "bhujia", "haldiram", "नमकीन", "भुजिया"]),
    makeItem("prod_haldiram_moong_dal", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "namkeen", "Haldiram's Salted Moong Dal 1kg (6 Pack Case)", "हल्दीराम नमकीन मूंग दाल 1 किग्रा (6 पैकेट केस)", "case (6 packs)", "केस (6 पैकेट)", 1620, 1860, 1, 75, ["moong dal", "namkeen", "नमकीन"]),
    makeItem("prod_haldiram_khatta_meetha", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "namkeen", "Haldiram's Khatta Meetha 1kg (6 Pack Case)", "हल्दीराम खट्टा मीठा 1 किग्रा (6 पैकेट केस)", "case (6 packs)", "केस (6 पैकेट)", 1380, 1620, 1, 80, ["khatta meetha", "mixture", "namkeen", "नमकीन"]),
    makeItem("prod_haldiram_soan_papdi", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "sweets", "Haldiram's Desi Ghee Soan Papdi 500g (12 Boxes)", "हल्दीराम देसी घी सोन पापड़ी 500 ग्राम (12 बॉक्स)", "carton (12 boxes)", "कार्टन (12 डिब्बे)", 1680, 1980, 1, 70, ["soan papdi", "mithai", "sweets", "सोन पापड़ी", "मिठाई"]),
    makeItem("prod_haldiram_gulab_jamun", "supplier_haldiram", "Haldiram's Direct Express", "हल्दीराम डायरेक्ट एक्सप्रेस", "sweets", "Haldiram's Gulab Jamun 1kg (8 Tin Carton)", "हल्दीराम गुलाब जामुन 1 किग्रा (8 टिन कार्टन)", "carton (8 tins)", "कार्टन (8 टिन)", 1860, 2180, 1, 55, ["gulab jamun", "mithai", "sweets", "गुलाब जामुन"]),

    // 6. Bikanervala Sweets & Namkeen Hub (6 items)
    makeItem("prod_bikaner_ratlami_sev", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "namkeen", "Bikanervala Ratlami Sev 1kg (6 Pack Case)", "बीकानेरवाला रतलामी सेव 1 किग्रा (6 पैकेट केस)", "case (6 packs)", "केस (6 पैकेट)", 1500, 1740, 1, 80, ["sev", "ratlami sev", "namkeen", "bikaner", "सेव", "रतलामी सेव", "नमकीन"]),
    makeItem("prod_bikaner_gulab_jamun_1kg", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "sweets", "Bikanervala Gulab Jamun 1kg (8 Tin Carton)", "बीकानेरवाला गुलाब जामुन 1 किग्रा (8 टिन कार्टन)", "carton (8 tins)", "कार्टन (8 टिन)", 1880, 2200, 1, 65, ["gulab jamun", "sweets", "mithai", "गुलाब जामुन", "मिठाई"]),
    makeItem("prod_bikaner_bhujia", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "namkeen", "Bikanervala Bikaneri Bhujia 1kg (6 Pack Case)", "बीकानेरवाला बीकानेरी भुजिया 1 किग्रा (6 पैकेट केस)", "case (6 packs)", "केस (6 पैकेट)", 1540, 1780, 1, 90, ["bhujia", "bikaneri bhujia", "namkeen", "भुजिया"]),
    makeItem("prod_bikaner_kaju_katli", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "sweets", "Bikanervala Kaju Katli 500g (10 Boxes)", "बीकानेरवाला काजू कतली 500 ग्राम (10 बॉक्स)", "carton (10 boxes)", "कार्टन (10 डिब्बे)", 4800, 5500, 1, 35, ["kaju katli", "mithai", "sweets", "काजू कतली"]),
    makeItem("prod_bikaner_navratan", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "namkeen", "Bikanervala Navratan Mix 400g (12 Packs)", "बीकानेरवाला नवरतन मिक्सचर 400 ग्राम (12 पैकेट)", "carton (12 packs)", "कार्टन (12 पैकेट)", 1260, 1480, 1, 75, ["navratan", "mixture", "namkeen", "मिक्सचर"]),
    makeItem("prod_bikaner_rasgulla", "supplier_bikaner", "Bikanervala Sweets & Namkeen Hub", "बीकानेरवाला स्वीट्स एंड नमकीन हब", "sweets", "Bikanervala Rasgulla 1kg (8 Tin Carton)", "बीकानेरवाला रसगुल्ला 1 किग्रा (8 टिन कार्टन)", "carton (8 tins)", "कार्टन (8 टिन)", 1820, 2120, 1, 50, ["rasgulla", "mithai", "sweets", "रसगुल्ला"]),

    // 7. Everest & MDH Spices Mandi (6 items)
    makeItem("prod_everest_haldi_500g", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "MDH Haldi Powder 500g (10 Pack Carton)", "एमडीएच हल्दी पाउडर 500 ग्राम (10 पैकेट कार्टन)", "carton (10 packs)", "कार्टन (10 पैकेट)", 1350, 1550, 1, 90, ["haldi", "turmeric", "mdh", "हल्दी", "मसाले"]),
    makeItem("prod_everest_mirchi_500g", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "Everest Teekhalal Chilli 500g (10 Pack Carton)", "एवरेस्ट तीखालाल लाल मिर्च 500 ग्राम (10 पैकेट कार्टन)", "carton (10 packs)", "कार्टन (10 पैकेट)", 1950, 2250, 1, 85, ["mirchi", "chilli", "everest", "मिर्च", "लाल मिर्च"]),
    makeItem("prod_everest_garam_masala", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "MDH Garam Masala 100g (20 Pack Box)", "एमडीएच गरम मसाला 100 ग्राम (20 पैकेट बॉक्स)", "box (20 packs)", "बॉक्स (20 पैकेट)", 1640, 1900, 1, 60, ["garam masala", "masala", "गरम मसाला", "मसाले"]),
    makeItem("prod_everest_dhaniya_500g", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "Everest Coriander / Dhaniya 500g (10 Packs)", "एवरेस्ट धनिया पाउडर 500 ग्राम (10 पैकेट)", "carton (10 packs)", "कार्टन (10 पैकेट)", 1280, 1480, 1, 70, ["dhaniya", "coriander", "masala", "धनिया"]),
    makeItem("prod_everest_jeera_whole", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "Whole Sabut Jeera / Cumin (10kg Bag)", "साबुत जीरा प्रीमियम (10 किलो बोरी)", "bag (10kg)", "बोरी (10 किग्रा)", 3400, 3900, 1, 40, ["jeera", "cumin", "masala", "जीरा"]),
    makeItem("prod_everest_kitchen_king", "wholesaler_everest", "Everest & MDH Spices Mandi", "एवरेस्ट व एमडीएच मसाला मंडी", "spices", "MDH Kitchen King 100g (20 Pack Box)", "एमडीएच किचन किंग मसाला 100 ग्राम (20 पैकेट)", "box (20 packs)", "बॉक्स (20 पैकेट)", 1720, 1980, 1, 55, ["kitchen king", "masala", "किचन किंग"]),

    // 8. Royal Basmati Rice & Grain Depot (6 items)
    makeItem("prod_royal_rice_basmati_25kg", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "rice", "Royal XXL 1121 Basmati Rice (25kg Bag)", "रॉयल 1121 बासमती चावल (25 किलो बोरी)", "bag (25kg)", "बोरी (25 किग्रा)", 2450, 2800, 1, 45, ["rice", "chawal", "basmati", "1121", "चावल"]),
    makeItem("prod_royal_indiagate_rozana", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "rice", "India Gate Rozana Basmati (25kg Bag)", "इंडिया गेट रोजाना बासमती चावल (25 किलो बोरी)", "bag (25kg)", "बोरी (25 किग्रा)", 2150, 2450, 1, 60, ["rice", "chawal", "india gate", "basmati", "चावल"]),
    makeItem("prod_royal_sona_masoori", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "rice", "Daily Sona Masoori Rice (25kg Bag)", "सोना मसूरी चावल (25 किलो बोरी)", "bag (25kg)", "बोरी (25 किग्रा)", 1520, 1750, 2, 70, ["rice", "chawal", "sona masoori", "चावल"]),
    makeItem("prod_royal_poha_10kg", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "rice", "Ujjaini Thick Poha (10kg Sack)", "उज्जैनी मोटा पोहा (10 किलो कट्टा)", "sack (10kg)", "कट्टा (10 किग्रा)", 460, 540, 2, 80, ["poha", "flattened rice", "पोहा"]),
    makeItem("prod_royal_dalia_10kg", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "atta", "Roasted Wheat Dalia (10kg Bag)", "रोस्टेड गेहूं दलिया (10 किलो बोरी)", "bag (10kg)", "बोरी (10 किग्रा)", 490, 560, 2, 50, ["dalia", "wheat", "दलिया"]),
    makeItem("prod_royal_tibar_rice", "wholesaler_royal_rice", "Royal Basmati Rice & Grain Depot", "रॉयल बासमती राइस व अनाज डिपो", "rice", "Royal Tibar Basmati Rice (25kg Bag)", "रॉयल तिबार बासमती चावल (25 किलो बोरी)", "bag (25kg)", "बोरी (25 किग्रा)", 1850, 2120, 1, 55, ["rice", "chawal", "basmati", "चावल"]),

    // 9. DairyFresh & Amul Milk Express (6 items)
    makeItem("prod_dairy_amul_milk_crate", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Taaza Toned Milk (12 x 1L Crate)", "अमूल ताज़ा टोंड दूध (12 लीटर क्रेट)", "crate (12 pouches)", "क्रेट (12 पाउच)", 648, 720, 1, 50, ["milk", "amul milk", "doodh", "dudh", "दूध", "अमूल"]),
    makeItem("prod_dairy_amul_gold_crate", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Gold Full Cream Milk (12 x 1L Crate)", "अमूल गोल्ड फुल क्रीम दूध (12 लीटर क्रेट)", "crate (12 pouches)", "क्रेट (12 पाउच)", 768, 816, 1, 45, ["milk", "amul gold", "doodh", "dudh", "दूध"]),
    makeItem("prod_dairy_amul_butter", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Pasteurised Butter 500g (10 Packs)", "अमूल मक्खन 500 ग्राम (10 पैकेट केस)", "case (10 packs)", "केस (10 पैकेट)", 2650, 2950, 1, 35, ["butter", "makkhan", "amul butter", "मक्खन"]),
    makeItem("prod_dairy_amul_paneer", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Fresh Malai Paneer 200g (12 Packs)", "अमूल ताज़ा पनीर 200 ग्राम (12 पैकेट)", "case (12 packs)", "केस (12 पैकेट)", 1020, 1140, 1, 40, ["paneer", "amul paneer", "पनीर"]),
    makeItem("prod_dairy_amul_dahi", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Masti Dahi 400g (12 Cups Tray)", "अमूल मस्ती दही 400 ग्राम (12 कप ट्रे)", "tray (12 cups)", "ट्रे (12 कप)", 420, 480, 1, 60, ["dahi", "curd", "दही"]),
    makeItem("prod_dairy_amul_cheese", "supplier_dairyfresh", "DairyFresh & Amul Milk Express", "डेयरीफ्रेश व अमूल मिल्क एक्सप्रेस", "dairy", "Amul Cheese Slices 200g (12 Pack Box)", "अमूल चीज़ स्लाइस 200 ग्राम (12 पैक बॉक्स)", "box (12 packs)", "बॉक्स (12 पैकेट)", 1560, 1740, 1, 30, ["cheese", "amul cheese", "चीज़"]),

    // 10. Parle & Britannia Biscuits Agency (6 items)
    makeItem("prod_biscuit_parleg_carton", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Parle-G Glucose Biscuits (48 Pack Carton)", "पारले-जी ग्लूकोज बिस्कुट (48 पैकेट कार्टन)", "carton (48 packs)", "कार्टन (48 पैकेट)", 860, 960, 2, 120, ["parle-g", "biscuit", "parle", "बिस्कुट", "पारले"]),
    makeItem("prod_biscuit_goodday_carton", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Britannia Good Day Butter (36 Pack Carton)", "ब्रिटानिया गुड डे बटर कुकीज (36 पैकेट कार्टन)", "carton (36 packs)", "कार्टन (36 पैकेट)", 980, 1100, 1, 90, ["good day", "britannia", "biscuit", "गुड डे", "बिस्कुट"]),
    makeItem("prod_biscuit_marie_carton", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Britannia Marie Gold (36 Pack Carton)", "ब्रिटानिया मैरी गोल्ड (36 पैकेट कार्टन)", "carton (36 packs)", "कार्टन (36 पैकेट)", 920, 1044, 1, 85, ["marie", "biscuit", "बिस्कुट"]),
    makeItem("prod_biscuit_bourbon_carton", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Britannia Bourbon Cream (24 Pack Carton)", "ब्रिटानिया बॉर्बन क्रीम (24 पैकेट कार्टन)", "carton (24 packs)", "कार्टन (24 पैकेट)", 840, 960, 1, 70, ["bourbon", "biscuit", "बिस्कुट"]),
    makeItem("prod_bakery_rusk_carton", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Britannia Toastea Rusk 300g (20 Packs)", "ब्रिटानिया टोस्टिया रस्क 300 ग्राम (20 पैकेट)", "carton (20 packs)", "कार्टन (20 पैकेट)", 960, 1100, 1, 65, ["rusk", "toast", "bread", "रस्क", "टोस्ट"]),
    makeItem("prod_biscuit_krackjack", "wholesaler_biscuit", "Parle & Britannia Biscuits Agency", "पारले व ब्रिटानिया बिस्कुट एजेंसी", "biscuits", "Parle Krackjack 200g (24 Pack Carton)", "पारले क्रैकजैक 200 ग्राम (24 पैकेट कार्टन)", "carton (24 packs)", "कार्टन (24 पैकेट)", 780, 888, 2, 80, ["krackjack", "parle", "biscuit", "बिस्कुट"]),

    // 11. Kisan Fresh Mandi Direct (6 items)
    makeItem("prod_veg_potato_sack", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Fresh Agra Desi Aloo / Potatoes (50kg Sack)", "ताज़ा देसी आलू (50 किलो बोरी)", "sack (50kg)", "बोरी (50 किग्रा)", 950, 1200, 1, 100, ["aloo", "potato", "sabzi", "आलू", "सब्जी"]),
    makeItem("prod_veg_onion_sack", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Nashik Red Onion / Pyaaz (50kg Sack)", "नासिक लाल प्याज (50 किलो बोरी)", "sack (50kg)", "बोरी (50 किग्रा)", 1350, 1650, 1, 90, ["pyaaz", "onion", "sabzi", "प्याज", "सब्जी"]),
    makeItem("prod_veg_tomato_crate", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Fresh Desi Tamatar / Tomatoes (25kg Crate)", "ताज़ा लाल टमाटर (25 किलो क्रेट)", "crate (25kg)", "क्रेट (25 किग्रा)", 620, 750, 1, 60, ["tamatar", "tomato", "sabzi", "टमाटर"]),
    makeItem("prod_veg_ginger_bag", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Fresh Adrak / Ginger (10kg Mesh Bag)", "ताज़ा अदरक (10 किलो जाली बैग)", "bag (10kg)", "बोरी (10 किग्रा)", 880, 1050, 1, 40, ["adrak", "ginger", "sabzi", "अदरक"]),
    makeItem("prod_veg_garlic_bag", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Desi Lahsun / Garlic (10kg Sack)", "देसी लहसुन (10 किलो बोरी)", "sack (10kg)", "बोरी (10 किग्रा)", 1450, 1750, 1, 35, ["lahsun", "garlic", "sabzi", "लहसुन"]),
    makeItem("prod_veg_chilli_bag", "supplier_kisan_mandi", "Kisan Fresh Mandi Direct", "किसान फ्रेश मंडी डायरेक्ट", "vegetables", "Fresh Green Chilli / Hari Mirch (5kg Bag)", "ताज़ा हरी मिर्च (5 किलो बैग)", "bag (5kg)", "बैग (5 किग्रा)", 340, 420, 2, 50, ["hari mirch", "green chilli", "sabzi", "हरी मिर्च"]),

    // 12. QuickBite Snacks & Cold Drink Hub (6 items)
    makeItem("prod_snack_maggi_carton", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "packaged", "Nestle Maggi Noodles 70g (96 Pack Carton)", "नेस्ले मैगी नूडल्स 70 ग्राम (96 पैकेट कार्टन)", "carton (96 packs)", "कार्टन (96 पैकेट)", 1280, 1440, 1, 110, ["maggi", "noodles", "मैगी", "नूडल्स"]),
    makeItem("prod_beverage_cola_crate", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "beverages", "Coca-Cola 250ml Bottles (24 Bottle Crate)", "कोका-कोला 250 मिली (24 बोतल क्रेट)", "crate (24 bottles)", "क्रेट (24 बोतल)", 430, 480, 2, 70, ["coca-cola", "coke", "cold drink", "कोल्ड ड्रिंक", "कोका कोला"]),
    makeItem("prod_beverage_thumsup_crate", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "beverages", "Thums Up 750ml PET (24 Bottle Case)", "थम्स अप 750 मिली (24 बोतल केस)", "case (24 bottles)", "केस (24 बोतल)", 880, 960, 1, 65, ["thums up", "cold drink", "कोल्ड ड्रिंक"]),
    makeItem("prod_tea_tata_premium", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "packaged", "Tata Tea Premium 1kg (10 Pack Carton)", "टाटा टी प्रीमियम 1 किग्रा (10 पैकेट कार्टन)", "carton (10 packs)", "कार्टन (10 पैकेट)", 4200, 4800, 1, 40, ["tea", "chai", "tata tea", "चाय", "टाटा टी"]),
    makeItem("prod_beverage_frooti_case", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "beverages", "Parle Agro Frooti 160ml (40 Tetra Packs)", "फ्रूटी मैंगो ड्रिंक 160 मिली (40 पैक केस)", "case (40 packs)", "केस (40 पैकेट)", 350, 400, 2, 95, ["frooti", "juice", "cold drink", "फ्रूटी"]),
    makeItem("prod_snack_lays_case", "supplier_quickbite", "QuickBite Snacks & Cold Drink Hub", "क्विकबाइट स्नैक्स व कोल्ड ड्रिंक्स हब", "namkeen", "Lay's Classic & Magic Masala ₹20 (30 Packs)", "लेज़ चिप्स ₹20 पैक (30 पैकेट केस)", "case (30 packs)", "केस (30 पैकेट)", 520, 600, 1, 85, ["lays", "chips", "snacks", "चिप्स"])
  ];

  function createInitialInventory() {
    return [
      {
        id: "inv_atta_1",
        name_hinglish: "Aashirvaad Shuddh Chakki Atta (5kg)",
        name_hindi: "आशीर्वाद शुद्ध चक्की आटा (5 किग्रा)",
        category: "atta",
        current_stock: 8,
        unit_hinglish: "packets",
        unit_hindi: "पैकेट",
        low_stock_threshold: 10,
        is_low_stock: true,
        cost_price: 210,
        selling_price: 245,
        expiry_date: relativeIsoDate(95),
        is_expiring_soon: false,
        batch_no: "AASH-26-881",
        supplier_wholesaler: "Sharma Traders"
      },
      {
        id: "inv_cheeni_1",
        name_hinglish: "Madhur Pure Crystal Sugar (1kg)",
        name_hindi: "मधुर शुद्ध चीनी (1 किग्रा)",
        category: "sugar",
        current_stock: 4,
        unit_hinglish: "packets",
        unit_hindi: "पैकेट",
        low_stock_threshold: 15,
        is_low_stock: true,
        cost_price: 42,
        selling_price: 48,
        expiry_date: relativeIsoDate(130),
        is_expiring_soon: false,
        batch_no: "MDH-26-104",
        supplier_wholesaler: "Gupta Kirana Wholesale"
      },
      {
        id: "inv_milk_1",
        name_hinglish: "Amul Taaza Toned Milk (Carton 1L)",
        name_hindi: "अमूल ताज़ा टोंड दूध (1 लीटर कार्टन)",
        category: "dairy",
        current_stock: 18,
        unit_hinglish: "cartons",
        unit_hindi: "कार्टन",
        low_stock_threshold: 8,
        is_low_stock: false,
        cost_price: 64,
        selling_price: 72,
        expiry_date: relativeIsoDate(5),
        is_expiring_soon: true,
        batch_no: "AMUL-TZ-992",
        supplier_wholesaler: "DairyFresh & Amul Milk Express"
      },
      {
        id: "inv_bread_1",
        name_hinglish: "Britannia Whole Wheat Bread (400g)",
        name_hindi: "ब्रिटानिया होल व्हीट ब्रेड (400 ग्राम)",
        category: "bakery",
        current_stock: 12,
        unit_hinglish: "loaves",
        unit_hindi: "पैकेट",
        low_stock_threshold: 6,
        is_low_stock: false,
        cost_price: 38,
        selling_price: 45,
        expiry_date: relativeIsoDate(3),
        is_expiring_soon: true,
        batch_no: "BRIT-WW-402",
        supplier_wholesaler: "Parle & Britannia Biscuits Agency"
      },
      {
        id: "inv_oil_1",
        name_hinglish: "Fortune Kachi Ghani Mustard Oil (1L)",
        name_hindi: "फॉर्च्यून कच्ची घानी सरसों तेल (1 लीटर)",
        category: "oil",
        current_stock: 22,
        unit_hinglish: "bottles",
        unit_hindi: "बोतल",
        low_stock_threshold: 10,
        is_low_stock: false,
        cost_price: 132,
        selling_price: 150,
        expiry_date: relativeIsoDate(210),
        is_expiring_soon: false,
        batch_no: "FORT-KG-771",
        supplier_wholesaler: "Bharat Provisions & Oils"
      },
      {
        id: "inv_dal_1",
        name_hinglish: "Tata Sampann Toor Dal (1kg)",
        name_hindi: "टाटा सम्पन्न तूर दाल (1 किग्रा)",
        category: "pulses",
        current_stock: 7,
        unit_hinglish: "packets",
        unit_hindi: "पैकेट",
        low_stock_threshold: 12,
        is_low_stock: true,
        cost_price: 145,
        selling_price: 165,
        expiry_date: relativeIsoDate(160),
        is_expiring_soon: false,
        batch_no: "TATA-TD-301",
        supplier_wholesaler: "Gupta Kirana Wholesale"
      },
      {
        id: "inv_rice_1",
        name_hinglish: "India Gate Basmati Rice Feast (1kg)",
        name_hindi: "इंडिया गेट बासमती चावल फीस्ट (1 किग्रा)",
        category: "rice",
        current_stock: 25,
        unit_hinglish: "packets",
        unit_hindi: "पैकेट",
        low_stock_threshold: 10,
        is_low_stock: false,
        cost_price: 95,
        selling_price: 115,
        expiry_date: relativeIsoDate(260),
        is_expiring_soon: false,
        batch_no: "ING-FST-904",
        supplier_wholesaler: "Royal Basmati Rice & Grain Depot"
      },
      {
        id: "inv_namkeen_1",
        name_hinglish: "Haldiram's Aloo Bhujia (400g)",
        name_hindi: "हल्दीराम आलू भुजिया (400 ग्राम)",
        category: "namkeen",
        current_stock: 14,
        unit_hinglish: "packets",
        unit_hindi: "पैकेट",
        low_stock_threshold: 5,
        is_low_stock: false,
        cost_price: 98,
        selling_price: 115,
        expiry_date: relativeIsoDate(110),
        is_expiring_soon: false,
        batch_no: "HALD-AB-551",
        supplier_wholesaler: "Haldiram's Direct Express"
      }
    ];
  }

  function createInitialPassbook() {
    return [
      {
        id: "cust_ramesh",
        customer_name: "Ramesh Kumar",
        customer_name_hindi: "रमेश कुमार",
        customer_name_hinglish: "Ramesh Kumar",
        phone: "+91 90000 00011",
        address: "Gali No. 4, Karkardooma, Delhi",
        udhaar_balance: 850,
        due_date: relativeIsoDate(7),
        last_transaction_date: relativeIsoDate(-3),
        status: "active",
        borrowed_items: [
          {
            item_hinglish: "2 plastic crates of cold drinks (Campa/Coke)",
            item_en: "2 plastic crates of cold drinks (Campa/Coke)",
            item_hi: "कोल्ड ड्रिंक के 2 प्लास्टिक क्रेट",
            item_hindi: "कोल्ड ड्रिंक के 2 प्लास्टिक क्रेट",
            quantity: 2,
            unit: "crates"
          },
          {
            item_hinglish: "1 sack Aashirvaad Atta (10kg)",
            item_en: "1 sack Aashirvaad Atta (10kg)",
            item_hi: "1 बोरी आशीर्वाद आटा (10 किग्रा)",
            item_hindi: "1 बोरी आशीर्वाद आटा (10 किग्रा)"
          }
        ],
        payment_history: [
          { date: relativeIsoDate(-15), amount: 1000, method: "Cash", note: "Old balance cleared" }
        ]
      },
      {
        id: "cust_suresh",
        customer_name: "Suresh Verma",
        customer_name_hindi: "सुरेश वर्मा",
        customer_name_hinglish: "Suresh Verma",
        phone: "+91 90000 00012",
        address: "Shop No. 12, Main Bazar, Delhi",
        udhaar_balance: 1200,
        due_date: relativeIsoDate(5),
        last_transaction_date: relativeIsoDate(-5),
        status: "active",
        borrowed_items: [
          {
            item_hinglish: "3 milk plastic crates (Amul)",
            item_en: "3 milk plastic crates (Amul)",
            item_hi: "3 दूध की प्लास्टिक क्रेट (अमूल)",
            item_hindi: "3 दूध की प्लास्टिक क्रेट (अमूल)"
          },
          {
            item_hinglish: "Fortune Oil 5L Canister + Spices",
            item_en: "Fortune Oil 5L Canister + Spices",
            item_hi: "फॉर्च्यून तेल 5 ली + मसाले",
            item_hindi: "फॉर्च्यून तेल 5 ली + मसाले"
          }
        ],
        payment_history: []
      },
      {
        id: "cust_pooja",
        customer_name: "Pooja Sharma",
        customer_name_hindi: "पूजा शर्मा",
        customer_name_hinglish: "Pooja Sharma",
        phone: "+91 90000 00013",
        address: "Flat 204, Metro View Apts",
        udhaar_balance: 450,
        due_date: relativeIsoDate(10),
        last_transaction_date: relativeIsoDate(-2),
        status: "active",
        borrowed_items: [
          {
            item_hinglish: "Sugar (2kg) + Maggi 6 packs",
            item_en: "Sugar (2kg) + Maggi 6 packs",
            item_hi: "चीनी (2 किग्रा) + मैगी 6 पैकेट",
            item_hindi: "चीनी (2 किग्रा) + मैगी 6 पैकेट"
          }
        ],
        payment_history: []
      },
      {
        id: "cust_vikram",
        customer_name: "Vikram Singh",
        customer_name_hindi: "विक्रम सिंह",
        customer_name_hinglish: "Vikram Singh",
        phone: "+91 90000 00014",
        address: "Near Shiv Mandir, Delhi",
        udhaar_balance: 550,
        due_date: relativeIsoDate(6),
        last_transaction_date: relativeIsoDate(-4),
        status: "active",
        borrowed_items: [
          {
            item_hinglish: "4 empty glass cold drink bottles",
            item_en: "4 empty glass cold drink bottles",
            item_hi: "4 खाली कांच की बोतलें",
            item_hindi: "4 खाली कांच की बोतलें"
          }
        ],
        payment_history: []
      }
    ];
  }

  function createInitialOrders(shopName) {
    const kName = shopName || "Jai Durga Kirana Store";
    return [
      {
        id: "ORD-1001",
        kirana_name: kName,
        wholesaler_id: "wholesaler_sharma",
        wholesaler_name: "Sharma Traders",
        wholesaler_name_hindi: "शर्मा ट्रेडर्स (चक्की आटा मिल)",
        items: [
          {
            product_id: "prod_sharma_atta_10kg",
            name_hinglish: "Chakki Fresh Sharbati Atta (10kg Bag)",
            name_hindi: "चक्की फ्रेश शरबती आटा (10 किलो बोरी)",
            quantity: 5,
            unit_hinglish: "bag (10kg)",
            unit_hindi: "बोरी (10 किग्रा)",
            unit_price: 380,
            total_price: 1900
          }
        ],
        subtotal: 1900,
        delivery_fee: 0,
        total_amount: 1900,
        status: "out_for_delivery",
        status_history: [
          {
            status: "placed",
            timestamp: relativeIsoDateTime(-4),
            note: "Voice order placed",
            note_hindi: "बोलकर ऑर्डर दर्ज किया गया",
            note_hinglish: "Order placed from shop"
          },
          {
            status: "packed",
            timestamp: relativeIsoDateTime(-3),
            note: "Packed by wholesaler",
            note_hindi: "शर्मा ट्रेडर्स ने सामान पैक किया",
            note_hinglish: "Packed by Sharma Traders"
          },
          {
            status: "out_for_delivery",
            timestamp: relativeIsoDateTime(-1),
            note: "Tempo dispatch #DL-1L-8821",
            note_hindi: "टेंपो रवाना हुआ (#DL-1L-8821)",
            note_hinglish: "Out for delivery (#DL-1L-8821)"
          }
        ],
        created_via: "voice",
        created_at: relativeIsoDateTime(-4),
        estimated_delivery: "Today by 2:30 PM",
        estimated_delivery_hindi: "आज दोपहर 2:30 बजे तक"
      },
      {
        id: "ORD-1002",
        kirana_name: kName,
        wholesaler_id: "supplier_haldiram",
        wholesaler_name: "Haldiram's Direct Express",
        wholesaler_name_hindi: "हल्दीराम डायरेक्ट एक्सप्रेस (ऑनलाइन फ़ूड डिलीवरी)",
        items: [
          {
            product_id: "prod_haldiram_aloo_bhujia",
            name_hinglish: "Haldiram's Aloo Bhujia 1kg (6 Pack Case)",
            name_hindi: "हल्दीराम आलू भुजिया 1 किग्रा (6 पैकेट केस)",
            quantity: 1,
            unit_hinglish: "case (6 packs)",
            unit_hindi: "केस (6 पैकेट)",
            unit_price: 1560,
            total_price: 1560
          }
        ],
        subtotal: 1560,
        delivery_fee: 0,
        total_amount: 1560,
        status: "delivered",
        status_history: [
          {
            status: "placed",
            timestamp: relativeIsoDateTime(-26),
            note: "Online order placed",
            note_hindi: "ऑनलाइन ऑर्डर दर्ज हुआ",
            note_hinglish: "Online order placed"
          },
          {
            status: "packed",
            timestamp: relativeIsoDateTime(-25.8),
            note: "Packed at express hub",
            note_hindi: "गोदाम से सामान पैक हुआ",
            note_hinglish: "Packed at express hub"
          },
          {
            status: "out_for_delivery",
            timestamp: relativeIsoDateTime(-25.5),
            note: "Delivery partner on the way",
            note_hindi: "डिलीवरी पार्टनर दुकान के लिए निकला",
            note_hinglish: "Delivery partner out for delivery"
          },
          {
            status: "delivered",
            timestamp: relativeIsoDateTime(-25),
            note: "Delivered to shop",
            note_hindi: "दुकान पर सामान डिलीवर हुआ",
            note_hinglish: "Delivered to shop"
          }
        ],
        created_via: "voice",
        created_at: relativeIsoDateTime(-26),
        estimated_delivery: "Delivered",
        estimated_delivery_hindi: "सफलतापूर्वक डिलीवर हो चुका है"
      }
    ];
  }

  global.DUKAAN_SEED = {
    WHOLESALERS,
    PRODUCTS,
    createInitialInventory,
    createInitialPassbook,
    createInitialOrders,
    relativeIsoDate
  };
})(window);
