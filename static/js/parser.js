/**
 * DukaanSaathi - Client-Side Voice & Text Command Parser (Hindi, Hinglish, English)
 * Rules:
 * - Never defaults wholesaler, product, or quantity.
 * - Never drafts an order unless supplier, product, and quantity all matched.
 * - Supports fuzzy name matching (1-2 char tolerance), Hindi number words, unit mapping,
 *   all 9 Kirana intents, and multi-turn follow-up prompts.
 */

(function (global) {
  const DEVANAGARI_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

  const NUMBER_WORDS = {
    'ek': 1, 'एक': 1, 'one': 1,
    'do': 2, 'दो': 2, 'two': 2,
    'teen': 3, 'तीन': 3, 'three': 3,
    'char': 4, 'chaar': 4, 'चार': 4, 'four': 4,
    'panch': 5, 'paanch': 5, 'पांच': 5, 'पाँच': 5, 'five': 5,
    'chhah': 6, 'cheh': 6, 'che': 6, 'छह': 6, 'six': 6,
    'saat': 7, 'sat': 7, 'सात': 7, 'seven': 7,
    'aath': 8, 'ath': 8, 'आठ': 8, 'eight': 8,
    'nau': 9, 'नौ': 9, 'nine': 9,
    'das': 10, 'दस': 10, 'ten': 10,
    'gyarah': 11, 'ग्यारह': 11, 'eleven': 11,
    'barah': 12, 'बारह': 12, 'twelve': 12,
    'pandrah': 15, 'पंद्रह': 15, 'fifteen': 15,
    'bees': 20, 'बीस': 20, 'twenty': 20,
    'pachees': 25, 'पच्चीस': 25, 'twenty five': 25,
    'tees': 30, 'तीस': 30, 'thirty': 30,
    'chalees': 40, 'चालीस': 40, 'forty': 40,
    'pachaas': 50, 'pachas': 50, 'पचास': 50, 'fifty': 50,
    'sau': 100, 'सौ': 100, 'hundred': 100,
    'do sau': 200, 'दो सौ': 200,
    'teen sau': 300, 'तीन सौ': 300,
    'char sau': 400, 'चार सौ': 400,
    'paanch sau': 500, 'panch sau': 500, 'पांच सौ': 500, 'पाँच सौ': 500,
    'hazaar': 1000, 'hazar': 1000, 'हज़ार': 1000, 'हजार': 1000
  };

  const UNIT_MAP = [
    { patterns: ['kilo', 'kg', 'kilogram', 'kilograms', 'किलो', 'किग्रा'], en: 'kg', hi: 'किग्रा' },
    { patterns: ['packet', 'packets', 'pack', 'packs', 'pkt', 'पैकेट'], en: 'packets', hi: 'पैकेट' },
    { patterns: ['dibba', 'dibbe', 'tin', 'tins', 'डिब्बा', 'डिब्बे', 'टिन'], en: 'tins', hi: 'डिब्बे' },
    { patterns: ['bori', 'bag', 'bags', 'sack', 'sacks', 'katta', 'बोरी', 'कट्टा'], en: 'bags', hi: 'बोरी' },
    { patterns: ['crate', 'crates', 'क्रेट'], en: 'crates', hi: 'क्रेट' },
    { patterns: ['litre', 'litres', 'liter', 'liters', 'ltr', 'लीटर'], en: 'litres', hi: 'लीटर' },
    { patterns: ['carton', 'cartons', 'कार्टन'], en: 'cartons', hi: 'कार्टन' },
    { patterns: ['box', 'boxes', 'बॉक्स'], en: 'boxes', hi: 'बॉक्स' },
    { patterns: ['bottle', 'bottles', 'botal', 'बोतल', 'बोतलें'], en: 'bottles', hi: 'बोतल' }
  ];

  const PRODUCT_SYNONYMS = {
    atta: ['atta', 'aata', 'wheat flour', 'chakki atta', 'आटा'],
    maida: ['maida', 'maide', 'refined flour', 'मैदा', 'मैदे'],
    besan: ['besan', 'gram flour', 'बेसन'],
    suji: ['sooji', 'suji', 'rava', 'सूजी', 'रवा'],
    dalia: ['dalia', 'broken wheat', 'दलिया'],
    sugar: ['cheeni', 'chini', 'sugar', 'shakkar', 'चीनी', 'शक्कर'],
    salt: ['namak', 'salt', 'tata salt', 'नमक'],
    oil: ['oil', 'tel', 'sarson', 'mustard oil', 'refined oil', 'sunflower', 'soyabean', 'तेल', 'सरसों'],
    ghee: ['ghee', 'desi ghee', 'cow ghee', 'vanaspati', 'dalda', 'घी', 'वनस्पति'],
    rice: ['rice', 'chawal', 'basmati', 'sona masoori', 'चावल', 'बासमती'],
    poha: ['poha', 'flattened rice', 'पोहा'],
    dal: ['dal', 'daal', 'toor', 'arhar', 'moong dal', 'chana dal', 'masoor', 'rajma', 'pulses', 'दाल', 'तूर', 'अरहर', 'मूंग दाल', 'चना दाल', 'मसूर दाल', 'राजमा'],
    milk: ['milk', 'dudh', 'doodh', 'दूध'],
    paneer: ['paneer', 'पनीर'],
    butter: ['butter', 'makkhan', 'मक्खन'],
    dahi: ['dahi', 'curd', 'दही'],
    cheese: ['cheese', 'चीज़'],
    bread: ['bread', 'loaf', 'ब्रेड', 'rusk', 'toast', 'रस्क', 'टोस्ट'],
    soap: ['soap', 'sabun', 'dettol', 'lifebuoy', 'vim', 'साबुन', 'डेटॉल', 'लाइफबॉय', 'विम'],
    detergent: ['surf', 'surf excel', 'tide', 'detergent', 'washing powder', 'सर्फ', 'टाइड', 'डिटर्जेंट'],
    toothpaste: ['colgate', 'toothpaste', 'कोलगेट', 'पेस्ट'],
    cleaner: ['harpic', 'cleaner', 'हार्पिक'],
    haldi: ['haldi', 'turmeric', 'हल्दी'],
    mirchi: ['mirchi', 'mirch', 'chilli', 'lal mirch', 'लाल मिर्च', 'मिर्च', 'मिर्ची'],
    dhaniya: ['dhaniya', 'coriander', 'धनिया'],
    jeera: ['jeera', 'cumin', 'जीरा'],
    masala: ['masala', 'garam masala', 'kitchen king', 'मसाला', 'मसाले', 'गरम मसाला'],
    namkeen: ['namkeen', 'sev', 'ratlami', 'ratlami sev', 'bhujia', 'bhujiya', 'khatta meetha', 'khata meetha', 'navratan', 'mixture', 'lays', 'chips', 'नमकीन', 'सेव', 'भुजिया', 'मिक्सचर', 'खट्टा मीठा', 'चिप्स'],
    sweets: ['rasgulla', 'rasgula', 'gulab jamun', 'kaju katli', 'soan papdi', 'mithai', 'sweet', 'sweets', 'रसगुल्ला', 'गुलाब जामुन', 'काजू कतली', 'सोन पापड़ी', 'मिठाई'],
    biscuits: ['biscuit', 'biscuits', 'parle-g', 'parle g', 'good day', 'marie', 'bourbon', 'krackjack', 'बिस्कुट', 'बिस्किट', 'पारले जी'],
    maggi: ['maggi', 'noodles', 'मैगी', 'नूडल्स'],
    tea: ['tea', 'chai', 'tata tea', 'चाय', 'टाटा टी'],
    aloo: ['aloo', 'potato', 'आलू'],
    pyaaz: ['pyaaz', 'onion', 'प्याज'],
    tamatar: ['tamatar', 'tomato', 'टमाटर'],
    adrak: ['adrak', 'ginger', 'अदरक'],
    lahsun: ['lahsun', 'garlic', 'लहसुन'],
    beverages: ['cold drink', 'coca cola', 'coca-cola', 'coke', 'thums up', 'frooti', 'juice', 'कोल्ड ड्रिंक', 'कोका कोला', 'फ्रूटी']
  };

  const MONTHS = {
    jan: 1, january: 1, जनवरी: 1,
    feb: 2, february: 2, फरवरी: 2,
    mar: 3, march: 3, मार्च: 3,
    apr: 4, april: 4, अप्रैल: 4,
    may: 5, मई: 5,
    jun: 6, june: 6, जून: 6,
    jul: 7, july: 7, जुलाई: 7,
    aug: 8, august: 8, अगस्त: 8,
    sep: 9, sept: 9, september: 9, सितंबर: 9,
    oct: 10, october: 10, अक्टूबर: 10,
    nov: 11, november: 11, नवंबर: 11,
    dec: 12, december: 12, दिसंबर: 12
  };

  const MAX_AMOUNT_LIMIT = 1000000; // ₹10,00,000

  function normalizeText(raw) {
    let s = String(raw || '').trim().toLowerCase();
    // Convert Devanagari numerals
    s = s.replace(/[०-९]/g, ch => DEVANAGARI_DIGITS[ch] || ch);
    // Join Indian/Western digit grouping commas: "₹5,000" -> "₹5000", "1,00,000" -> "100000", "10,00,000" -> "1000000"
    while (/(\d),(\d)/.test(s)) {
      s = s.replace(/(\d),(\d)/g, '$1$2');
    }
    // Preserve decimal points inside numbers like "1.5 lakh" or "100000.00"
    s = s.replace(/(\d)\.(\d)/g, '$1DECSEP$2');
    // Replace punctuation except spaces, letters/digits, and Devanagari
    s = s.replace(/[^\w\s\u0900-\u097F/-]/g, ' ');
    s = s.replace(/DECSEP/g, '.');
    // Join space-grouped Indian numbers from speech recognition ("1 00 000" -> "100000", "10 00 000" -> "1000000")
    s = s.replace(/\b(\d{1,2})\s+(\d{2})\s+(\d{3})\b/g, '$1$2$3');
    s = s.replace(/\b(\d{1,3})\s+(\d{3})\b/g, '$1$2');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    const dp = Array.from({ length: al + 1 }, (_, i) => i);
    for (let j = 1; j <= bl; j++) {
      let prev = dp[0];
      dp[0] = j;
      for (let i = 1; i <= al; i++) {
        const tmp = dp[i];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
        prev = tmp;
      }
    }
    return dp[al];
  }

  const STOPWORDS = new Set([
    'hai', 'hain', 'kya', 'ka', 'ki', 'ke', 'ko', 'se', 'ne', 'me', 'mein', 'par', 'pe', 'to', 'bhi',
    'karo', 'kar', 'dikhao', 'batao', 'kholo', 'de', 'do', 'dena', 'lena', 'mere', 'mera', 'meri',
    'liye', 'liya', 'diye', 'diya', 'kiye', 'gaya', 'gayi', 'gaye', 'tha', 'the', 'thi',
    'bhai', 'bhaiya', 'paise', 'paisa', 'wapas', 'waapas', 'lauta', 'cancel', 'radd', 'record', 'khatm', 'khatam',
    'pack', 'packs', 'packet', 'packets', 'pure', 'fresh', 'fine', 'super', 'premium', 'special', 'gold', 'taaza',
    'masti', 'quick', 'strong', 'total', 'good', 'gram', 'litre', 'liter', 'kilo', 'bottle', 'bottles',
    'aap', 'the', 'and', 'for', 'are', 'you', 'how', 'much', 'left', 'what', 'where', 'this', 'that',
    'book', 'kam', 'low', 'add', 'call', 'show', 'open', 'khata', 'khatabook', 'passbook', 'stock', 'order'
  ]);

  function fuzzyWordMatch(token, candidate) {
    if (!token || !candidate) return false;
    if (token === candidate) return true;
    if (STOPWORDS.has(token) || STOPWORDS.has(candidate)) return false;
    if (token.length < 4 || candidate.length < 4) return false;
    const minLen = Math.min(token.length, candidate.length);
    const maxDist = minLen >= 6 ? 2 : 1;
    if (Math.abs(token.length - candidate.length) > maxDist) return false;
    return levenshtein(token, candidate) <= maxDist;
  }

  function hasAnyKeyword(norm, keywords) {
    const tokens = norm.split(' ');
    for (const kw of keywords) {
      if (kw.includes(' ')) {
        if (norm.includes(kw)) return true;
      } else {
        if (tokens.includes(kw)) return true;
        if (/^[a-z]+$/.test(kw) && kw.length >= 4) {
          if (tokens.some(t => /^[a-z]+$/.test(t) && fuzzyWordMatch(t, kw))) return true;
        }
      }
    }
    return false;
  }

  function extractNumbers(norm) {
    const found = [];
    // 1. Indian scale multipliers: "1 lakh", "1.5 lakh", "ek lakh", "dedh lakh", "dhai lakh", "50 hazaar", "1 crore"
    const numWordPat = Object.keys(NUMBER_WORDS)
      .sort((a, b) => b.length - a.length)
      .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|');
    const lakhRe = new RegExp(`(?:\\b(\\d+(?:\\.\\d+)?)\\s*(?:lakh|lac|lakhs|लाख)\\b|(?:^|\\s)(${numWordPat}|dedh|डेढ़|dhai|ढाई)\\s*(?:lakh|lac|lakhs|लाख)(?:$|\\s))`, 'g');
    let m;
    while ((m = lakhRe.exec(norm)) !== null) {
      if (m[1]) found.push(Math.round(parseFloat(m[1]) * 100000));
      else if (m[2]) {
        const w = m[2].trim();
        const mult = (w === 'dedh' || w === 'डेढ़') ? 1.5 : ((w === 'dhai' || w === 'ढाई') ? 2.5 : (NUMBER_WORDS[w] || 1));
        found.push(Math.round(mult * 100000));
      }
    }
    const hazaarRe = new RegExp(`(?:\\b(\\d+(?:\\.\\d+)?)\\s*(?:hazaar|hazar|thousand|हज़ार|हजार)\\b|(?:^|\\s)(${numWordPat}|dedh|डेढ़|dhai|ढाई)\\s*(?:hazaar|hazar|thousand|हज़ार|हजार)(?:$|\\s))`, 'g');
    while ((m = hazaarRe.exec(norm)) !== null) {
      if (m[1]) found.push(Math.round(parseFloat(m[1]) * 1000));
      else if (m[2]) {
        const w = m[2].trim();
        const mult = (w === 'dedh' || w === 'डेढ़') ? 1.5 : ((w === 'dhai' || w === 'ढाई') ? 2.5 : (NUMBER_WORDS[w] || 1));
        found.push(Math.round(mult * 1000));
      }
    }
    const croreRe = new RegExp(`(?:\\b(\\d+(?:\\.\\d+)?)\\s*(?:crore|crores|cr|करोड़)\\b|(?:^|\\s)(${numWordPat})\\s*(?:crore|crores|cr|करोड़)(?:$|\\s))`, 'g');
    while ((m = croreRe.exec(norm)) !== null) {
      if (m[1]) found.push(Math.round(parseFloat(m[1]) * 10000000));
      else if (m[2]) found.push(Math.round((NUMBER_WORDS[m[2].trim()] || 1) * 10000000));
    }
    if (found.length) return found;

    // 2. Check composite Hindi "sau" number words
    for (const phrase of ['paanch sau', 'panch sau', 'पांच सौ', 'पाँच सौ', 'do sau', 'दो सौ', 'teen sau', 'तीन सौ', 'char sau', 'चार सौ']) {
      if (norm.includes(phrase)) found.push(NUMBER_WORDS[phrase]);
    }
    // 3. Check numeric digits (skip 4-digit years 2020-2034 ONLY when paired with a date/month context)
    const monthNamesPat = Object.keys(MONTHS).join('|');
    const hasDateMonthContext = new RegExp(`\\b(?:${monthNamesPat})\\b|\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}`).test(norm);
    const digitMatches = norm.match(/\b\d+(?:\.\d+)?\b/g) || [];
    for (const dm of digitMatches) {
      const val = Math.round(parseFloat(dm));
      if (val <= 0) continue;
      if (hasDateMonthContext && val >= 2020 && val <= 2034) continue;
      found.push(val);
    }
    // 3b. Scale "dozen" ("ek dozen", "2 dozen", "दो दर्जन")
    const dozenRe = new RegExp(`(?:\\b(\\d+)\\s*(?:dozen|dozens|darjan|दर्जन)\\b|(?:^|\\s)(${numWordPat})\\s*(?:dozen|dozens|darjan|दर्जन)(?:$|\\s))`, 'g');
    while ((m = dozenRe.exec(norm)) !== null) {
      const cnt = m[1] ? parseInt(m[1], 10) : (NUMBER_WORDS[(m[2] || '').trim()] || 1);
      if (cnt > 0) found.push(cnt * 12);
    }
    if (found.length) return found;

    // 4. Single number words
    if (!found.length) {
      const tokens = norm.split(' ');
      for (const tok of tokens) {
        if (NUMBER_WORDS[tok] !== undefined) {
          found.push(NUMBER_WORDS[tok]);
        }
      }
    }
    return found;
  }

  function extractUnit(norm) {
    const tokens = norm.split(' ');
    for (const u of UNIT_MAP) {
      if (u.patterns.some(p => tokens.includes(p) || norm.includes(p))) {
        return { en: u.en, hi: u.hi };
      }
    }
    return null;
  }

  function extractExpiryDate(norm) {
    // Match "expiry 15 march" / "15 march" / "15/03/2027"
    const slash = norm.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
    if (slash) {
      const dd = slash[1].padStart(2, '0');
      const mm = slash[2].padStart(2, '0');
      let yyyy = slash[3];
      if (yyyy.length === 2) yyyy = `20${yyyy}`;
      return `${yyyy}-${mm}-${dd}`;
    }
    const monthNames = Object.keys(MONTHS).join('|');
    const dm = norm.match(new RegExp(`\\b(\\d{1,2})\\s+(${monthNames})(?:\\s+(\\d{4}))?`));
    if (dm) {
      const dd = parseInt(dm[1], 10);
      const mm = MONTHS[dm[2]];
      const now = new Date();
      let yyyy = dm[3] ? parseInt(dm[3], 10) : now.getFullYear();
      const cand = new Date(yyyy, mm - 1, dd);
      if (!dm[3] && cand < now) yyyy += 1;
      return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return null;
  }

  function matchWholesaler(norm, wholesalers) {
    const tokens = norm.split(' ').filter(Boolean);
    const aliasMap = [
      { id: 'wholesaler_sharma', keys: ['sharma', 'शर्मा'] },
      { id: 'wholesaler_gupta', keys: ['gupta', 'गुप्ता'] },
      { id: 'wholesaler_bharat', keys: ['bharat', 'भारत', 'bhushan'] },
      { id: 'wholesaler_laxmi', keys: ['laxmi', 'lakshmi', 'लक्ष्मी', 'fmcg'] },
      { id: 'supplier_haldiram', keys: ['haldiram', 'haldirams', 'haldirm', 'hardeeram', 'hardeoram', 'har deoram', 'हल्दीराम', 'हरदीराम'] },
      { id: 'supplier_bikaner', keys: ['bikaner', 'bikanervala', 'बीकानेर', 'बीकानेरवाला'] },
      { id: 'wholesaler_everest', keys: ['everest', 'mdh', 'एवरेस्ट'] },
      { id: 'wholesaler_royal_rice', keys: ['royal', 'रॉयल'] },
      { id: 'supplier_dairyfresh', keys: ['dairyfresh', 'dairy fresh', 'डेयरीफ्रेश'] },
      { id: 'wholesaler_biscuit', keys: ['britannia', 'parle agency', 'parle britannia', 'ब्रिटानिया', 'पारले एजेंसी'] },
      { id: 'supplier_kisan_mandi', keys: ['kisan', 'किसान', 'ghazipur'] },
      { id: 'supplier_quickbite', keys: ['quickbite', 'quick bite', 'क्विकबाइट'] }
    ];

    for (const entry of aliasMap) {
      const w = (wholesalers || []).find(x => x.id === entry.id);
      if (!w) continue;
      for (const k of entry.keys) {
        if (k.includes(' ')) {
          if (norm.includes(k)) return w;
        } else if (tokens.includes(k) || (!/^[a-z]+$/.test(k) && norm.includes(k))) {
          return w;
        } else if (/^[a-z]+$/.test(k) && k.length >= 4 && tokens.some(t => /^[a-z]+$/.test(t) && fuzzyWordMatch(t, k))) {
          return w;
        }
      }
    }

    // Dynamic fallback for custom wholesaler brand words only (ignore generic/product category terms)
    const genericWords = new Set([
      'traders', 'wholesale', 'express', 'direct', 'mandi', 'hub', 'agency', 'distributors', 'provisions',
      'sweets', 'namkeen', 'spices', 'rice', 'grain', 'grains', 'depot', 'milk', 'dairy', 'biscuits', 'biscuit',
      'fresh', 'snacks', 'cold', 'drink', 'drinks', 'oils', 'oil', 'chakki', 'atta', 'mill', 'kirana', 'online',
      'food', 'delivery', 'fmcg', 'soap', 'farm', 'bulk', 'staples', 'amul', 'parle', 'puri', 'bhandar',
      'ट्रेडर्स', 'होलसेल', 'एक्सप्रेस', 'डायरेक्ट', 'मंडी', 'हब', 'एजेंसी', 'डिस्ट्रीब्यूटर', 'स्वीट्स',
      'नमकीन', 'मसाला', 'राइस', 'अनाज', 'डिपो', 'मिल्क', 'बिस्कुट', 'फ्रेश', 'स्नैक्स', 'कोल्ड',
      'ड्रिंक्स', 'चक्की', 'आटा', 'मिल', 'किराना', 'दाल', 'साबुन', 'आलू', 'प्याज', 'टमाटर', 'बोरी', 'तेल', 'दूध'
    ]);
    for (const w of (wholesalers || [])) {
      const nameTokens = normalizeText(`${w.name} ${w.name_hindi || ''}`).split(' ').filter(t => t.length >= 4 && !genericWords.has(t));
      for (const nt of nameTokens) {
        if (tokens.includes(nt) || tokens.some(t => fuzzyWordMatch(t, nt))) return w;
      }
    }
    return null;
  }

  function matchCustomersAll(norm, passbook) {
    const tokens = norm.split(' ').filter(Boolean);
    const exactFullHits = [];
    const exactFirstHits = [];
    const fuzzyHits = [];
    const ignoreFollowWords = new Set(['ne', 'ko', 'se', 'ka', 'ke', 'ki', 'ji', 'bhai', 'bhaiya', 'ने', 'को', 'से', 'का', 'के', 'की', 'जी']);

    for (const c of (passbook || [])) {
      const enNorm = normalizeText(c.customer_name || '');
      const hiNorm = normalizeText(c.customer_name_hindi || '');
      if (!enNorm && !hiNorm) continue;

      // Pass 1: Exact full name match (either English or Hindi)
      if ((enNorm && norm.includes(enNorm)) || (hiNorm && norm.includes(hiNorm))) {
        exactFullHits.push(c);
        continue;
      }

      const nameParts = [...new Set(`${enNorm} ${hiNorm}`.split(' ').filter(Boolean))];
      const firstEn = enNorm.split(' ').filter(Boolean)[0] || '';
      const firstHi = hiNorm.split(' ').filter(Boolean)[0] || '';

      // Pass 2: Exact first-name match (ensure a conflicting explicit last name wasn't given, e.g. "Pooja Verma" != "Pooja Sharma")
      const fIdx = firstEn ? tokens.indexOf(firstEn) : (firstHi ? tokens.indexOf(firstHi) : -1);
      if (fIdx !== -1) {
        const nextTok = tokens[fIdx + 1];
        const hasConflictingLast = nextTok && nextTok.length >= 3 && !ignoreFollowWords.has(nextTok) &&
          !/^\d/.test(nextTok) && !nameParts.includes(nextTok) && !STOPWORDS.has(nextTok) && !CMD_NOISE_WORDS.has(nextTok);
        // If user said "<First> <CommandWord>" (e.g. "Pooja ne 450...") -> exactFirstHit
        // Only reject if <NextTok> looks like a distinct surname (e.g. two capitalized words or explicit mismatch not in verbs/nouns)
        const nonNameCues = new Set(['ne', 'ko', 'se', 'ka', 'ke', 'ki', 'utha', 'uthaye', 'liya', 'liye', 'wapas', 'wapis', 'lauta', 'dediye', 'de', 'diye', 'jama', 'paid', 'owes', 'reminder', 'hisab', 'khata', 'udhaar', 'udhar', 'kitna', 'maine', 'aur', 'ek', 'rs']);
        if (!hasConflictingLast || nonNameCues.has(nextTok)) {
          exactFirstHits.push(c);
          continue;
        }
      }

      // Pass 3: Fuzzy match only on first names (avoid confusing "Karan Gupta" with "Rajesh Gupta" via surname, or "Rajesh" with "Ramesh" when exact match already hit)
      if ((firstEn && firstEn.length >= 4 && tokens.some(t => fuzzyWordMatch(t, firstEn))) ||
          (firstHi && firstHi.length >= 4 && tokens.some(t => fuzzyWordMatch(t, firstHi)))) {
        fuzzyHits.push(c);
      }
    }

    if (exactFullHits.length) return exactFullHits;
    if (exactFirstHits.length) return exactFirstHits;
    return fuzzyHits;
  }

  function matchCustomer(norm, passbook) {
    const all = matchCustomersAll(norm, passbook);
    return all.length === 1 ? all[0] : (all.length > 1 ? all[0] : null);
  }

  function extractNewCustomerName(rawText) {
    // Handle commas, repeated words, e.g. "Karan, 10 kilo aata aur daal leke gaya", "Karan le gaya", "Mohan ko 500 ka udhaar likho"
    const cleaned = String(rawText || '').replace(/[,.;:!?]+/g, ' ').replace(/\s+/g, ' ').trim();
    const skip = new Set([
      'main', 'mujhe', 'kal', 'aaj', 'mere', 'hamare', 'add', 'record', 'show', 'send', 'call',
      'udhaar', 'udhar', 'उधार', 'ek', 'do', 'teen', 'stock', 'स्टॉक', 'samaan', 'saman', 'सामान',
      'person', 'ek person', 'aadmi', 'admi', 'ek aadmi', 'banda', 'ek banda', 'kisi', 'koi', 'someone', 'anybody', 'customer', 'grahak', 'व्यक्ति', 'आदमी', 'ग्राहक',
      'dudh', 'doodh', 'milk', 'atta', 'aata', 'cheeni', 'chini', 'sugar', 'chawal', 'rice',
      'oil', 'tel', 'ghee', 'dal', 'daal', 'maggi', 'bread', 'paneer', 'dahi', 'namak', 'salt', 'haldi', 'chai', 'tea'
    ]);
    const cleanCand = (s) => {
      const parts = String(s || '').trim().split(/\s+/).filter(Boolean);
      const deduped = parts.filter((w, idx) => idx === 0 || w.toLowerCase() !== parts[idx - 1].toLowerCase());
      return deduped.join(' ').trim();
    };

    const m1 = cleaned.match(/^([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)\s+(?:ko|ne|se|ka|ke|ki|को|ने|से|का)\s+/i);
    if (m1) {
      const cand = cleanCand(m1[1]);
      if (cand && !skip.has(cand.toLowerCase())) return cand;
    }
    const mNum = cleaned.match(/^([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)\s+(?:₹|rs\.?|rupaye|rupees|supe)?\s*\d+/i);
    if (mNum) {
      const cand = cleanCand(mNum[1]);
      if (cand && !skip.has(cand.toLowerCase())) return cand;
    }
    const mVerb = cleaned.match(/^([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)\s+(?:utha|leke|le\s+gaya|le\s+gayi|liya|liye|उठा|लेकर|ले|लिया)\b/i);
    if (mVerb) {
      const cand = cleanCand(mVerb[1]);
      if (cand && !skip.has(cand.toLowerCase())) return cand;
    }
    const m2 = cleaned.match(/\b(?:for|to|from)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)$/i);
    if (m2) {
      const cand = cleanCand(m2[1]);
      if (cand && !skip.has(cand.toLowerCase())) return cand;
    }
    return null;
  }

  function extractBorrowedItemsPhrase(rawText, custName) {
    let s = String(rawText || '');
    while (/(\d),(\d)/.test(s)) s = s.replace(/(\d),(\d)/g, '$1$2');
    s = s.replace(/[,.;:!?]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (custName) {
      const esc = custName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      s = s.replace(new RegExp('^' + esc + '(?:\\s+(?:ko|ne|ka|ke|ki|को|ने|का))?\\s+', 'i'), '');
    }
    // Strip rupee prefix ONLY when a currency cue is actually present (never strip "10" from "10 kilo aata")
    s = s.replace(/^(?:₹|rs\.?)\s*\d+\s*(?:rupaye|rupees|rupay|rupee|supe|रुपये|रुपए|रु)?\s*(?:ka|ke|ki|का|के|की)?\s*/i, '');
    s = s.replace(/^\d+\s+(?:rupaye|rupees|rupay|rupee|supe|रुपये|रुपए|रु)\s*(?:ka|ke|ki|का|के|की)?\s*/i, '');
    s = s.replace(/\b(?:utha|leke|lekar|le\s+gaya|le\s+gayi|le\s+gaye|lekar\s+gaye|le\s+ke\s+gaya|gaya|gayi|gaye|liya|liye|udhaar|udhar|likho|karo|hai|mein|मे|उठा|लेकर|ले|गया|गई|गए|लिया|उधार|लिखो|है)\b/gi, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    if (/^\d+$/.test(s)) return '';
    return s;
  }

  function detectProductQuery(norm, inventory = []) {
    // Strip wholesaler names so "Haldiram" does not match "haldi", and skip month names (so "March" never matches "mirch")
    const stripped = norm.replace(/\b(haldiram|haldirams|haldirm|hardeeram|hardeoram|har\s+deoram|bikanervala|bikaner|sharma|gupta|everest|bharat|laxmi|royal|dairyfresh|kisan|quickbite)\b/g, ' ')
      .replace(/हल्दीराम|हरदीराम|बीकानेरवाला|शर्मा|गुप्ता|एवरेस्ट|भारत|लक्ष्मी/g, ' ');
    const tokens = stripped.split(' ').filter(t => t && MONTHS[t] === undefined);

    // Specific phrase / keyword matches in order of specificity
    const specificTerms = [
      'khatta meetha', 'khata meetha', 'खट्टा मीठा', 'aloo bhujia', 'ratlami sev', 'gulab jamun',
      'moong dal', 'toor dal', 'arhar dal', 'chana dal', 'masoor dal',
      'kaju katli', 'soan papdi', 'garam masala', 'kitchen king', 'parle g', 'parle ji', 'parle-g', 'paldeji', 'parleji', 'good day', 'tata tea', 'tata salt',
      'cold drink', 'coca cola', 'thums up', 'mustard oil', 'refined oil', 'desi ghee', 'hari mirch', 'green chilli',
      'rasgulla', 'rasgula', 'sev', 'bhujia', 'namkeen', 'mithai', 'navratan', 'haldi', 'mirchi', 'mirch', 'dhaniya', 'jeera', 'masala',
      'atta', 'aata', 'aate', 'maida', 'maide', 'besan', 'sooji', 'suji', 'dalia', 'cheeni', 'chini', 'sugar', 'namak', 'salt',
      'chawal', 'rice', 'basmati', 'poha', 'dal', 'daal', 'rajma', 'oil', 'tel', 'ghee',
      'dudh', 'doodh', 'milk', 'paneer', 'butter', 'dahi', 'cheese', 'bread', 'rusk',
      'parle', 'biscuit', 'biscuits', 'maggi', 'noodles', 'kurkure', 'oreo', 'marie', 'bourbon', 'krackjack', 'bournvita', 'horlicks',
      'tea', 'chai', 'coffee', 'soap', 'sabun', 'dettol', 'lifebuoy', 'surf', 'tide', 'vim', 'colgate', 'harpic',
      'aloo', 'potato', 'pyaaz', 'onion', 'tamatar', 'tomato', 'adrak', 'lahsun', 'frooti', 'coke', 'pepsi', 'slice', 'maaza', 'lays',
      'आटा', 'आटे', 'मैदा', 'मैदे', 'बेसन', 'सूजी', 'दलिया', 'चीनी', 'नमक', 'चावल', 'पोहा', 'दाल', 'तेल', 'घी', 'दूध', 'पनीर', 'मक्खन', 'दही', 'ब्रेड', 'रस्क',
      'हल्दी', 'मिर्च', 'मिर्ची', 'धनिया', 'जीरा', 'मसाला', 'रसगुल्ला', 'गुलाब जामुन', 'सेव', 'भुजिया', 'नमकीन', 'मिठाई',
      'पारले जी', 'पारले', 'बिस्कुट', 'बिस्किट', 'मैगी', 'चाय', 'कॉफी', 'साबुन', 'सर्फ', 'कोलगेट', 'हार्पिक', 'आलू', 'प्याज', 'टमाटर'
    ];

    for (const term of specificTerms) {
      if (term.includes(' ')) {
        if (stripped.includes(term)) return term;
      } else {
        if (tokens.includes(term)) return term;
        if (/^[a-z]+$/.test(term) && term.length >= 4 && tokens.some(t => /^[a-z]+$/.test(t) && fuzzyWordMatch(t, term))) {
          return term;
        }
      }
    }

    // Dynamic fallback: match any custom item already in the shop's inventory
    const invSkip = new Set(['tata', 'mdh', 'everest', 'amul', 'fortune', 'madhur', 'britannia', 'nestle', 'india', 'gate', 'shuddh', 'whole', 'wheat', 'kachi', 'ghani', 'sampann', 'feast', 'thick', 'moti', 'original', 'iodised', 'chakki', 'crystal', 'toned', 'glucose', 'pasteurised', 'malai', 'nashik']);
    for (const inv of (inventory || [])) {
      const candWords = normalizeText(`${inv.name_hinglish} ${inv.name_hindi}`).split(' ').filter(w => w.length >= 3 && !STOPWORDS.has(w) && !invSkip.has(w));
      for (const cw of candWords) {
        if (tokens.includes(cw) || (cw.length >= 4 && tokens.some(t => fuzzyWordMatch(t, cw)))) {
          return cw;
        }
      }
    }

    // Master catalog brand / item fallback for 2,958+ SKUs
    const catHits = matchMasterCatalog(stripped, { limit: 1 });
    if (catHits.length) {
      return catHits[0].brand ? `${catHits[0].brand} ${catHits[0].subcategory || ''}`.trim().toLowerCase() : catHits[0].name.toLowerCase();
    }
    return null;
  }

  function extractPackSizeHint(norm) {
    // e.g. "50g", "100g", "200ml", "1L", or "5 kilo 10 bag" -> "5kg"
    const mSeq = norm.match(/\b(\d+(?:\.\d+)?)\s*(kilo|kg|kilogram|litre|liter|l)\b(?=\s+\d+)/i);
    if (mSeq) {
      const n = mSeq[1];
      const u = /^l/i.test(mSeq[2]) ? 'L' : 'kg';
      return `${n}${u}`;
    }
    const mCompact = norm.match(/\b(\d+(?:\.\d+)?)\s*(g|gm|gram|ml|l|kg)\b/i);
    if (mCompact) {
      const n = mCompact[1];
      let u = mCompact[2].toLowerCase();
      if (u === 'gm' || u === 'gram') u = 'g';
      else if (u === 'l') u = 'L';
      return `${n}${u}`;
    }
    return null;
  }

  function extractPriceHint(norm) {
    const m = norm.match(/\b(\d+)\s*(?:rupaye|rupee|rupees|rs|₹)?\s*(?:wala|wali|wale|pack)\b/i);
    if (m) return parseInt(m[1], 10);
    const m2 = norm.match(/\b(?:rs|₹)\s*(\d+)\b/i);
    if (m2) return parseInt(m2[1], 10);
    return null;
  }

  function extractOrderQuantity(norm, sizeHint, priceHint = null) {
    let cleaned = norm;
    if (priceHint) {
      cleaned = cleaned.replace(new RegExp(`\\b${priceHint}\\s*(?:rupaye|rupee|rupees|rs|₹)?\\s*(?:wala|wali|wale|pack)?\\b`, 'gi'), ' ');
      cleaned = cleaned.replace(new RegExp(`\\b(?:rs|₹)\\s*${priceHint}\\b`, 'gi'), ' ');
    }
    if (sizeHint) {
      // Remove size substring so "5 kilo 10 bag" returns 10 instead of 5
      const nPart = sizeHint.replace(/[^0-9.]/g, '');
      cleaned = cleaned.replace(new RegExp(`\\b${nPart}\\s*(?:kilo|kg|kilogram|gram|gm|g|litre|liter|l|ml)\\b`, 'i'), ' ');
    }
    const nums = extractNumbers(cleaned);
    return nums.length ? nums[0] : null;
  }

  const CMD_NOISE_WORDS = new Set([
    ...STOPWORDS,
    'book', 'mangao', 'mangwa', 'mangva', 'order', 'kharid', 'chahiye', 'jodo', 'dalo', 'badhao',
    'bika', 'biki', 'becha', 'bechi', 'bik', 'sold', 'wala', 'wali', 'wale', 'rupaye', 'rupee', 'rupees',
    'expiry', 'expire', 'expiring', 'bacha', 'bachi', 'bache', 'kitna', 'kitni', 'kitne', 'kaun', 'sa',
    'hone', 'वाला', 'मंगाओ', 'मंगवा', 'ऑर्डर', 'जोड़ो', 'बिका', 'बेची', 'बचा', 'बची', 'कितना', 'कितनी',
    'कौन', 'खत्म', 'होने', 'एक्सपायरी', 'एक्सपायर', 'सामान', 'दो', 'दे', 'कर', 'करो', 'है', 'में', 'से', 'का', 'के', 'की',
    'jan', 'january', 'feb', 'february', 'mar', 'march', 'apr', 'april', 'may', 'jun', 'june',
    'jul', 'july', 'aug', 'august', 'sep', 'september', 'oct', 'october', 'nov', 'november', 'dec', 'december',
    'bag', 'bags', 'pkt', 'pkts', 'box', 'boxes', 'tin', 'tins', 'dozen', 'darjan', 'ml', 'gm', 'kg', 'g', 'l'
  ]);

  function matchMasterCatalog(rawText, opts = {}) {
    const master = (typeof global !== 'undefined' && Array.isArray(global.MASTER_CATALOG)) ? global.MASTER_CATALOG : [];
    if (!master.length) return [];

    const norm = normalizeText(rawText)
      .replace(/\b(haldiram|haldirams|hardeeram|bikanervala|bikaner|sharma|gupta|everest|bharat|laxmi|royal|dairyfresh|kisan|quickbite)\b/g, ' ')
      .replace(/हल्दीराम|बीकानेरवाला|शर्मा|गुप्ता|भारत|लक्ष्मी/g, ' ');

    const tokens = norm.split(' ').filter(t =>
      t && t.length >= 2 && !/^\d+(?:\.\d+)?$/.test(t) && !CMD_NOISE_WORDS.has(t)
    );
    if (!tokens.length) return [];

    // Include de-hyphenated & de-spaced forms ("parle-g" -> "parle g", "parleg") for strong exact brand/item matching
    const phraseVariants = [...tokens];
    for (const t of tokens) {
      if (t.includes('-')) {
        phraseVariants.push(t.replace(/-/g, ' '));
        phraseVariants.push(t.replace(/-/g, ''));
      }
    }

    // Expand common Hindi/Hinglish category synonyms only as weak fallback
    const expanded = new Set(phraseVariants);
    for (const grp of Object.values(PRODUCT_SYNONYMS)) {
      if (phraseVariants.some(t => grp.includes(t))) {
        grp.forEach(s => {
          if (!s.includes(' ')) expanded.add(s);
        });
      }
    }
    const queryWords = Array.from(expanded);
    const sizeHint = opts.sizeHint ? opts.sizeHint.toLowerCase() : null;
    const priceHint = opts.priceHint || null;

    const scored = [];
    for (let i = 0; i < master.length; i++) {
      const m = master[i];
      const nameLow = (m.name || '').toLowerCase();
      const aliasList = (m.aliases || []).map(a => a.toLowerCase());
      const searchStr = m._search || `${m.name} ${m.name_hi} ${m.brand}`.toLowerCase();
      const brandLow = (m.brand || '').toLowerCase();
      let score = 0;

      // Require direct/alias match on user tokens before allowing category expansion
      let rawHits = 0;
      for (const t of phraseVariants) {
        if (brandLow === t) {
          score += 24;
          rawHits++;
        } else if (hasWholeTerm(nameLow, t)) {
          score += 22;
          rawHits++;
        } else if (aliasList.some(a => a === t)) {
          score += 20;
          rawHits++;
        } else if (hasWholeTerm(searchStr, t)) {
          score += 14;
          rawHits++;
        } else if (aliasList.some(a => t.length >= 4 && a.length >= 4 && levenshtein(t, a) <= 1)) {
          score += 10;
          rawHits++;
        } else if (t.length >= 4 && /^[a-z]+$/.test(t)) {
          const nameWords = nameLow.split(/[\s-]+/);
          if (nameWords.some(nw => nw.length >= 4 && fuzzyWordMatch(t, nw))) {
            score += 6;
            rawHits++;
          }
        }
      }

      if (rawHits === 0) {
        let synHits = 0;
        for (const qw of queryWords) {
          if (hasWholeTerm(searchStr, qw)) synHits++;
        }
        if (!synHits) continue;
        score += Math.min(8, synHits * 3);
      }

      if (sizeHint && m.size && m.size.toLowerCase() === sizeHint) score += 20;
      if (priceHint && Number(m.mrp) === priceHint) score += 22;

      if (score >= 10) scored.push({ item: m, score });
    }

    scored.sort((a, b) => b.score - a.score);
    const limit = opts.limit || 20;
    return scored.slice(0, limit).map(x => x.item);
  }

  function detectCategoryFromText(norm) {
    const cats = (typeof global !== 'undefined' && Array.isArray(global.CATALOG_CATEGORIES)) ? global.CATALOG_CATEGORIES : [];
    const map = [
      { keys: ['biscuit', 'biscuits', 'cookie', 'cookies', 'बिस्कुट', 'बिस्किट'], cat: 'Biscuits & Cookies' },
      { keys: ['atta', 'flour', 'maida', 'besan', 'suji', 'आटा', 'मैदा', 'बेसन'], cat: 'Atta & Flours' },
      { keys: ['rice', 'chawal', 'poha', 'चावल', 'पोहा'], cat: 'Rice & Poha' },
      { keys: ['dal', 'daal', 'rajma', 'chana', 'दाल', 'राजमा'], cat: 'Pulses & Dal' },
      { keys: ['oil', 'tel', 'ghee', 'तेल', 'घी'], cat: 'Cooking Oils & Ghee' },
      { keys: ['sugar', 'chini', 'cheeni', 'salt', 'namak', 'jaggery', 'चीनी', 'नमक', 'गुड़'], cat: 'Salt, Sugar & Jaggery' },
      { keys: ['masala', 'spice', 'haldi', 'mirch', 'jeera', 'मसाला', 'मसाले', 'हल्दी'], cat: 'Ground Masala & Blends' },
      { keys: ['tea', 'chai', 'coffee', 'चाय', 'कॉफी'], cat: 'Tea & Coffee' },
      { keys: ['milk', 'dudh', 'doodh', 'paneer', 'curd', 'dahi', 'butter', 'cheese', 'दूध', 'दही', 'पनीर'], cat: 'Dairy & Paneer' },
      { keys: ['chips', 'namkeen', 'bhujia', 'sev', 'नमकीन', 'चिप्स'], cat: 'Chips & Namkeen' },
      { keys: ['chocolate', 'candy', 'toffee', 'चॉकलेट', 'टॉफी'], cat: 'Chocolates & Candy' },
      { keys: ['noodles', 'maggi', 'oats', 'pasta', 'मैगी', 'नूडल्स'], cat: 'Noodles, Oats & Ready Mix' },
      { keys: ['cold drink', 'juice', 'water', 'drink', 'कोल्ड ड्रिंक', 'जूस'], cat: 'Cold Drinks & Juices' },
      { keys: ['bread', 'rusk', 'cake', 'ब्रेड', 'रस्क'], cat: 'Bakery & Bread' },
      { keys: ['soap', 'sabun', 'handwash', 'साबुन'], cat: 'Soap & Body Wash' },
      { keys: ['shampoo', 'hair oil', 'शैम्पू'], cat: 'Shampoo & Hair Oil' },
      { keys: ['toothpaste', 'brush', 'colgate', 'टूथपेस्ट'], cat: 'Oral Care' },
      { keys: ['perfume', 'deo', 'deodorant', 'परफ्यूम', 'डियो'], cat: 'Perfumes & Deodorants' },
      { keys: ['detergent', 'surf', 'cleaner', 'harpic', 'lizol', 'vim', 'डिटर्जेंट', 'सर्फ'], cat: 'Detergents & Cleaners' },
      { keys: ['agarbatti', 'dhoop', 'kapoor', 'kumkum', 'pooja samagri', 'pooja items', 'अगरबत्ती', 'धूप'], cat: 'Pooja Items' }
    ];
    for (const row of map) {
      if (hasAnyKeyword(norm, row.keys)) {
        const meta = cats.find(c => c.key === row.cat);
        return { key: row.cat, hi: meta ? meta.hi : row.cat };
      }
    }
    return null;
  }

  function suggestClosestItems(unknownPhrase, inventory = [], products = [], maxResults = 3) {
    const qWords = normalizeText(unknownPhrase).split(' ').filter(w => w.length >= 3 && !STOPWORDS.has(w));
    if (!qWords.length) return [];
    const basePool = [
      { key: 'maida', label: 'Maida', labelHi: 'मैदा' },
      { key: 'atta', label: 'Atta', labelHi: 'आटा' },
      { key: 'daal', label: 'Daal', labelHi: 'दाल' },
      { key: 'dalia', label: 'Dalia', labelHi: 'दलिया' },
      { key: 'dahi', label: 'Dahi', labelHi: 'दही' },
      { key: 'dudh', label: 'Milk (Dudh)', labelHi: 'दूध' },
      { key: 'cheeni', label: 'Sugar (Cheeni)', labelHi: 'चीनी' },
      { key: 'chawal', label: 'Rice (Chawal)', labelHi: 'चावल' },
      { key: 'besan', label: 'Besan', labelHi: 'बेसन' },
      { key: 'suji', label: 'Suji', labelHi: 'सूजी' },
      { key: 'poha', label: 'Poha', labelHi: 'पोहा' },
      { key: 'namak', label: 'Salt (Namak)', labelHi: 'नमक' },
      { key: 'bread', label: 'Bread', labelHi: 'ब्रेड' },
      { key: 'maggi', label: 'Maggi', labelHi: 'मैगी' },
      { key: 'parle-g', label: 'Parle-G Biscuit', labelHi: 'पारले-जी बिस्कुट' },
      { key: 'haldi', label: 'Haldi', labelHi: 'हल्दी' },
      { key: 'oil', label: 'Oil', labelHi: 'तेल' },
      { key: 'ghee', label: 'Ghee', labelHi: 'घी' },
      { key: 'paneer', label: 'Paneer', labelHi: 'पनीर' },
      { key: 'chai', label: 'Tea (Chai)', labelHi: 'चाय' }
    ];
    for (const inv of (inventory || [])) {
      const first = normalizeText(inv.name_hinglish).split(' ')[0];
      if (first && !basePool.some(x => x.key === first)) {
        basePool.push({ key: first, label: inv.name_hinglish, labelHi: inv.name_hindi || inv.name_hinglish });
      }
    }
    const scored = [];
    for (const q of qWords) {
      for (const item of basePool) {
        const dist = levenshtein(q, item.key);
        const maxAllowed = Math.max(2, Math.floor(Math.max(q.length, item.key.length) * 0.5));
        if (dist <= maxAllowed) {
          let score = dist;
          if (q.slice(-2) === item.key.slice(-2)) score -= 0.4;
          if (q[0] === item.key[0]) score -= 0.25;
          scored.push({ ...item, score });
        }
      }
    }
    scored.sort((a, b) => a.score - b.score);
    const unique = [];
    for (const s of scored) {
      if (!unique.some(u => u.key === s.key)) unique.push(s);
      if (unique.length >= maxResults) break;
    }
    if (!unique.length && (inventory || []).length) {
      for (const inv of inventory.slice(0, maxResults)) {
        unique.push({ key: inv.name_hinglish, label: inv.name_hinglish, labelHi: inv.name_hindi || inv.name_hinglish });
      }
    }
    return unique;
  }

  function hasWholeTerm(text, term) {
    if (!text || !term) return false;
    const t = term.toLowerCase().trim();
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (/^[a-z0-9\s-]+$/.test(t)) {
      return new RegExp(`(?:^|[^a-z0-9])${esc}(?:$|[^a-z0-9])`).test(text);
    }
    return new RegExp(`(?:^|[\\s,./()\\-:;!?])${esc}(?:$|[\\s,./()\\-:;!?])`).test(text);
  }

  function findMatchingProducts(productTerm, products) {
    if (!productTerm || !products || !products.length) return [];
    const q = productTerm.toLowerCase().trim();
    let matchedCatKey = null;
    let catSyns = [q];
    for (const [catKey, syns] of Object.entries(PRODUCT_SYNONYMS)) {
      if (syns.includes(q)) {
        matchedCatKey = catKey;
        catSyns = [...new Set([q, ...syns])];
        break;
      }
    }

    // Prevent snack/sweet items (e.g. Haldiram Salted Moong Dal, Aloo Bhujia, Soan Papdi, Good Day Butter)
    // from falsely posing as staple cooking ingredients (pulses, potatoes, cooking ghee, butter, spices).
    const excludedCategoriesByQuery = {
      dal: new Set(['namkeen', 'sweets', 'atta']),
      aloo: new Set(['namkeen', 'sweets']),
      ghee: new Set(['sweets', 'namkeen']),
      butter: new Set(['biscuits', 'sweets']),
      haldi: new Set(['namkeen', 'sweets']),
      mirchi: new Set(['namkeen', 'sweets']),
      masala: new Set(['namkeen', 'sweets']),
      salt: new Set(['namkeen', 'sweets']),
      tea: new Set(['biscuits'])
    };
    const excludedCats = excludedCategoriesByQuery[matchedCatKey] || null;

    const scored = [];
    for (const p of products) {
      if (excludedCats && excludedCats.has(p.category)) continue;
      // Strip wholesaler prefix words so brand names never leak into product matching
      const rawNameEn = String(p.name_hinglish || '').replace(/^(Haldiram'?s?|Bikanervala|Sharma Traders|Gupta Kirana Wholesale|Bharat Provisions|Laxmi FMCG)\s+/i, '');
      const rawNameHi = String(p.name_hindi || '').replace(/^(हल्दीराम|बीकानेरवाला|शर्मा|गुप्ता|भारत|लक्ष्मी)\s+/g, '');
      const hay = `${rawNameEn} ${rawNameHi} ${(p.keywords || []).join(' ')}`.toLowerCase();

      let score = 0;
      if (hasWholeTerm(hay, q)) score += 10;
      else if (catSyns.some(s => hasWholeTerm(hay, s))) score += 4;
      if (score > 0) scored.push({ product: p, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map(x => x.product);
  }

  const INVENTORY_TRANSLATIONS = [
    ['atta', 'aata', 'aate', 'wheat flour', 'आटा', 'आटे'],
    ['maida', 'maide', 'refined flour', 'मैदा', 'मैदे'],
    ['besan', 'gram flour', 'बेसन'],
    ['suji', 'sooji', 'rava', 'सूजी'],
    ['cheeni', 'chini', 'sugar', 'चीनी'],
    ['namak', 'salt', 'tata salt', 'नमक'],
    ['chawal', 'rice', 'basmati', 'चावल'],
    ['poha', 'पोहा'],
    ['dal', 'daal', 'toor', 'arhar', 'moong', 'chana', 'दाल'],
    ['oil', 'tel', 'sarson', 'mustard oil', 'refined oil', 'तेल'],
    ['ghee', 'desi ghee', 'घी'],
    ['dudh', 'doodh', 'milk', 'दूध'],
    ['dahi', 'curd', 'दही'],
    ['paneer', 'पनीर'],
    ['butter', 'makkhan', 'मक्खन'],
    ['bread', 'ब्रेड'],
    ['maggi', 'noodles', 'मैगी'],
    ['parle', 'parle g', 'parle-g', 'paldeji', 'parleji', 'biscuit', 'बिस्कुट', 'पारले'],
    ['haldi', 'turmeric', 'हल्दी'],
    ['mirch', 'mirchi', 'chilli', 'लाल मिर्च', 'मिर्च'],
    ['masala', 'garam masala', 'मसाला'],
    ['chai', 'tea', 'tata tea', 'चाय'],
    ['sabun', 'soap', 'dettol', 'lifebuoy', 'साबुन', 'डेटॉल'],
    ['surf', 'surf excel', 'detergent', 'सर्फ'],
    ['colgate', 'toothpaste', 'कोलगेट'],
    ['cold drink', 'coca cola', 'coke', 'frooti', 'कोल्ड ड्रिंक'],
    ['aloo', 'potato', 'आलू'],
    ['pyaaz', 'onion', 'प्याज'],
    ['tamatar', 'tomato', 'टमाटर'],
    ['khatta meetha', 'khata meetha', 'खट्टा मीठा'],
    ['rasgulla', 'rasgula', 'रसगुल्ला']
  ];

  function findMatchingInventory(productTerm, inventory, opts = {}) {
    if (!productTerm || !inventory || !inventory.length) return [];
    const q = productTerm.toLowerCase().trim();
    const sizeHint = opts.sizeHint ? opts.sizeHint.toLowerCase() : null;
    const priceHint = opts.priceHint || null;

    let transSyns = [q];
    for (const grp of INVENTORY_TRANSLATIONS) {
      if (grp.includes(q)) {
        transSyns = grp;
        break;
      }
    }

    const qTokens = q.split(/\s+/).filter(t => t.length >= 2 && !CMD_NOISE_WORDS.has(t));
    const scored = [];
    for (const i of inventory) {
      const hay = (i._search || `${i.name_hinglish} ${i.name_hindi}`).toLowerCase();
      let score = 0;
      if (hasWholeTerm(hay, q)) score += 15;
      else if (transSyns.some(s => hasWholeTerm(hay, s))) score += 10;
      else if (qTokens.length) {
        let hits = 0;
        for (const t of qTokens) if (hasWholeTerm(hay, t)) hits++;
        if (hits > 0) score += hits * 7;
      }
      if (score <= 0) continue;
      if (sizeHint && i.size && i.size.toLowerCase() === sizeHint) score += 20;
      if (priceHint && Number(i.mrp || i.selling_price) === priceHint) score += 22;
      scored.push({ item: i, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map(x => x.item);
  }

  function buildSaleConfirmation(raw, invItem, qty) {
    const cur = Number(invItem.current_stock || 0);
    const nextQty = Math.max(0, cur - qty);
    const unitEn = invItem.unit_hinglish || 'packets';
    const unitHi = invItem.unit_hindi || 'पैकेट';
    return makeReply('record_sale', {
      raw,
      action: 'execute_record_sale',
      target_tab: 'inventory',
      auto_execute: false,
      requires_confirmation: true,
      parameters: {
        item_id: invItem.id,
        productId: invItem.productId || invItem.id,
        name: invItem.name_hinglish,
        name_hi: invItem.name_hindi,
        quantity: qty,
        unit: unitEn,
        unit_hi: unitHi,
        previous_quantity: cur,
        new_quantity: nextQty
      },
      action_payload: {
        item_id: invItem.id,
        quantity: qty,
        previous_quantity: cur
      },
      sumHi: `बिक्री दर्ज: ${qty} ${unitHi} ${invItem.name_hindi}`,
      sumEn: `Record Sale: ${qty} ${unitEn} of ${invItem.name_hinglish}`,
      hi: `${invItem.name_hindi} के ${qty} ${unitHi} बिक्री में घटाएं? (बचेगा: ${nextQty} ${unitHi})`,
      en: `Confirm deducting ${qty} ${unitEn} sold for ${invItem.name_hinglish}? (${nextQty} left)`
    });
  }

  function buildCatalogDraftOrder(raw, catItem, qty, matchedW, products, wholesalers) {
    // Find all offerings of this catalog SKU across wholesalers (sorted cheapest first)
    const offers = (products || [])
      .filter(p => p.productId === catItem.id || p.id === catItem.id)
      .sort((a, b) => Number(a.price_per_unit || 0) - Number(b.price_per_unit || 0));

    let chosenOffer = matchedW ? offers.find(o => o.wholesaler_id === matchedW.id) : offers[0];
    let targetW = matchedW || (chosenOffer ? wholesalers.find(w => w.id === chosenOffer.wholesaler_id) : null);

    // Fallback to dynamic index helper if products array didn't include this catalog item
    if (!chosenOffer && typeof global !== 'undefined' && global.DUKAAN_SEED?.getWholesalerIdsForProduct) {
      const wIds = global.DUKAAN_SEED.getWholesalerIdsForProduct(catItem, 0);
      const dynOffers = wIds.map(wId => {
        const w = wholesalers.find(x => x.id === wId);
        if (!w) return null;
        return {
          id: `wp_${wId}_${catItem.id}`,
          productId: catItem.id,
          wholesaler_id: wId,
          wholesaler_name: w.name,
          wholesaler_name_hindi: w.name_hindi,
          name_hinglish: catItem.name,
          name_hindi: catItem.name_hi,
          unit_hinglish: catItem.unit,
          unit_hindi: global.DUKAAN_SEED.unitToHindiLabel(catItem.unit),
          price_per_unit: global.DUKAAN_SEED.computeWholesalePrice(catItem.mrp, wId, catItem.id)
        };
      }).filter(Boolean).sort((a, b) => a.price_per_unit - b.price_per_unit);

      chosenOffer = matchedW ? (dynOffers.find(o => o.wholesaler_id === matchedW.id) || dynOffers[0]) : dynOffers[0];
      targetW = matchedW || (chosenOffer ? wholesalers.find(w => w.id === chosenOffer.wholesaler_id) : null);
      if (chosenOffer && !offers.length) offers.push(...dynOffers);
    }

    if (!chosenOffer || !targetW) return null;
    const unitPrice = Number(chosenOffer.price_per_unit || 0);
    const totalAmount = unitPrice * qty;
    const topAlts = offers.slice(0, 3).map(o => ({
      wholesaler_id: o.wholesaler_id,
      wholesaler_name: o.wholesaler_name,
      wholesaler_name_hindi: o.wholesaler_name_hindi,
      price_per_unit: o.price_per_unit
    }));

    return makeReply('draft_order', {
      raw,
      action: 'confirm_order',
      target_tab: 'orders',
      requires_confirmation: true,
      parameters: {
        wholesaler_id: targetW.id,
        wholesaler_name: targetW.name,
        wholesaler_name_hindi: targetW.name_hindi,
        product_id: chosenOffer.id,
        catalog_id: catItem.id,
        product_name: catItem.name,
        product_name_hindi: catItem.name_hi,
        quantity: qty,
        unit: chosenOffer.unit_hinglish || catItem.unit,
        unit_hindi: chosenOffer.unit_hindi || catItem.unit,
        unit_price: unitPrice,
        total_amount: totalAmount,
        cheapest_picked: !matchedW,
        alternatives: topAlts
      },
      action_payload: {
        wholesaler_id: targetW.id,
        items: [{ product_id: chosenOffer.id, quantity: qty }]
      },
      sumHi: `${targetW.name_hindi} से ${qty} ${chosenOffer.unit_hindi} ${catItem.name_hi}`,
      sumEn: `Order ${qty} ${chosenOffer.unit_hinglish} of ${catItem.name} from ${targetW.name}`,
      hi: `${!matchedW ? 'सबसे सस्ते थोक विक्रेता ' : ''}${targetW.name_hindi} से ${qty} ${chosenOffer.unit_hindi} ${catItem.name_hi} (₹${totalAmount}) का ऑर्डर पक्का करें?`,
      en: `Confirm order for ${qty} ${chosenOffer.unit_hinglish} of ${catItem.name} from ${!matchedW ? 'cheapest supplier ' : ''}${targetW.name} (₹${totalAmount})?`
    });
  }

  function makeReply(intent, extra = {}) {
    return {
      raw_transcript: extra.raw || '',
      intent,
      action: extra.action || null,
      target_tab: extra.target_tab || null,
      filter: extra.filter || null,
      auto_execute: !!extra.auto_execute,
      requires_confirmation: !!extra.requires_confirmation,
      parameters: extra.parameters || {},
      action_payload: extra.action_payload || {},
      follow_up_context: extra.follow_up_context || null,
      interpreted_summary_hindi: extra.sumHi || '',
      interpreted_summary_hinglish: extra.sumEn || '',
      interpreted_summary_english: extra.sumEn || '',
      reply_hindi: extra.hi || '',
      reply_hinglish: extra.en || '',
      reply_english: extra.en || '',
      suggestions: extra.suggestions || []
    };
  }

  function parse(rawTranscript, userData, language = 'auto', followUpContext = null) {
    const raw = String(rawTranscript || '').trim();
    const norm = normalizeText(raw);
    const wholesalers = userData?.wholesalers || [];
    const products = userData?.products || [];
    const inventory = userData?.inventory || [];
    const passbook = userData?.passbook || [];
    const orders = userData?.orders || [];

    if (!norm) {
      return makeReply('not_understood', {
        raw,
        hi: 'फिर से बोलिए।',
        en: 'Please say that again.'
      });
    }

    // Multi-turn follow-up for pack-size disambiguation (e.g. Parle-G 50g vs 100g vs 250g)
    if (followUpContext && followUpContext.type === 'draft_order_pack') {
      const catHits = matchMasterCatalog(raw, { sizeHint: extractPackSizeHint(norm), priceHint: extractPriceHint(norm) });
      const chosenCat = catHits[0] || null;
      if (chosenCat) {
        return buildCatalogDraftOrder(raw, chosenCat, followUpContext.quantity || 1, followUpContext.wholesaler || null, products, wholesalers);
      }
    }

    // Multi-turn follow-up for sale pack selection
    if (followUpContext && followUpContext.type === 'sale_pack_pick') {
      const invHits = findMatchingInventory(raw, inventory, { sizeHint: extractPackSizeHint(norm), priceHint: extractPriceHint(norm) });
      const chosenInv = invHits[0] || null;
      if (chosenInv) {
        return buildSaleConfirmation(raw, chosenInv, followUpContext.quantity || 1);
      }
    }

    // Handle multi-turn follow-up contexts (draft_order, add_udhaar_amount, add_udhaar_customer)
    if (followUpContext && followUpContext.type === 'draft_order') {
      const w = followUpContext.wholesaler || matchWholesaler(norm, wholesalers);
      const pTerm = followUpContext.productTerm || detectProductQuery(norm, inventory);
      const nums = extractNumbers(norm);
      const qty = followUpContext.quantity || (nums.length ? nums[0] : null);

      if (w && pTerm && qty) {
        return buildOrderDraft(raw, w, pTerm, qty, products, wholesalers);
      }
      if (w && pTerm && !qty) {
        const matchedInW = findMatchingProducts(pTerm, products.filter(p => p.wholesaler_id === w.id));
        if (!matchedInW.length) {
          const otherMatches = findMatchingProducts(pTerm, products);
          const cIds = [...new Set(otherMatches.map(p => p.wholesaler_id))].slice(0, 3);
          const carriers = cIds.map(id => wholesalers.find(x => x.id === id)).filter(Boolean);
          return makeReply('missing_info', {
            raw,
            follow_up_context: { type: 'draft_order', wholesaler: null, productTerm: pTerm, quantity: null },
            hi: carriers.length
              ? `${w.name_hindi} के पास ${pTerm} नहीं है। ${carriers.map(c => c.name_hindi).join(', ')} में से चुनें।`
              : `${w.name_hindi} के कैटलॉग में ${pTerm} नहीं मिला।`,
            en: carriers.length
              ? `${w.name} does not carry ${pTerm}. Choose from: ${carriers.map(c => c.name).join(', ')}.`
              : `${pTerm} was not found in ${w.name}'s catalog.`,
            suggestions: carriers.map(c => ({ text: c.name_hindi || c.name, cmd: `${c.name} se ${pTerm} book karo` }))
          });
        }
        return makeReply('missing_info', {
          raw,
          follow_up_context: { type: 'draft_order', wholesaler: w, productTerm: pTerm, quantity: null },
          hi: `${w.name_hindi} से ${pTerm} की कितनी मात्रा मंगाई जाए?`,
          en: `How much quantity of ${pTerm} from ${w.name}?`,
          suggestions: [1, 2, 5].map(q => ({
            text: `${q}`,
            cmd: `${w.name} se ${q} ${pTerm} book karo`
          }))
        });
      }
    }

    if (followUpContext && followUpContext.type === 'add_udhaar_amount') {
      const nums = extractNumbers(norm);
      const amt = nums.length ? nums[0] : null;
      if (amt && amt > MAX_AMOUNT_LIMIT) {
        return makeReply('missing_info', {
          raw,
          follow_up_context: followUpContext,
          hi: `अधिकतम सीमा ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} है। कृपया ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} तक की राशि बोलें।`,
          en: `Maximum limit is ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}. Please say an amount up to ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}.`
        });
      }
      if (amt && amt > 0) {
        const latestCust = passbook.find(c => c.id === followUpContext.customer_id) ||
          passbook.find(c => c.customer_name.toLowerCase() === String(followUpContext.customer_name || '').toLowerCase());
        const existingBal = latestCust ? Number(latestCust.udhaar_balance || 0) : 0;
        const cName = latestCust ? latestCust.customer_name : followUpContext.customer_name;
        return makeReply('add_udhaar', {
          raw,
          action: 'execute_add_udhaar',
          target_tab: 'passbook',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            customer_id: latestCust ? latestCust.id : null,
            customer_name: cName,
            is_new_customer: !latestCust,
            amount: amt,
            items: '',
            new_balance: existingBal + amt
          },
          action_payload: {
            customer_id: latestCust ? latestCust.id : null,
            customer_name: cName,
            amount: amt,
            items: ''
          },
          sumHi: `${cName}: +₹${amt} उधार जोड़ा गया`,
          sumEn: `Added ₹${amt} udhaar for ${cName}`,
          hi: `${cName} के खाते में ₹${amt} उधार जुड़ गया। नया कुल उधार ₹${existingBal + amt}।`,
          en: `Added ₹${amt} udhaar for ${cName}. New balance ₹${existingBal + amt}.`
        });
      }
    }

    if (followUpContext && followUpContext.type === 'add_udhaar_customer') {
      const matched = matchCustomer(norm, passbook);
      const tokens = raw.replace(/[,.;:!?]+/g, ' ').trim().split(/\s+/).filter(Boolean);
      const singleName = tokens.length <= 2 ? tokens[0] : extractNewCustomerName(raw);
      const cName = matched ? matched.customer_name : (extractNewCustomerName(raw) || singleName);
      if (cName) {
        const amt = Number(followUpContext.amount || 0);
        const existingBal = matched ? Number(matched.udhaar_balance || 0) : 0;
        return makeReply('add_udhaar', {
          raw,
          action: 'execute_add_udhaar',
          target_tab: 'passbook',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            customer_id: matched ? matched.id : null,
            customer_name: cName,
            is_new_customer: !matched,
            amount: amt,
            items: followUpContext.items || '',
            new_balance: existingBal + amt
          },
          action_payload: {
            customer_id: matched ? matched.id : null,
            customer_name: cName,
            amount: amt,
            items: followUpContext.items || ''
          },
          sumHi: `${cName}: ${followUpContext.items || 'उधार'} दर्ज हुआ`,
          sumEn: `Recorded ${followUpContext.items || 'udhaar'} for ${cName}`,
          hi: `${cName} के खाते में ${amt ? '₹' + amt + ' ' : ''}${followUpContext.items || 'उधार'} जुड़ गया।`,
          en: `Recorded ${amt ? '₹' + amt + ' ' : ''}${followUpContext.items || 'udhaar'} for ${cName}.`
        });
      }
    }

    if (followUpContext && followUpContext.type === 'amount_intent') {
      const matched = matchCustomer(norm, passbook);
      const tokens = raw.replace(/[,.;:!?]+/g, ' ').trim().split(/\s+/).filter(Boolean);
      const cleanNameTokens = tokens.filter(t => !['udhaar', 'udhar', 'jama', 'paid', 'pay', 'ko', 'ne', 'ka', 'उधार', 'जमा'].includes(t.toLowerCase()));
      const cName = matched ? matched.customer_name : (extractNewCustomerName(raw) || (cleanNameTokens.length <= 2 ? cleanNameTokens[0] : null));
      const amt = Number(followUpContext.amount || 0);
      const isPay = hasAnyKeyword(norm, ['jama', 'lauta', 'paid', 'payment', 'जमा', 'लौटा', 'भुगतान']);
      if (cName && amt > 0) {
        if (isPay && matched) {
          const prevBal = Number(matched.udhaar_balance || 0);
          const remBal = Math.max(0, prevBal - amt);
          return makeReply('record_payment', {
            raw,
            action: 'execute_payment',
            target_tab: 'passbook',
            auto_execute: true,
            requires_confirmation: false,
            parameters: { customer_id: matched.id, customer_name: cName, customer_name_hindi: matched.customer_name_hindi || cName, amount_paid: amt, previous_balance: prevBal, remaining_balance: remBal },
            action_payload: { customer_id: matched.id, amount: amt, note: `Voice payment ₹${amt}` },
            sumHi: `${cName} से ₹${amt} जमा`,
            sumEn: `Recorded ₹${amt} payment from ${cName}`,
            hi: `${cName} के ₹${amt} जमा हो गए। शेष ₹${remBal}।`,
            en: `Recorded ₹${amt} payment from ${cName}. Remaining ₹${remBal}.`
          });
        }
        const existingBal = matched ? Number(matched.udhaar_balance || 0) : 0;
        return makeReply('add_udhaar', {
          raw,
          action: 'execute_add_udhaar',
          target_tab: 'passbook',
          auto_execute: true,
          requires_confirmation: false,
          parameters: { customer_id: matched ? matched.id : null, customer_name: cName, is_new_customer: !matched, amount: amt, items: '', new_balance: existingBal + amt },
          action_payload: { customer_id: matched ? matched.id : null, customer_name: cName, amount: amt, items: '' },
          sumHi: `${cName}: +₹${amt} उधार जोड़ा गया`,
          sumEn: `Added ₹${amt} udhaar for ${cName}`,
          hi: `${cName} के खाते में ₹${amt} उधार जुड़ गया। नया कुल उधार ₹${existingBal + amt}।`,
          en: `Added ₹${amt} udhaar for ${cName}. New balance ₹${existingBal + amt}.`
        });
      }
    }

    if (followUpContext && followUpContext.type === 'cancel_khata_customer') {
      const matched = matchCustomer(norm, passbook);
      if (matched) {
        const amt = Number(followUpContext.amount || 0);
        const prevBal = Number(matched.udhaar_balance || 0);
        if (amt > 0 && prevBal > 0 && amt < prevBal) {
          const remBal = prevBal - amt;
          return makeReply('record_payment', {
            raw,
            action: 'execute_payment',
            target_tab: 'passbook',
            auto_execute: true,
            requires_confirmation: false,
            parameters: { customer_id: matched.id, customer_name: matched.customer_name, customer_name_hindi: matched.customer_name_hindi || matched.customer_name, amount_paid: amt, previous_balance: prevBal, remaining_balance: remBal },
            action_payload: { customer_id: matched.id, amount: amt, note: `Voice return ₹${amt}` },
            sumHi: `${matched.customer_name_hindi || matched.customer_name} से ₹${amt} वापस जमा`,
            sumEn: `Recorded ₹${amt} return from ${matched.customer_name}`,
            hi: `${matched.customer_name_hindi || matched.customer_name} के ₹${amt} वापस जमा हो गए। शेष ₹${remBal}।`,
            en: `Recorded ₹${amt} return from ${matched.customer_name}. Remaining ₹${remBal}.`
          });
        }
        return makeReply('remove_customer', {
          raw,
          action: 'execute_remove_customer',
          target_tab: 'passbook',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            customer_id: matched.id,
            customer_name: matched.customer_name,
            customer_name_hindi: matched.customer_name_hindi || matched.customer_name
          },
          action_payload: {
            customer_id: matched.id,
            customer_name: matched.customer_name
          },
          sumHi: `${matched.customer_name_hindi || matched.customer_name} का रिकॉर्ड कैंसल हुआ`,
          sumEn: `Cancelled Khata record for ${matched.customer_name}`,
          hi: `${matched.customer_name_hindi || matched.customer_name} का उधार रिकॉर्ड कैंसल/हटा दिया गया।`,
          en: `Cancelled and removed ${matched.customer_name}'s Khata record.`
        });
      }
    }

    if (followUpContext && followUpContext.type === 'mark_expiring_confirm') {
      const isYes = hasAnyKeyword(norm, ['haan', 'han', 'yes', 'ok', 'okay', 'theek', 'thik', 'karo', 'haa', 'हाँ', 'हां', 'जी', 'ठीक']);
      const matchedTerm = detectProductQuery(norm, inventory);
      const chosen = matchedTerm
        ? { key: matchedTerm, label: matchedTerm.charAt(0).toUpperCase() + matchedTerm.slice(1), labelHi: matchedTerm }
        : (isYes && followUpContext.candidates?.length ? followUpContext.candidates[0] : null);
      if (chosen) {
        const existingInv = findMatchingInventory(chosen.key, inventory)[0] || null;
        const niceEn = existingInv ? existingInv.name_hinglish : chosen.label;
        const niceHi = existingInv ? existingInv.name_hindi : chosen.labelHi;
        const expDate = followUpContext.expiry_date || extractExpiryDate(norm);
        if (!expDate) {
          return makeReply('missing_info', {
            raw,
            follow_up_context: {
              type: 'expiry_date_prompt',
              existing_item_id: existingInv ? existingInv.id : null,
              name: niceEn,
              name_hi: niceHi,
              quantity: existingInv?.current_stock || 1,
              unit: existingInv?.unit_hinglish || 'packets',
              unit_hi: existingInv?.unit_hindi || 'पैकेट'
            },
            hi: `${niceHi} की एक्सपायरी तारीख क्या है? कृपया तारीख बोलें (जैसे 15 मार्च)।`,
            en: `What is the expiry date for ${niceEn}? Please say a date (e.g., 15 March).`,
            suggestions: [
              { text: '15 March', cmd: '15 March' },
              { text: '30 December', cmd: '30 December' }
            ]
          });
        }
        return makeReply('mark_expiring', {
          raw,
          action: 'execute_mark_expiring',
          target_tab: 'inventory',
          filter: 'expiring',
          auto_execute: true,
          requires_confirmation: false,
          parameters: { existing_item_id: existingInv ? existingInv.id : null, name: niceEn, name_hi: niceHi, quantity: existingInv?.current_stock || 1, unit: existingInv?.unit_hinglish || 'packets', unit_hi: existingInv?.unit_hindi || 'पैकेट', expiry_date: expDate },
          action_payload: { existing_item_id: existingInv ? existingInv.id : null, name: niceEn, name_hi: niceHi, quantity: existingInv?.current_stock || 1, quantity_specified: false, unit: existingInv?.unit_hinglish || 'packets', unit_hi: existingInv?.unit_hindi || 'पैकेट', expiry_date: expDate },
          sumHi: `एक्सपायर अलर्ट जोड़ा: ${niceHi} (${expDate})`,
          sumEn: `Marked Expiring Soon: ${niceEn} (${expDate})`,
          hi: `${niceHi} को 'जल्द एक्सपायर होने वाले सामान' (${expDate}) में जोड़ दिया गया है।`,
          en: `Added ${niceEn} to Expiring Soon inventory (${expDate}).`
        });
      }
    }

    if (followUpContext && followUpContext.type === 'expiry_date_prompt') {
      const expDate = extractExpiryDate(norm);
      if (expDate) {
        const niceEn = followUpContext.name;
        const niceHi = followUpContext.name_hi || followUpContext.name;
        if (followUpContext.existing_item_id) {
          return makeReply('update_expiry', {
            raw,
            action: 'execute_update_expiry',
            target_tab: 'inventory',
            filter: 'expiring',
            auto_execute: true,
            requires_confirmation: false,
            parameters: { item_id: followUpContext.existing_item_id, name: niceEn, name_hi: niceHi, expiry_date: expDate },
            action_payload: { item_id: followUpContext.existing_item_id, expiry_date: expDate },
            sumHi: `${niceHi} की एक्सपायरी: ${expDate}`,
            sumEn: `Updated ${niceEn} expiry: ${expDate}`,
            hi: `${niceHi} की एक्सपायरी तारीख ${expDate} सेट कर दी गई।`,
            en: `Updated expiry date for ${niceEn} to ${expDate}.`
          });
        }
        return makeReply('mark_expiring', {
          raw,
          action: 'execute_mark_expiring',
          target_tab: 'inventory',
          filter: 'expiring',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            existing_item_id: null,
            name: niceEn,
            name_hi: niceHi,
            quantity: followUpContext.quantity || 1,
            unit: followUpContext.unit || 'packets',
            unit_hi: followUpContext.unit_hi || 'पैकेट',
            expiry_date: expDate
          },
          action_payload: {
            existing_item_id: null,
            name: niceEn,
            name_hi: niceHi,
            quantity: followUpContext.quantity || 1,
            quantity_specified: false,
            unit: followUpContext.unit || 'packets',
            unit_hi: followUpContext.unit_hi || 'पैकेट',
            expiry_date: expDate
          },
          sumHi: `एक्सपायर अलर्ट जोड़ा: ${niceHi} (${expDate})`,
          sumEn: `Marked Expiring Soon: ${niceEn} (${expDate})`,
          hi: `${niceHi} को 'एक्सपायरी' (${expDate}) में जोड़ दिया गया है।`,
          en: `Added ${niceEn} with expiry date ${expDate}.`
        });
      }
    }

    // Match Customer FIRST so customer surnames ("Pooja Sharma", "Rajesh Gupta", "Bharat", "Laxmi")
    // are NOT misread as wholesalers or catalog categories ("Pooja Items") in Khata commands!
    const explicitSupplierCue = (
      hasAnyKeyword(norm, ['traders', 'wholesale', 'mandi', 'hub', 'agency', 'distributors', 'provisions', 'express', 'depot', 'supplier', 'wholesaler', 'ट्रेडर्स', 'मंडी', 'थोक', 'सप्लायर']) ||
      (hasAnyKeyword(norm, ['book', 'mangao', 'mangwa', 'mangva', 'order', 'call', 'मंगाओ', 'मंगवा', 'ऑर्डर', 'बुक', 'कॉल']) &&
        !hasAnyKeyword(norm, ['khata', 'khatabook', 'passbook', 'udhaar', 'udhar', 'hisab', 'jama', 'wapas', 'wapis', 'lauta', 'dediye', 'de diye', 'उधार', 'खाता', 'हिसाब', 'जमा', 'वापिस']))
    );

    const explicitProductContext = hasAnyKeyword(norm, ['pooja items', 'pooja samagri', 'agarbatti', 'dhoop', 'kapoor', 'अगरबत्ती', 'धूप', 'कपूर']);
    const custMatches = (explicitSupplierCue || explicitProductContext) ? [] : matchCustomersAll(norm, passbook);
    const matchedCust = custMatches.length === 1 ? custMatches[0] : null;
    const nums = extractNumbers(norm);
    const firstNum = nums.length ? nums[0] : null;

    // Detect if this is clearly a person-based Khata sentence (even for a customer not yet in passbook)
    const hasKhataActionCue = hasAnyKeyword(norm, [
      'udhaar', 'udhar', 'udhaari', 'khata', 'khatabook', 'passbook', 'hisab', 'hisaab', 'jama',
      'wapas', 'waapas', 'wapis', 'vapis', 'vaapas', 'wapisi', 'lauta', 'lautaya', 'lautaye', 'lautadiye', 'laut',
      'dediye', 'dediya', 'de diye', 'de diya', 'diye', 'diya', 'utha', 'uthaye', 'liya', 'liye', 'likho', 'chukta', 'chuka', 'chukaya',
      'उधार', 'खाता', 'हिसाब', 'जमा', 'वापस', 'वापिस', 'वापसी', 'लौटा', 'लौट', 'दे दिए', 'दे दिया', 'दिए', 'दिया', 'उठा', 'उठाए', 'लिया', 'लिए', 'लिखो', 'चुकता', 'चुका'
    ]);
    const extractedPersonName = (!explicitSupplierCue && !explicitProductContext && hasKhataActionCue) ? extractNewCustomerName(raw) : null;

    // Build entity-stripped normalized string so customer names never leak into Wholesaler or Product matching
    let normForEntity = norm;
    if (!explicitSupplierCue && !explicitProductContext) {
      const stripWords = new Set();
      if (matchedCust) {
        normalizeText(`${matchedCust.customer_name} ${matchedCust.customer_name_hindi || ''}`)
          .split(' ').filter(Boolean).forEach(w => stripWords.add(w));
      }
      if (extractedPersonName) {
        normalizeText(extractedPersonName).split(' ').filter(Boolean).forEach(w => stripWords.add(w));
      }
      if (stripWords.size) {
        normForEntity = norm.split(' ').filter(w => !stripWords.has(w)).join(' ').trim();
      }
    }

    const prodTerm = normForEntity ? detectProductQuery(normForEntity, inventory) : null;
    const matchedW = (!normForEntity || (!explicitSupplierCue && hasKhataActionCue && (matchedCust || extractedPersonName)))
      ? null
      : matchWholesaler(normForEntity, wholesalers);

    if (custMatches.length > 1 && !matchedW && !prodTerm) {
      return makeReply('missing_info', {
        raw,
        hi: `एक से अधिक ग्राहक मिले। किस ग्राहक के लिए? (${custMatches.slice(0, 3).map(c => c.customer_name_hindi || c.customer_name).join(', ')})`,
        en: `Multiple customers matched. Which customer? (${custMatches.slice(0, 3).map(c => c.customer_name).join(', ')})`,
        suggestions: custMatches.slice(0, 3).map(c => ({
          text: c.customer_name_hindi || c.customer_name,
          cmd: raw.replace(/\b[A-Za-z\u0900-\u097F]+\b/, c.customer_name)
        }))
      });
    }
    const unit = extractUnit(norm);
    const expiryDate = extractExpiryDate(norm);

    // 1. CALL WHOLESALER (Demo Call Modal)
    if (hasAnyKeyword(norm, ['call', 'phone', 'ring', 'कॉल', 'फोन']) && (matchedW || hasAnyKeyword(norm, ['wholesaler', 'supplier', 'व्यापारी', 'सप्लायर']))) {
      const targetW = matchedW;
      if (!targetW) {
        return makeReply('missing_info', {
          raw,
          hi: 'किस थोक विक्रेता को कॉल करना है?',
          en: 'Which wholesaler do you want to call?',
          follow_up_context: { type: 'call' },
          suggestions: wholesalers.slice(0, 3).map(w => ({ text: w.name_hindi || w.name, cmd: `${w.name} ko call karo` }))
        });
      }
      return makeReply('call_wholesaler', {
        raw,
        action: 'demo_call',
        target_tab: 'wholesalers',
        parameters: {
          wholesaler_id: targetW.id,
          wholesaler_name: targetW.name,
          wholesaler_name_hindi: targetW.name_hindi,
          phone: targetW.phone
        },
        sumHi: `${targetW.name_hindi} को डेमो कॉल`,
        sumEn: `Demo call to ${targetW.name}`,
        hi: `${targetW.name_hindi} को डेमो कॉल शुरू हो रही है।`,
        en: `Starting demo call to ${targetW.name}.`
      });
    }

    // 2. TRACK ORDERS ("mera order kahan hai", "where is my order")
    const isOrderTrack = hasAnyKeyword(norm, ['kahan', 'where', 'track', 'tracking', 'status', 'कहाँ', 'कहां', 'ट्रैक', 'स्थिति']) &&
      hasAnyKeyword(norm, ['order', 'orders', 'delivery', 'ऑर्डर', 'डिलीवरी']);
    if (isOrderTrack) {
      const latest = orders[0];
      if (latest) {
        const stMapHi = { placed: 'ऑर्डर दर्ज है', packed: 'पैक हो गया है', out_for_delivery: 'रास्ते में है', delivered: 'डिलीवर हो चुका है' };
        const stMapEn = { placed: 'Placed', packed: 'Packed', out_for_delivery: 'Out for delivery', delivered: 'Delivered' };
        return makeReply('track_orders', {
          raw,
          action: 'navigate_tab',
          target_tab: 'orders',
          sumHi: 'ऑर्डर ट्रैकिंग खोलना',
          sumEn: 'Tracking Orders',
          hi: `आपका ताज़ा ऑर्डर ${latest.wholesaler_name_hindi || latest.wholesaler_name} से ${stMapHi[latest.status] || latest.status}।`,
          en: `Your latest order from ${latest.wholesaler_name} is ${stMapEn[latest.status] || latest.status}.`
        });
      }
      return makeReply('navigate_orders', {
        raw,
        action: 'navigate_tab',
        target_tab: 'orders',
        sumHi: 'ऑर्डर पेज खोलना',
        sumEn: 'Opening My Orders',
        hi: 'आपके ऑर्डर की सूची खोल दी गई है।',
        en: 'Opened your orders list.'
      });
    }

    // 3. WHATSAPP REMINDER ("Ramesh ko reminder bhejo")
    if (hasAnyKeyword(norm, ['reminder', 'remind', 'takada', 'takaza', 'whatsapp', 'रिमाइंडर', 'तकादा', 'तकाजा', 'व्हाट्सएप'])) {
      if (!matchedCust) {
        const pendingCusts = passbook.filter(c => Number(c.udhaar_balance || 0) > 0);
        if (!pendingCusts.length) {
          return makeReply('check_total_udhaar', {
            raw,
            action: 'navigate_tab',
            target_tab: 'passbook',
            parameters: { total_udhaar: 0 },
            sumHi: 'सभी खाते चुकता (₹0)',
            sumEn: 'All accounts cleared (₹0)',
            hi: 'सभी ग्राहकों का हिसाब ₹0 (चुकता) है — किसी को रिमाइंडर भेजने की ज़रूरत नहीं है।',
            en: 'All customer balances are ₹0 (cleared) — no reminder needed.'
          });
        }
        return makeReply('missing_info', {
          raw,
          hi: 'किस ग्राहक को रिमाइंडर भेजना है?',
          en: 'Which customer should receive the reminder?',
          suggestions: pendingCusts.slice(0, 3).map(c => ({ text: c.customer_name_hindi || c.customer_name, cmd: `${c.customer_name} ko reminder bhejo` }))
        });
      }
      const remBal = Number(matchedCust.udhaar_balance || 0);
      if (remBal <= 0) {
        return makeReply('check_udhaar', {
          raw,
          action: 'navigate_tab',
          target_tab: 'passbook',
          parameters: {
            customer_id: matchedCust.id,
            customer_name: matchedCust.customer_name,
            udhaar_balance: 0
          },
          sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name}: ₹0 चुकता`,
          sumEn: `${matchedCust.customer_name}: ₹0 cleared`,
          hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का हिसाब चुकता (₹0) है — व्हाट्सएप तकादा भेजने की ज़रूरत नहीं है।`,
          en: `${matchedCust.customer_name} has ₹0 balance (already cleared) — no payment reminder needed.`
        });
      }
      return makeReply('show_reminder', {
        raw,
        action: 'preview_whatsapp_reminder',
        target_tab: 'passbook',
        parameters: {
          customer_id: matchedCust.id,
          customer_name: matchedCust.customer_name,
          udhaar_balance: matchedCust.udhaar_balance,
          due_date: matchedCust.due_date || ''
        },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} को व्हाट्सएप रिमाइंडर`,
        sumEn: `WhatsApp reminder for ${matchedCust.customer_name}`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} के लिए व्हाट्सएप रिमाइंडर तैयार है।`,
        en: `WhatsApp reminder preview opened for ${matchedCust.customer_name}.`
      });
    }

    // 4. KHATA MUTATIONS (Auto-execute directly by voice: Udhaar add, Payment/Return, Mark Paid, Cancel/Remove Record)
    const isKhataContext = hasAnyKeyword(norm, ['khata', 'khatabook', 'passbook', 'udhar', 'udhaar', 'hisab', 'hisaab', 'ledger', 'record', 'रिकॉर्ड', 'खाता', 'पासबुक', 'उधार', 'हिसाब']);
    const isRemoveVerb = hasAnyKeyword(norm, ['remove', 'delete', 'hatao', 'hata', 'nikalo', 'cancel', 'radd', 'मिठाओ', 'हटाओ', 'हटा', 'निकालो', 'डिलीट', 'कैंसल', 'रद्द']);
    const isClearPaidVerb = hasAnyKeyword(norm, ['clear', 'chukta', 'chuka', 'zero', 'नील', 'चुकता', 'साफ']) && !firstNum;
    const hasReturnCue = hasAnyKeyword(norm, [
      'wapas', 'waapas', 'wapis', 'vapis', 'vaapas', 'wapisi',
      'lauta', 'lautaya', 'lautaye', 'lautadiye', 'laut', 'lauta diye', 'laut diye',
      'jama', 'paid', 'payment', 'received', 'chukaya', 'chuka',
      'वापस', 'वापिस', 'वापसी', 'लौटा', 'लौटाया', 'लौटाए', 'लौट', 'जमा', 'भुगतान', 'पेमेंट', 'चुका', 'चुकाया'
    ]);
    const isUdhaarLiye = !hasReturnCue && !isRemoveVerb && hasAnyKeyword(norm, ['udhaar', 'udhar', 'udhaari', 'उधार']) && hasAnyKeyword(norm, ['liye', 'liya', 'लिए', 'लिया']);
    const isUthaVerb = hasAnyKeyword(norm, ['utha', 'uthaye', 'uthaya', 'leke', 'le gaya', 'le gayi', 'le gaye', 'उठा', 'उठाए', 'उठाया', 'लेकर', 'ले गया', 'ले गई']);
    const isGivePaymentWord = hasAnyKeyword(norm, ['dediye', 'dediya', 'de diye', 'de diya', 'bhar diye', 'दे दिए', 'दे दिया']);
    const isPaymentVerb = !isUdhaarLiye && (hasReturnCue || isGivePaymentWord || (!isUthaVerb && hasAnyKeyword(norm, ['diye', 'diya', 'दिए', 'दिया'])));
    const isQueryVerb = hasAnyKeyword(norm, ['kitna', 'kitni', 'baki', 'baaki', 'owe', 'check', 'dikhao', 'batao', 'कितना', 'कितनी', 'बाकी', 'दिखाओ', 'बताओ']);
    const hasUdhaarWord = hasAnyKeyword(norm, ['udhaar', 'udhar', 'udhaari', 'credit', 'उधार', 'उधारी']);

    // 4A. Cancel / Remove customer record from Khata ("Ramesh ko khata se hatao", "X ne Y udhaar liya tha wo lauta diya cancel kar de")
    const isPartialReturnWithCancel = !!(matchedCust && hasReturnCue && firstNum && Number(matchedCust.udhaar_balance || 0) > firstNum);
    if (isRemoveVerb && !isPartialReturnWithCancel && (matchedCust || (isKhataContext && !prodTerm)) && !hasAnyKeyword(norm, ['stock', 'expire', 'expiry', 'expiring', 'स्टॉक', 'एक्सपायर', 'एक्सपायरी'])) {
      if (!matchedCust) {
        const pendingCusts = passbook.filter(c => Number(c.udhaar_balance || 0) > 0);
        const suggPool = pendingCusts.length ? pendingCusts : passbook;
        return makeReply('missing_info', {
          raw,
          follow_up_context: { type: 'cancel_khata_customer', amount: firstNum || 0 },
          hi: 'किस ग्राहक का उधार रिकॉर्ड कैंसल/हटाना है? नाम बोलें।',
          en: 'Which customer\'s udhaar record should be cancelled? Say the name.',
          suggestions: suggPool.slice(0, 3).map(c => ({ text: c.customer_name_hindi || c.customer_name, cmd: `${c.customer_name} ko khata se hatao` }))
        });
      }
      return makeReply('remove_customer', {
        raw,
        action: 'execute_remove_customer',
        target_tab: 'passbook',
        auto_execute: true,
        requires_confirmation: false,
        parameters: {
          customer_id: matchedCust.id,
          customer_name: matchedCust.customer_name,
          customer_name_hindi: matchedCust.customer_name_hindi || matchedCust.customer_name
        },
        action_payload: {
          customer_id: matchedCust.id,
          customer_name: matchedCust.customer_name
        },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का रिकॉर्ड कैंसल हुआ`,
        sumEn: `Cancelled Khata record for ${matchedCust.customer_name}`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का उधार रिकॉर्ड कैंसल कर दिया गया।`,
        en: `Cancelled and removed ${matchedCust.customer_name}'s record from Khata Book.`
      });
    }

    // 4B. Mark customer completely paid ("Ramesh ka hisab clear karo", "Ramesh chukta")
    if (matchedCust && isClearPaidVerb && (isKhataContext || hasAnyKeyword(norm, ['account', 'balance', 'paid', 'उधार', 'हिसाब', 'खाता']))) {
      return makeReply('mark_paid', {
        raw,
        action: 'execute_mark_paid',
        target_tab: 'passbook',
        auto_execute: true,
        requires_confirmation: false,
        parameters: {
          customer_id: matchedCust.id,
          customer_name: matchedCust.customer_name,
          customer_name_hindi: matchedCust.customer_name_hindi || matchedCust.customer_name
        },
        action_payload: {
          customer_id: matchedCust.id
        },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का हिसाब चुकता`,
        sumEn: `Mark ${matchedCust.customer_name} paid`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का खाता चुकता कर दिया गया।`,
        en: `Marked ${matchedCust.customer_name}'s balance as ₹0.`
      });
    }

    // 4C. Record Payment ("Ramesh ne 200 jama kiye", "Pooja Sharma ne 450 dediye wapis")
    if (isPaymentVerb && (matchedCust || firstNum)) {
      if (!matchedCust) {
        const namedCust = extractedPersonName || extractNewCustomerName(raw);
        if (namedCust && firstNum) {
          return makeReply('missing_info', {
            raw,
            hi: `"${namedCust}" अभी खाता बुक में नहीं हैं। क्या ₹${firstNum} पुराने ग्राहक में जमा करने हैं, या नीचे से ग्राहक चुनें?`,
            en: `"${namedCust}" is not in Khata Book yet. Choose the customer for ₹${firstNum} payment:`,
            suggestions: passbook.slice(0, 3).map(c => ({
              text: c.customer_name_hindi || c.customer_name,
              cmd: `${c.customer_name} ne ${firstNum} jama kiye`
            }))
          });
        }
        return makeReply('missing_info', {
          raw,
          hi: 'किस ग्राहक ने पैसे जमा किए?',
          en: 'Which customer made the payment?',
          suggestions: passbook.slice(0, 3).map(c => ({ text: c.customer_name_hindi || c.customer_name, cmd: `${c.customer_name} ne ${firstNum || 200} jama kiye` }))
        });
      }
      if (!firstNum) {
        return makeReply('missing_info', {
          raw,
          hi: `${matchedCust.customer_name} ने कितने रुपये जमा किए?`,
          en: `How much did ${matchedCust.customer_name} pay?`
        });
      }
      if (firstNum > MAX_AMOUNT_LIMIT) {
        return makeReply('missing_info', {
          raw,
          hi: `अधिकतम सीमा ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} है। कृपया ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} तक की राशि बोलें।`,
          en: `Maximum limit is ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}. Please say an amount up to ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}.`
        });
      }
      const prevBal = Number(matchedCust.udhaar_balance || 0);
      const remBal = Math.max(0, prevBal - firstNum);
      return makeReply('record_payment', {
        raw,
        action: 'execute_payment',
        target_tab: 'passbook',
        auto_execute: true,
        requires_confirmation: false,
        parameters: {
          customer_id: matchedCust.id,
          customer_name: matchedCust.customer_name,
          customer_name_hindi: matchedCust.customer_name_hindi || matchedCust.customer_name,
          amount_paid: firstNum,
          previous_balance: prevBal,
          remaining_balance: remBal
        },
        action_payload: {
          customer_id: matchedCust.id,
          amount: firstNum,
          note: `Voice payment ₹${firstNum}`
        },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} से ₹${firstNum} जमा`,
        sumEn: `Recorded ₹${firstNum} payment from ${matchedCust.customer_name}`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} के ₹${firstNum} जमा हो गए। शेष ₹${remBal}।`,
        en: `Recorded ₹${firstNum} payment from ${matchedCust.customer_name}. Remaining ₹${remBal}.`
      });
    }

    // 4D. Add Udhaar automatically ("Ramesh ₹500 ka udhaar samaan leke gaya hai", "Karan, 10 kilo aata aur daal leke gaya")
    const hasRupeeSymbol = /₹/.test(raw);
    const hasTakeOnlyVerb = hasAnyKeyword(norm, [
      'utha', 'leke', 'le gaya', 'leke gaya', 'le gayi', 'leke gayi', 'liya', 'liye', 'took', 'gaya', 'gayi',
      'उठा', 'लेकर', 'ले', 'गया', 'गई', 'लिया'
    ]);
    const hasUdhaarTakeOrAddVerb = hasTakeOnlyVerb || hasAnyKeyword(norm, ['likho', 'add', 'jodo', 'dalo', 'write', 'लिखो', 'जोड़ो', 'लिख']);
    const hasMoneyCue = hasRupeeSymbol || hasAnyKeyword(norm, ['rupaye', 'rupees', 'rupay', 'rupee', 'rs', 'inr', 'supe', 'lakh', 'lac', 'lakhs', 'hazaar', 'hazar', 'crore', 'रुपये', 'रुपए', 'रु', 'लाख', 'हज़ार', 'हजार']);
    const hasOrderCue = hasAnyKeyword(norm, ['book', 'mangao', 'mangwa', 'mangva', 'order', 'मंगाओ', 'मंगवा', 'ऑर्डर', 'बुक']) || !!matchedW;
    const hasStockCue = hasAnyKeyword(norm, ['stock', 'bik', 'expire', 'expiry', 'स्टॉक', 'एक्सपायर', 'एक्सपायरी']);
    const candCustName = matchedCust ? matchedCust.customer_name : extractNewCustomerName(raw);
    const hasBorrowedGoodsCue = !!(prodTerm || hasAnyKeyword(norm, ['samaan', 'saman', 'सामान']) || unit);
    const isImplicitTakeUdhaar = !hasOrderCue && !hasStockCue && hasTakeOnlyVerb && (
      (firstNum && (hasMoneyCue || candCustName || matchedCust || hasBorrowedGoodsCue)) ||
      (hasBorrowedGoodsCue && hasAnyKeyword(norm, ['utha', 'leke', 'le gaya', 'le gayi', 'उठा', 'ले गया', 'ले गई']))
    );
    const isUdhaarAddVerb = !isPaymentVerb && !isQueryVerb && !hasOrderCue && (
      (hasUdhaarWord && (hasUdhaarTakeOrAddVerb || (firstNum && candCustName))) ||
      isImplicitTakeUdhaar
    );

    if (isUdhaarAddVerb) {
      const custName = candCustName;
      const itemPhrase = extractBorrowedItemsPhrase(raw, custName);
      const rupeeAmount = (!firstNum || (unit && !hasMoneyCue && !hasUdhaarWord)) ? 0 : firstNum;

      if (rupeeAmount > MAX_AMOUNT_LIMIT) {
        return makeReply('missing_info', {
          raw,
          hi: `अधिकतम सीमा ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} है। कृपया ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} तक की राशि बोलें।`,
          en: `Maximum limit is ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}. Please say an amount up to ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}.`
        });
      }

      if (!custName) {
        const cleanItem = (itemPhrase && itemPhrase !== String(rupeeAmount)) ? itemPhrase : (prodTerm || '');
        return makeReply('missing_info', {
          raw,
          follow_up_context: { type: 'add_udhaar_customer', items: cleanItem, amount: rupeeAmount },
          hi: rupeeAmount > 0
            ? `किस ग्राहक का ₹${rupeeAmount.toLocaleString('en-IN')} उधार लिखना है? नाम बोलें।`
            : 'यह सामान कौन ले गया? ग्राहक का नाम बताएं।',
          en: rupeeAmount > 0
            ? `Who took ₹${rupeeAmount.toLocaleString('en-IN')} udhaar? Say the customer name.`
            : 'Who took these items? Please say the customer name.',
          suggestions: passbook.slice(0, 3).map(c => ({
            text: c.customer_name_hindi || c.customer_name,
            cmd: rupeeAmount > 0 ? `${c.customer_name} ne ${rupeeAmount} udhaar liye` : `${c.customer_name}`
          }))
        });
      }
      if (!rupeeAmount && !itemPhrase && !prodTerm) {
        return makeReply('missing_info', {
          raw,
          follow_up_context: { type: 'add_udhaar_amount', customer_id: matchedCust ? matchedCust.id : null, customer_name: custName },
          hi: `${custName} का कितने रुपये का उधार लिखना है?`,
          en: `How much udhaar amount for ${custName}?`
        });
      }
      const existingBal = matchedCust ? Number(matchedCust.udhaar_balance || 0) : 0;
      const itemLabel = itemPhrase || prodTerm || (hasAnyKeyword(norm, ['samaan', 'saman', 'सामान']) ? 'किराना सामान' : '');
      const needsFollowUpAmt = rupeeAmount === 0 && !!itemLabel;

      return makeReply('add_udhaar', {
        raw,
        action: 'execute_add_udhaar',
        target_tab: 'passbook',
        auto_execute: true,
        requires_confirmation: false,
        follow_up_context: needsFollowUpAmt
          ? { type: 'add_udhaar_amount', customer_id: matchedCust ? matchedCust.id : null, customer_name: custName, items: itemLabel }
          : null,
        parameters: {
          customer_id: matchedCust ? matchedCust.id : null,
          customer_name: custName,
          is_new_customer: !matchedCust,
          amount: rupeeAmount,
          items: itemLabel,
          due_date: matchedCust?.due_date || '',
          new_balance: existingBal + rupeeAmount
        },
        action_payload: {
          customer_id: matchedCust ? matchedCust.id : null,
          customer_name: custName,
          amount: rupeeAmount,
          items: itemLabel
        },
        sumHi: rupeeAmount > 0 ? `${custName}: +₹${rupeeAmount} उधार जोड़ा गया` : `${custName}: ${itemLabel} खाते में जुड़ा`,
        sumEn: rupeeAmount > 0 ? `Added ₹${rupeeAmount} udhaar for ${custName}` : `Saved ${itemLabel} for ${custName}`,
        hi: rupeeAmount > 0
          ? `${custName} के खाते में ₹${rupeeAmount} उधार अपने आप जुड़ गया। नया कुल उधार ₹${existingBal + rupeeAmount}।`
          : `${custName} के खाते में "${itemLabel}" दर्ज हो गया। कितने रुपये का उधार लिखना है?`,
        en: rupeeAmount > 0
          ? `Added ₹${rupeeAmount} udhaar for ${custName}. New balance ₹${existingBal + rupeeAmount}.`
          : `Saved "${itemLabel}" for ${custName}. How much rupee amount is pending?`
      });
    }

    // 5. SHOW DUES ("Ramesh ka kitna baki hai", "kul udhaar kitna hai")
    if (hasAnyKeyword(norm, ['kul', 'total', 'all', 'कुल']) && hasAnyKeyword(norm, ['udhar', 'udhaar', 'baki', 'baaki', 'dues', 'khata', 'उधार', 'बाकी', 'खाता'])) {
      const total = passbook.reduce((s, c) => s + Number(c.udhaar_balance || 0), 0);
      return makeReply('check_total_udhaar', {
        raw,
        action: 'navigate_tab',
        target_tab: 'passbook',
        parameters: { total_udhaar: total },
        sumHi: `कुल बकाया उधार: ₹${total.toLocaleString('en-IN')}`,
        sumEn: `Total Khata Dues: ₹${total.toLocaleString('en-IN')}`,
        hi: `ग्राहकों पर कुल ₹${total.toLocaleString('en-IN')} उधार बाकी है।`,
        en: `Total pending customer dues are ₹${total.toLocaleString('en-IN')}.`
      });
    }

    if (matchedCust && hasAnyKeyword(norm, ['kitna', 'baki', 'baaki', 'owe', 'dues', 'udhar', 'udhaar', 'hisab', 'hisaab', 'khata', 'कितना', 'बाकी', 'उधार', 'हिसाब'])) {
      const bal = Number(matchedCust.udhaar_balance || 0);
      return makeReply('check_udhaar', {
        raw,
        action: 'navigate_tab',
        target_tab: 'passbook',
        parameters: { customer_id: matchedCust.id, customer_name: matchedCust.customer_name, udhaar_balance: bal },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name}: ₹${bal} बाकी`,
        sumEn: `${matchedCust.customer_name}: ₹${bal} due`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का ₹${bal.toLocaleString('en-IN')} उधार बाकी है।`,
        en: `${matchedCust.customer_name} owes ₹${bal.toLocaleString('en-IN')}.`
      });
    }

    // 6. STOCK MUTATIONS (Auto-execute: Add Stock, Update Expiry, Remove/Reduce Stock)
    const hasAddStockVerb = hasAnyKeyword(norm, ['add', 'jodo', 'jod', 'dalo', 'dal', 'badhao', 'stock mein', 'जोड़ो', 'डालो', 'बढ़ाओ', 'स्टॉक में']);
    const isPureExpiryCmd = Boolean(
      expiryDate &&
      hasAnyKeyword(norm, ['expire', 'expiry', 'expiring', 'expiry list', 'एक्सपायर', 'एक्सपायरी']) &&
      !unit &&
      !hasAnyKeyword(norm, ['stock', 'स्टॉक'])
    );
    const isAddStock = hasAddStockVerb &&
      !isPureExpiryCmd &&
      !hasAnyKeyword(norm, ['book', 'mangao', 'mangwa', 'order', 'मंगाओ', 'मंगवा', 'ऑर्डर', 'बुक']) &&
      (prodTerm || hasAnyKeyword(norm, ['stock', 'स्टॉक']));
    if (isAddStock && (prodTerm || firstNum)) {
      if (!prodTerm) {
        return makeReply('missing_info', {
          raw,
          hi: 'स्टॉक में कौन-सा सामान जोड़ना है?',
          en: 'Which item should be added to stock?'
        });
      }
      if (!firstNum) {
        return makeReply('missing_info', {
          raw,
          hi: `${prodTerm} की कितनी मात्रा स्टॉक में जोड़नी है?`,
          en: `How much quantity of ${prodTerm} to add to stock?`
        });
      }
      const sizeHint = extractPackSizeHint(norm);
      const priceHint = extractPriceHint(norm);
      const qtyVal = extractOrderQuantity(norm, sizeHint, priceHint) || firstNum;
      const catHits = matchMasterCatalog(raw, { sizeHint, priceHint, limit: 3 });
      const existingInv = (catHits[0] ? inventory.find(i => i.productId === catHits[0].id) : null)
        || findMatchingInventory(prodTerm, inventory, { sizeHint, priceHint })[0]
        || null;
      const bestCat = catHits[0] || null;
      const itemName = existingInv ? existingInv.name_hinglish : (bestCat ? bestCat.name : (prodTerm.charAt(0).toUpperCase() + prodTerm.slice(1)));
      const itemNameHi = existingInv ? existingInv.name_hindi : (bestCat ? bestCat.name_hi : prodTerm);
      const chosenUnitEn = unit ? unit.en : (existingInv?.unit_hinglish || bestCat?.unit || 'packets');
      const chosenUnitHi = unit ? unit.hi : (existingInv?.unit_hindi || (bestCat && global.DUKAAN_SEED?.unitToHindiLabel ? global.DUKAAN_SEED.unitToHindiLabel(bestCat.unit) : 'पैकेट'));

      return makeReply('add_stock', {
        raw,
        action: 'execute_add_stock',
        target_tab: 'inventory',
        auto_execute: false,
        requires_confirmation: true,
        parameters: {
          existing_item_id: existingInv ? existingInv.id : null,
          productId: existingInv?.productId || bestCat?.id || null,
          name: itemName,
          name_hi: itemNameHi,
          quantity: qtyVal,
          unit: chosenUnitEn,
          unit_hi: chosenUnitHi,
          expiry_date: expiryDate
        },
        action_payload: {
          existing_item_id: existingInv ? existingInv.id : null,
          productId: existingInv?.productId || bestCat?.id || null,
          name: itemName,
          name_hi: itemNameHi,
          quantity: qtyVal,
          unit: chosenUnitEn,
          unit_hi: chosenUnitHi,
          expiry_date: expiryDate
        },
        sumHi: `स्टॉक जोड़ें: +${qtyVal} ${chosenUnitHi} ${itemNameHi}`,
        sumEn: `Add Stock: +${qtyVal} ${chosenUnitEn} ${itemName}`,
        hi: `${itemNameHi} के ${qtyVal} ${chosenUnitHi}${expiryDate ? ` (एक्सपायरी ${expiryDate})` : ''} स्टॉक में जोड़ें? पक्का करें?`,
        en: `Confirm adding ${qtyVal} ${chosenUnitEn} of ${itemName}${expiryDate ? ` (expiry ${expiryDate})` : ''} to stock?`
      });
    }

    // 6B-0. Cancel / Clear Expiry Alert ("Bread ka expiry alert cancel karo", "Milk ko expiry list se hatao")
    const hasExpiryCueWord = hasAnyKeyword(norm, ['expire', 'expiry', 'expiring', 'alert', 'reminder', 'एक्सपायर', 'एक्सपायरी', 'अलर्ट', 'रिमाइंडर']);
    const hasCancelExpiryVerb = hasAnyKeyword(norm, ['cancel', 'radd', 'clear', 'hatado', 'hatao', 'hata', 'remove', 'delete', 'कैंसल', 'रद्द', 'हटाओ', 'हटा', 'डिलीट']);
    if (prodTerm && hasExpiryCueWord && hasCancelExpiryVerb && !hasAnyKeyword(norm, ['stock se', 'स्टॉक से'])) {
      const existingInv = findMatchingInventory(prodTerm, inventory)[0] || null;
      if (existingInv) {
        return makeReply('clear_expiry_alert', {
          raw,
          action: 'execute_clear_expiry',
          target_tab: 'inventory',
          filter: 'all',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            item_id: existingInv.id,
            name: existingInv.name_hinglish,
            name_hi: existingInv.name_hindi
          },
          action_payload: {
            item_id: existingInv.id
          },
          sumHi: `${existingInv.name_hindi} का एक्सपायरी अलर्ट हटाया`,
          sumEn: `Cleared expiry alert for ${existingInv.name_hinglish}`,
          hi: `${existingInv.name_hindi} का एक्सपायरी रिमाइंडर हटा दिया गया।`,
          en: `Cleared expiry alert for ${existingInv.name_hinglish}.`
        });
      }
    }

    // 6B. Update Expiry Date ("Atta ki expiry 20 december kar do", "Chini ki expiry 10 December hai", "Expiry mein likho ki atta 15 March ko expire hoga")
    if (expiryDate && prodTerm && !isQueryVerb) {
      const invMatches = findMatchingInventory(prodTerm, inventory);
      if (invMatches.length > 1) {
        return makeReply('missing_info', {
          raw,
          hi: `एक से अधिक सामान मिले। किसकी एक्सपायरी बदलनी है? (${invMatches.slice(0, 3).map(m => m.name_hindi).join(', ')})`,
          en: `Multiple items matched. Which item? (${invMatches.slice(0, 3).map(m => m.name_hinglish).join(', ')})`,
          suggestions: invMatches.slice(0, 3).map(m => ({
            text: m.name_hindi || m.name_hinglish,
            cmd: `${m.name_hinglish} expiry ${expiryDate}`
          }))
        });
      }
      const existingInv = invMatches[0] || null;
      if (existingInv) {
        // Only update expiry date; NEVER change stock quantity!
        return makeReply('update_expiry', {
          raw,
          action: 'execute_update_expiry',
          target_tab: 'inventory',
          filter: 'expiring',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            item_id: existingInv.id,
            name: existingInv.name_hinglish,
            name_hi: existingInv.name_hindi,
            expiry_date: expiryDate
          },
          action_payload: {
            item_id: existingInv.id,
            expiry_date: expiryDate
          },
          sumHi: `${existingInv.name_hindi} की एक्सपायरी: ${expiryDate}`,
          sumEn: `Updated ${existingInv.name_hinglish} expiry: ${expiryDate}`,
          hi: `${existingInv.name_hindi} की एक्सपायरी तारीख अपडेट कर दी गई।`,
          en: `Updated expiry date for ${existingInv.name_hinglish}.`
        });
      }
    }

    // 6C. Sales ("5 packet Parle-G bika", "2 kilo cheeni bechi") & Remove/Reduce Stock
    const isSaleVerb = (
      hasAnyKeyword(norm, ['bika', 'biki', 'becha', 'bechi', 'sold', 'sale', 'बिका', 'बिकी', 'बेचा', 'बेची', 'बिक']) ||
      norm.split(' ').some(t => ['bik', 'bika', 'bechi', 'sold'].includes(t))
    );
    const hasStockRemoveVerb = isSaleVerb || (
      hasAnyKeyword(norm, ['remove', 'delete', 'hatao', 'nikalo', 'reduce', 'minus', 'ghatao', 'cancel', 'radd', 'हटाओ', 'निकालो', 'डिलीट', 'कम', 'घटाओ', 'कैंसल', 'रद्द']) ||
      norm.split(' ').some(t => ['used', 'kam'].includes(t))
    );
    const hasExplicitDeleteStock = hasAnyKeyword(norm, ['remove', 'delete', 'hatao', 'nikalo', 'cancel', 'radd', 'हटाओ', 'निकालो', 'डिलीट', 'कैंसल', 'रद्द']);
    const isOrderPhrase = hasAnyKeyword(norm, ['mangao', 'mangwa', 'mangva', 'order', 'book', 'मंगाओ', 'मंगवा', 'ऑर्डर', 'बुक']);
    if (prodTerm && hasStockRemoveVerb && !matchedW && !isQueryVerb && !isOrderPhrase) {
      const sizeHint = extractPackSizeHint(norm);
      const priceHint = extractPriceHint(norm);
      const invMatches = findMatchingInventory(prodTerm, inventory, { sizeHint, priceHint });
      if (!invMatches.length) {
        return makeReply('remove_stock', {
          raw,
          target_tab: 'inventory',
          hi: `${prodTerm} स्टॉक में नहीं मिला।`,
          en: `${prodTerm} was not found in your stock.`
        });
      }
      if (isSaleVerb) {
        const saleQty = extractOrderQuantity(norm, sizeHint, priceHint) || firstNum || 1;
        // Disambiguate if multiple packs of the same brand/item are stocked and user didn't pick size/price
        if (invMatches.length > 1 && !sizeHint && !priceHint) {
          const topInv = invMatches[0];
          const sameLine = invMatches.filter(x => x.brand && topInv.brand && x.brand === topInv.brand && x.subcategory === topInv.subcategory);
          if (sameLine.length > 1) {
            return makeReply('missing_info', {
              raw,
              follow_up_context: { type: 'sale_pack_pick', quantity: saleQty },
              hi: `${topInv.brand} का कौन-सा पैक बिका? (${sameLine.slice(0, 4).map(x => `${x.size || x.name_hindi} ₹${x.selling_price}`).join(', ')})`,
              en: `Which pack of ${topInv.brand} was sold?`,
              suggestions: sameLine.slice(0, 4).map(x => ({
                text: `${x.name_hindi || x.name_hinglish} (₹${x.selling_price})`,
                cmd: `${saleQty} ${x.name_hinglish} bika`
              }))
            });
          }
        }
        return buildSaleConfirmation(raw, invMatches[0], saleQty);
      }

      const existingInv = invMatches[0];
      const mode = (!firstNum && hasExplicitDeleteStock) ? 'delete' : (firstNum ? 'reduce' : null);
      if (mode) {
        const chosenUnitEn = unit ? unit.en : (existingInv.unit_hinglish || 'packets');
        const chosenUnitHi = unit ? unit.hi : (existingInv.unit_hindi || 'पैकेट');
        const nextQty = mode === 'delete' ? 0 : Math.max(0, Number(existingInv.current_stock || 0) - firstNum);
        return makeReply('remove_stock', {
          raw,
          action: 'execute_remove_stock',
          target_tab: 'inventory',
          auto_execute: true,
          requires_confirmation: false,
          parameters: {
            item_id: existingInv.id,
            mode,
            name: existingInv.name_hinglish,
            name_hi: existingInv.name_hindi,
            quantity: firstNum || existingInv.current_stock,
            unit: chosenUnitEn,
            unit_hi: chosenUnitHi,
            new_quantity: nextQty
          },
          action_payload: {
            item_id: existingInv.id,
            mode,
            quantity: firstNum || 0,
            new_quantity: nextQty
          },
          sumHi: mode === 'delete'
            ? `${existingInv.name_hindi} स्टॉक से हटाया गया`
            : `${existingInv.name_hindi} से ${firstNum} ${chosenUnitHi} घटाया गया (बाकी ${nextQty})`,
          sumEn: mode === 'delete'
            ? `Removed ${existingInv.name_hinglish} from stock`
            : `Reduced ${firstNum} ${chosenUnitEn} of ${existingInv.name_hinglish} (${nextQty} left)`,
          hi: mode === 'delete'
            ? `${existingInv.name_hindi} को स्टॉक से हटा दिया गया।`
            : `${existingInv.name_hindi} में ${firstNum} ${chosenUnitHi} कम कर दिए गए। अब ${nextQty} ${chosenUnitHi} बचे हैं।`,
          en: mode === 'delete'
            ? `Deleted ${existingInv.name_hinglish} from stock.`
            : `Reduced ${firstNum} ${chosenUnitEn} from ${existingInv.name_hinglish}. ${nextQty} left.`
        });
      }
    }

    // 6D. Mark / Add Item as Expiring Soon ("paldeji ka packet expire hone wala hai", "bread expire hone wala hai")
    const hasExpCue = hasAnyKeyword(norm, ['expire', 'expiry', 'expiring', 'खराब', 'एक्सपायर', 'एक्सपायरी']);
    const isExpQuestion = hasAnyKeyword(norm, [
      'kya', 'kaun', 'kaunse', 'kab', 'what', 'which', 'when', 'dikhao', 'batao', 'show', 'check', 'alert', 'alerts', 'list',
      'क्या', 'कौन', 'कब', 'दिखाओ', 'बताओ', 'अलर्ट'
    ]);
    let expCustomPhrase = '';
    if (!prodTerm && hasExpCue && !isExpQuestion) {
      const mExp = String(raw || '').replace(/[,.;:!?]+/g, ' ').trim().match(/^(.+?)\s+(?:ka|ke|ki|is|are|about|expire|expiring|expiry|एक्सपायर|एक्सपायरी)\b/i);
      if (mExp) {
        expCustomPhrase = mExp[1].replace(/\b(?:the|a|an|my|shop|meri|dukaan|packet|packets|pkt)\b/gi, ' ').replace(/\s+/g, ' ').trim();
      }
    }
    if (hasExpCue && !isExpQuestion && (prodTerm || expCustomPhrase) && !matchedW) {
      // Verify item exists in known kirana terms, shop inventory, or wholesaler catalogs
      const matchedCatalog = !prodTerm && expCustomPhrase ? findMatchingProducts(expCustomPhrase, products) : [];
      const matchedInvByPhrase = !prodTerm && expCustomPhrase ? findMatchingInventory(expCustomPhrase, inventory) : [];
      const knownItem = prodTerm || matchedInvByPhrase[0]?.name_hinglish || matchedCatalog[0]?.name_hinglish || null;

      if (!knownItem) {
        // Unknown / non-existent item (e.g. "Noida expire hone wala"): do NOT add silently; suggest closest match ("Maida")
        const candidates = suggestClosestItems(expCustomPhrase, inventory, products, 3);
        const topEn = candidates[0]?.label;
        const topHi = candidates[0]?.labelHi || topEn;
        return makeReply('missing_info', {
          raw,
          follow_up_context: { type: 'mark_expiring_confirm', expiry_date: expiryDate || null, candidates },
          hi: topHi
            ? `"${expCustomPhrase}" दुकान में नहीं मिला (doesn't exist)। क्या आपका मतलब "${topHi}" था?`
            : `"${expCustomPhrase}" दुकान के स्टॉक या कैटलॉग में नहीं मिला।`,
          en: topEn
            ? `"${expCustomPhrase}" doesn't exist in your shop. Did you mean ${topEn}?`
            : `"${expCustomPhrase}" doesn't exist in your shop stock or catalog.`,
          suggestions: candidates.map(c => ({
            text: `${c.labelHi && c.labelHi !== c.label ? `${c.label} (${c.labelHi})` : c.label}`,
            cmd: expiryDate ? `${c.label} ${expiryDate} expire hone wala hai` : `${c.label} expire hone wala hai`
          }))
        });
      }

      const isParle = ['paldeji', 'parleji', 'parle ji', 'parle g', 'parle-g', 'parle', 'पारले जी', 'पारले'].includes(String(knownItem).toLowerCase());
      const invMatches = findMatchingInventory(isParle ? 'parle' : knownItem, inventory);
      if (invMatches.length > 1) {
        return makeReply('missing_info', {
          raw,
          hi: `एक से अधिक सामान मिले। किसकी एक्सपायरी जोड़नी है? (${invMatches.slice(0, 3).map(m => m.name_hindi).join(', ')})`,
          en: `Multiple items matched. Which one? (${invMatches.slice(0, 3).map(m => m.name_hinglish).join(', ')})`,
          suggestions: invMatches.slice(0, 3).map(m => ({
            text: m.name_hindi || m.name_hinglish,
            cmd: expiryDate ? `${m.name_hinglish} expiry ${expiryDate}` : `${m.name_hinglish} expire hone wala hai`
          }))
        });
      }
      const existingInv = invMatches[0] || null;
      const niceEn = existingInv
        ? existingInv.name_hinglish
        : (isParle ? 'Parle-G Biscuit' : knownItem.charAt(0).toUpperCase() + knownItem.slice(1));
      const niceHi = existingInv
        ? existingInv.name_hindi
        : (isParle ? 'पारले-जी बिस्कुट' : knownItem);
      const qtyVal = firstNum || (existingInv ? existingInv.current_stock : 1);
      const uEn = unit ? unit.en : (existingInv?.unit_hinglish || 'packets');
      const uHi = unit ? unit.hi : (existingInv?.unit_hindi || 'पैकेट');

      // Do NOT invent an expiry date if none was provided! Ask for the date cleanly.
      if (!expiryDate) {
        return makeReply('missing_info', {
          raw,
          follow_up_context: {
            type: 'expiry_date_prompt',
            existing_item_id: existingInv ? existingInv.id : null,
            name: niceEn,
            name_hi: niceHi,
            quantity: qtyVal,
            unit: uEn,
            unit_hi: uHi
          },
          hi: `${niceHi} की एक्सपायरी तारीख क्या है? कृपया तारीख बोलें (जैसे 15 मार्च)।`,
          en: `What is the expiry date for ${niceEn}? Please say a date (e.g., 15 March).`,
          suggestions: [
            { text: '15 March', cmd: '15 March' },
            { text: '30 December', cmd: '30 December' }
          ]
        });
      }

      return makeReply('mark_expiring', {
        raw,
        action: 'execute_mark_expiring',
        target_tab: 'inventory',
        filter: 'expiring',
        auto_execute: true,
        requires_confirmation: false,
        parameters: {
          existing_item_id: existingInv ? existingInv.id : null,
          name: niceEn,
          name_hi: niceHi,
          quantity: qtyVal,
          unit: uEn,
          unit_hi: uHi,
          expiry_date: expiryDate
        },
        action_payload: {
          existing_item_id: existingInv ? existingInv.id : null,
          name: niceEn,
          name_hi: niceHi,
          quantity: qtyVal,
          quantity_specified: !!firstNum,
          unit: uEn,
          unit_hi: uHi,
          expiry_date: expiryDate
        },
        sumHi: `एक्सपायर अलर्ट जोड़ा: ${niceHi} (${expiryDate})`,
        sumEn: `Marked Expiring Soon: ${niceEn} (${expiryDate})`,
        hi: `${niceHi} को 'जल्द एक्सपायर होने वाले सामान' (${expiryDate}) में जोड़ दिया गया है।`,
        en: `Added ${niceEn} to Expiring Soon inventory (${expiryDate}).`
      });
    }

    // 7. CHECK STOCK / LOW STOCK / EXPIRING SOON / COMBINED SHOP ALERTS
    const wantsAlerts = hasAnyKeyword(norm, ['expire', 'expiry', 'expiring', 'alert', 'alerts', 'खराब', 'एक्सपायर', 'एक्सपायरी', 'अलर्ट']);
    if (wantsAlerts) {
      const now = new Date();
      const expItems = inventory.filter(i => {
        if (i.is_expiring_soon) return true;
        if (i.expiry_date) {
          const diff = Math.ceil((new Date(i.expiry_date) - now) / 86400000);
          return diff <= 7;
        }
        return false;
      });
      const lowItems = inventory.filter(i => i.is_low_stock);
      const wantsCombined = hasAnyKeyword(norm, ['stock', 'shop', 'low', 'स्टॉक', 'दुकान', 'कम']) || hasAnyKeyword(norm, ['alert', 'alerts', 'अलर्ट']);
      const combinedMap = new Map();
      expItems.forEach(i => combinedMap.set(i.id, i));
      if (wantsCombined) lowItems.forEach(i => combinedMap.set(i.id, i));
      const alertList = [...combinedMap.values()];

      const firstN = expItems[0] ? (expItems[0].name_hindi || expItems[0].name_hinglish) : (alertList[0]?.name_hindi || '');
      return makeReply('check_expiry', {
        raw,
        action: 'navigate_tab',
        target_tab: 'inventory',
        filter: wantsCombined && !expItems.length && lowItems.length ? 'low' : (wantsCombined ? 'all' : 'expiring'),
        parameters: {
          expiring_count: expItems.length,
          low_count: lowItems.length,
          alert_items: alertList.slice(0, 6).map(i => ({
            id: i.id,
            name: i.name_hinglish,
            name_hi: i.name_hindi,
            current_stock: i.current_stock,
            unit: i.unit_hinglish,
            unit_hi: i.unit_hindi,
            expiry_date: i.expiry_date || '',
            is_expiring_soon: !!i.is_expiring_soon,
            is_low_stock: !!i.is_low_stock
          }))
        },
        sumHi: wantsCombined ? `स्टॉक व एक्सपायरी अलर्ट (${alertList.length})` : 'एक्सपायरी अलर्ट देखना',
        sumEn: wantsCombined ? `Shop Stock & Expiry Alerts (${alertList.length})` : 'Expiring Stock Alerts',
        hi: alertList.length
          ? `${expItems.length} जल्द एक्सपायर और ${lowItems.length} कम स्टॉक सामान हैं, जैसे ${firstN}।`
          : 'कोई भी सामान जल्द एक्सपायर या कम स्टॉक नहीं है।',
        en: alertList.length
          ? `${expItems.length} expiring soon and ${lowItems.length} low stock items, including ${alertList[0].name_hinglish}.`
          : 'All shop stock is healthy with no urgent alerts.'
      });
    }

    const isKhataPhrase = hasAnyKeyword(norm, ['khata', 'khatabook', 'passbook', 'udhar', 'udhaar', 'hisab', 'hisaab', 'ledger', 'dues', 'खाता', 'पासबुक', 'उधार', 'हिसाब']);
    const hasOrderActionEarly = (
      hasAnyKeyword(norm, ['mangao', 'mangwa', 'mangva', 'kharid', 'मंगाओ', 'मंगवा', 'खरीद']) ||
      (hasAnyKeyword(norm, ['book', 'बुक']) && !isKhataPhrase) ||
      hasAnyKeyword(norm, ['order', 'ऑर्डर'])
    );

    const catQuery = detectCategoryFromText(norm);
    const isLowStockToken = norm.split(' ').some(t => ['kam', 'low', 'khatam', 'khatm', 'खत्म', 'कम'].includes(t))
      || hasAnyKeyword(norm, ['khatam hone', 'khatm hone', 'खत्म होने', 'कम स्टॉक']);

    // Category-specific low-stock query ("kaun sa biscuit khatam hone wala hai", "kaun sa soap kam hai")
    if (catQuery && isLowStockToken && !isKhataPhrase && !hasOrderActionEarly) {
      const catLow = inventory.filter(i => i.category === catQuery.key && (i.is_low_stock || i.is_out_of_stock || i.current_stock <= 0));
      return makeReply('check_low_stock', {
        raw,
        action: 'navigate_tab',
        target_tab: 'inventory',
        filter: 'low',
        parameters: {
          category: catQuery.key,
          low_count: catLow.length,
          alert_items: catLow.slice(0, 6).map(i => ({
            id: i.id,
            name: i.name_hinglish,
            name_hi: i.name_hindi,
            current_stock: i.current_stock,
            unit: i.unit_hinglish,
            unit_hi: i.unit_hindi,
            expiry_date: i.expiry_date || '',
            is_expiring_soon: !!i.is_expiring_soon,
            is_low_stock: true
          }))
        },
        sumHi: `${catQuery.hi}: ${catLow.length} कम स्टॉक`,
        sumEn: `${catQuery.key}: ${catLow.length} low stock`,
        hi: catLow.length
          ? `${catQuery.hi} में ${catLow.length} सामान कम हैं, जैसे ${catLow.slice(0, 3).map(x => x.name_hindi).join(', ')}।`
          : `${catQuery.hi} में कोई सामान कम स्टॉक नहीं है।`,
        en: catLow.length
          ? `${catLow.length} items are low in ${catQuery.key}, including ${catLow.slice(0, 3).map(x => x.name_hinglish).join(', ')}.`
          : `No low stock items in ${catQuery.key}.`
      });
    }

    if (isLowStockToken && !prodTerm && !isKhataPhrase && !hasOrderActionEarly) {
      const lowItems = inventory.filter(i => i.is_low_stock);
      return makeReply('check_low_stock', {
        raw,
        action: 'navigate_tab',
        target_tab: 'inventory',
        filter: 'low',
        parameters: {
          low_count: lowItems.length,
          alert_items: lowItems.slice(0, 6).map(i => ({
            id: i.id,
            name: i.name_hinglish,
            name_hi: i.name_hindi,
            current_stock: i.current_stock,
            unit: i.unit_hinglish,
            unit_hi: i.unit_hindi,
            expiry_date: i.expiry_date || '',
            is_expiring_soon: !!i.is_expiring_soon,
            is_low_stock: true
          }))
        },
        sumHi: 'कम स्टॉक अलर्ट देखना',
        sumEn: 'Low Stock Alerts',
        hi: lowItems.length ? `दुकान में ${lowItems.length} सामान कम स्टॉक में हैं, जैसे ${lowItems[0].name_hindi}।` : 'सभी सामान पर्याप्त मात्रा में हैं।',
        en: lowItems.length ? `${lowItems.length} items are low in stock, such as ${lowItems[0].name_hinglish}.` : 'All stock items are sufficient.'
      });
    }

    if (prodTerm && !hasOrderActionEarly && hasAnyKeyword(norm, ['kitna', 'kitni', 'kitne', 'bacha', 'bache', 'bachi', 'left', 'remaining', 'stock', 'available', 'check', 'batao', 'कितना', 'कितनी', 'कितने', 'बचा', 'बची', 'बचे', 'स्टॉक', 'बताओ']) && !matchedW) {
      const invMatches = findMatchingInventory(prodTerm, inventory);
      if (invMatches.length) {
        const best = invMatches[0];
        return makeReply('check_stock', {
          raw,
          action: 'navigate_tab',
          target_tab: 'inventory',
          filter: 'all',
          parameters: {
            current_stock: best.current_stock,
            product_name: best.name_hinglish,
            product_name_hi: best.name_hindi,
            unit: best.unit_hinglish,
            unit_hi: best.unit_hindi,
            expiry_date: best.expiry_date || ''
          },
          sumHi: `${best.name_hindi}: ${best.current_stock} ${best.unit_hindi}`,
          sumEn: `${best.name_hinglish}: ${best.current_stock} ${best.unit_hinglish}`,
          hi: `दुकान में ${best.name_hindi} के ${best.current_stock} ${best.unit_hindi} बचे हैं।`,
          en: `You have ${best.current_stock} ${best.unit_hinglish} of ${best.name_hinglish} left.`
        });
      }
      return makeReply('check_stock', {
        raw,
        action: 'navigate_tab',
        target_tab: 'inventory',
        hi: `${prodTerm} दुकान के स्टॉक में नहीं मिला।`,
        en: `${prodTerm} was not found in your stock.`
      });
    }

    // 8. NAVIGATION (Khata, Stock, Wholesalers, Orders, Home)
    const hasOrderActionWord = (hasAnyKeyword(norm, ['mangao', 'mangwa', 'mangva', 'kharid', 'chahiye', 'मंगाओ', 'मंगवा', 'खरीद', 'चाहिए']) ||
      (hasAnyKeyword(norm, ['book', 'बुक']) && !isKhataPhrase) ||
      (hasAnyKeyword(norm, ['order', 'ऑर्डर']) && (prodTerm || firstNum || matchedW)));
    if (!matchedCust && !prodTerm && !firstNum && !matchedW && !hasOrderActionWord) {
      if (hasAnyKeyword(norm, ['khata', 'khatabook', 'passbook', 'udhar', 'udhaar', 'hisab', 'hisaab', 'ledger', 'dues', 'खाता', 'पासबुक', 'उधार', 'हिसाब'])) {
        return makeReply('navigate_passbook', {
          raw,
          action: 'navigate_tab',
          target_tab: 'passbook',
          sumHi: 'खाता बुक खोलना',
          sumEn: 'Opening Khata Book',
          hi: 'खाता बुक खोल दी गई है।',
          en: 'Khata book opened.'
        });
      }
      if (hasAnyKeyword(norm, ['stock', 'inventory', 'maal', 'samaan', 'स्टॉक', 'इन्वेंटरी', 'माल'])) {
        return makeReply('navigate_inventory', {
          raw,
          action: 'navigate_tab',
          target_tab: 'inventory',
          filter: 'all',
          sumHi: 'दुकान का स्टॉक खोलना',
          sumEn: 'Opening Stock & Expiry',
          hi: 'दुकान का स्टॉक खोल दिया गया है।',
          en: 'Shop stock opened.'
        });
      }
      if (hasAnyKeyword(norm, ['wholesaler', 'wholesalers', 'supplier', 'suppliers', 'mandi', 'thok', 'सप्लायर', 'मंडी', 'थोक'])) {
        return makeReply('navigate_wholesalers', {
          raw,
          action: 'navigate_tab',
          target_tab: 'wholesalers',
          sumHi: 'थोक विक्रेता खोलना',
          sumEn: 'Opening Wholesalers',
          hi: 'थोक विक्रेताओं की सूची खोल दी गई है।',
          en: 'Wholesale suppliers opened.'
        });
      }
      if (hasAnyKeyword(norm, ['order', 'orders', 'delivery', 'ऑर्डर', 'डिलीवरी'])) {
        return makeReply('navigate_orders', {
          raw,
          action: 'navigate_tab',
          target_tab: 'orders',
          sumHi: 'मेरे ऑर्डर खोलना',
          sumEn: 'Opening My Orders',
          hi: 'मेरे ऑर्डर पेज खोल दिया गया है।',
          en: 'My orders page opened.'
        });
      }
      if (hasAnyKeyword(norm, ['home', 'dashboard', 'homepage', 'होम', 'डैशबोर्ड'])) {
        return makeReply('navigate_dashboard', {
          raw,
          action: 'navigate_tab',
          target_tab: 'dashboard',
          sumHi: 'होम पेज खोलना',
          sumEn: 'Opening Home',
          hi: 'होम पेज खोल दिया गया है।',
          en: 'Home page opened.'
        });
      }
    }

    // 9. BOOK AN ORDER FROM ANY WHOLESALER OR MASTER CATALOG (No guessing pack size, picks cheapest wholesaler)
    const isOrderIntent = hasOrderActionWord || (matchedW && (prodTerm || firstNum)) || (prodTerm && firstNum && !hasUdhaarTakeOrAddVerb);
    if (isOrderIntent) {
      const sizeHint = extractPackSizeHint(norm);
      const priceHint = extractPriceHint(norm);
      const orderQty = extractOrderQuantity(norm, sizeHint, priceHint) || firstNum;
      const catHits = matchMasterCatalog(raw, { sizeHint, priceHint, limit: 8 });

      if (!matchedW && !prodTerm && !catHits.length) {
        return makeReply('not_understood', {
          raw,
          hi: 'फिर से बोलिए।',
          en: 'Please say that again.'
        });
      }

      if (matchedW && !prodTerm && !catHits.length) {
        const wProds = products.filter(p => p.wholesaler_id === matchedW.id).slice(0, 3);
        return makeReply('missing_info', {
          raw,
          hi: `${matchedW.name_hindi} से कौन-सा सामान मंगाना है?`,
          en: `Which item do you want to order from ${matchedW.name}?`,
          follow_up_context: { type: 'draft_order', wholesaler: matchedW, productTerm: null, quantity: orderQty },
          suggestions: wProds.map(p => ({
            text: p.name_hindi,
            cmd: orderQty ? `${matchedW.name} se ${orderQty} ${p.name_hinglish} book karo` : `${matchedW.name} se ${p.min_order_qty} ${p.name_hinglish} book karo`
          }))
        });
      }

      // Check pack disambiguation on Master Catalog when user didn't specify pack size or ₹MRP
      if (catHits.length > 1 && !sizeHint && !priceHint) {
        const top = catHits[0];
        const sameBrandPacks = catHits.filter(c => c.brand === top.brand && c.subcategory === top.subcategory);
        if (sameBrandPacks.length > 1 && sameBrandPacks.some(c => c.size !== top.size)) {
          const uniqPacks = [];
          const seenSizes = new Set();
          for (const c of sameBrandPacks) {
            if (!seenSizes.has(c.size)) {
              seenSizes.add(c.size);
              uniqPacks.push(c);
            }
            if (uniqPacks.length >= 4) break;
          }
          if (uniqPacks.length > 1) {
            const qUse = orderQty || 1;
            const packDesc = uniqPacks.map(c => `${c.size} (₹${c.mrp})`).join(', ');
            return makeReply('missing_info', {
              raw,
              follow_up_context: { type: 'draft_order_pack', quantity: qUse, wholesaler: matchedW || null },
              hi: `${top.brand} का कौन-सा पैक मंगाना है? (${packDesc})`,
              en: `Which pack of ${top.brand} do you want to order? (${packDesc})`,
              suggestions: uniqPacks.map(c => ({
                text: `${c.name_hi || c.name} — ₹${c.mrp}`,
                cmd: matchedW
                  ? `${matchedW.name} se ${qUse} ${c.name} book karo`
                  : `${qUse} ${c.name} order karo`
              }))
            });
          }
        }
      }

      // If catalog matched & order quantity is known, build cheapest-wholesaler or specific-wholesaler draft order!
      if (catHits.length && orderQty) {
        const draft = buildCatalogDraftOrder(raw, catHits[0], orderQty, matchedW, products, wholesalers);
        if (draft) return draft;
      }

      if (!matchedW) {
        if (!prodTerm) {
          return makeReply('not_understood', {
            raw,
            hi: 'फिर से बोलिए।',
            en: 'Please say that again.'
          });
        }
        const prodMatches = findMatchingProducts(prodTerm, products);
        const carrierIds = [...new Set(prodMatches.map(p => p.wholesaler_id))].slice(0, 3);
        const carriers = carrierIds.map(id => wholesalers.find(w => w.id === id)).filter(Boolean);
        const namesHi = carriers.map(c => c.name_hindi).join(', ');
        const namesEn = carriers.map(c => c.name).join(', ');

        return makeReply('missing_info', {
          raw,
          hi: carriers.length
            ? `किस थोक विक्रेता से ${prodTerm} मंगाना है? (${namesHi})`
            : `${prodTerm} के लिए कोई संबंधित थोक विक्रेता नहीं मिला।`,
          en: carriers.length
            ? `Which wholesaler for ${prodTerm}? (${namesEn})`
            : `No wholesaler carrying ${prodTerm} was found in the catalog.`,
          follow_up_context: { type: 'draft_order', wholesaler: null, productTerm: prodTerm, quantity: orderQty },
          suggestions: carriers.map(c => ({
            text: c.name_hindi || c.name,
            cmd: orderQty ? `${c.name} se ${orderQty} ${prodTerm} book karo` : `${c.name} se ${prodTerm} book karo`
          }))
        });
      }

      if (!orderQty) {
        return makeReply('missing_info', {
          raw,
          hi: `कितना चाहिए?`,
          en: `How much quantity do you need?`,
          follow_up_context: { type: 'draft_order', wholesaler: matchedW, productTerm: prodTerm || catHits[0]?.name, quantity: null },
          suggestions: [1, 2, 5, 10].map(q => ({
            text: `${q} ${unit ? unit.hi : 'यूनिट'}`,
            cmd: `${matchedW.name} se ${q} ${prodTerm || catHits[0]?.name} book karo`
          }))
        });
      }

      return buildOrderDraft(raw, matchedW, prodTerm, orderQty, products, wholesalers);
    }

    // If only wholesaler name was mentioned (e.g. "Sharma Traders dikhao" or "Haldiram"), offer its products
    if (matchedW && !prodTerm && !firstNum) {
      const wProds = products.filter(p => p.wholesaler_id === matchedW.id).slice(0, 3);
      return makeReply('missing_info', {
        raw,
        follow_up_context: { type: 'draft_order', wholesaler: matchedW, productTerm: null, quantity: null },
        hi: `${matchedW.name_hindi} से कौन-सा सामान मंगाना है?`,
        en: `Which item from ${matchedW.name}?`,
        suggestions: wProds.map(p => ({
          text: p.name_hindi || p.name_hinglish,
          cmd: `${matchedW.name} se ${p.min_order_qty || 1} ${p.name_hinglish} book karo`
        }))
      });
    }

    // If only an amount was spoken (e.g. "Rs 320", "₹500", "₹1,00,000", "1 lakh"), ask which customer to add udhaar/payment for
    const pureNumberOnly = norm.split(' ').every(t =>
      /^\d+(?:\.\d+)?$/.test(t) ||
      NUMBER_WORDS[t] !== undefined ||
      ['lakh', 'lac', 'lakhs', 'hazaar', 'hazar', 'crore', 'dedh', 'dhai', 'लाख', 'हज़ार', 'हजार', 'डेढ़', 'ढाई'].includes(t)
    );
    if (firstNum && !matchedW && !prodTerm && (hasMoneyCue || pureNumberOnly)) {
      if (firstNum > MAX_AMOUNT_LIMIT) {
        return makeReply('missing_info', {
          raw,
          hi: `अधिकतम सीमा ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} है। कृपया ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')} तक की राशि बोलें।`,
          en: `Maximum limit is ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}. Please say an amount up to ₹${MAX_AMOUNT_LIMIT.toLocaleString('en-IN')}.`
        });
      }
      const fmtNum = firstNum.toLocaleString('en-IN');
      return makeReply('missing_info', {
        raw,
        follow_up_context: { type: 'amount_intent', amount: firstNum },
        hi: `₹${fmtNum} किस ग्राहक के खाते में जोड़ना है (उधार या जमा)? नाम बोलें।`,
        en: `Who is ₹${fmtNum} for? Say a customer name (udhaar or payment).`,
        suggestions: passbook.slice(0, 3).map(c => ({
          text: `${c.customer_name_hindi || c.customer_name} +₹${fmtNum}`,
          cmd: `${c.customer_name} ko ${firstNum} ka udhaar likho`
        }))
      });
    }

    // If only a customer name was spoken (e.g. "Ramesh"), show their Khata balance & quick actions
    if (matchedCust && !firstNum && !prodTerm) {
      const bal = Number(matchedCust.udhaar_balance || 0);
      return makeReply('check_udhaar', {
        raw,
        action: 'navigate_tab',
        target_tab: 'passbook',
        parameters: { customer_id: matchedCust.id, customer_name: matchedCust.customer_name, udhaar_balance: bal },
        sumHi: `${matchedCust.customer_name_hindi || matchedCust.customer_name}: ₹${bal} बाकी`,
        sumEn: `${matchedCust.customer_name}: ₹${bal} due`,
        hi: `${matchedCust.customer_name_hindi || matchedCust.customer_name} का ₹${bal.toLocaleString('en-IN')} उधार बाकी है।`,
        en: `${matchedCust.customer_name} owes ₹${bal.toLocaleString('en-IN')}.`
      });
    }

    // If only a product name was spoken (e.g. "Atta", "Chini"), show stock or suggest wholesalers
    if (prodTerm && !matchedW && !firstNum) {
      const invMatches = findMatchingInventory(prodTerm, inventory);
      if (invMatches.length) {
        const best = invMatches[0];
        return makeReply('check_stock', {
          raw,
          action: 'navigate_tab',
          target_tab: 'inventory',
          filter: 'all',
          parameters: {
            current_stock: best.current_stock,
            product_name: best.name_hinglish,
            product_name_hi: best.name_hindi,
            unit: best.unit_hinglish,
            unit_hi: best.unit_hindi,
            expiry_date: best.expiry_date || ''
          },
          sumHi: `${best.name_hindi}: ${best.current_stock} ${best.unit_hindi}`,
          sumEn: `${best.name_hinglish}: ${best.current_stock} ${best.unit_hinglish}`,
          hi: `दुकान में ${best.name_hindi} के ${best.current_stock} ${best.unit_hindi} बचे हैं।`,
          en: `You have ${best.current_stock} ${best.unit_hinglish} of ${best.name_hinglish} left.`
        });
      }
      const prodMatches = findMatchingProducts(prodTerm, products);
      const carrierIds = [...new Set(prodMatches.map(p => p.wholesaler_id))].slice(0, 3);
      const carriers = carrierIds.map(id => wholesalers.find(w => w.id === id)).filter(Boolean);
      return makeReply('missing_info', {
        raw,
        follow_up_context: { type: 'draft_order', wholesaler: null, productTerm: prodTerm, quantity: null },
        hi: `${prodTerm} किस थोक विक्रेता से मंगाना है?`,
        en: `Which wholesaler should we order ${prodTerm} from?`,
        suggestions: carriers.map(c => ({ text: c.name_hindi || c.name, cmd: `${c.name} se 5 ${prodTerm} book karo` }))
      });
    }

    // 10. FALLBACK: Nothing matched (gibberish or unsupported) — NEVER default!
    return makeReply('not_understood', {
      raw,
      hi: 'फिर से बोलिए।',
      en: 'Please say that again.'
    });
  }

  function buildOrderDraft(raw, wholesaler, prodTerm, qty, products, wholesalers) {
    const wProducts = products.filter(p => p.wholesaler_id === wholesaler.id);
    const matchedInSupplier = findMatchingProducts(prodTerm, wProducts);

    if (!matchedInSupplier.length) {
      // Matched supplier does not carry this product; find up to 3 wholesalers that do
      const otherMatches = findMatchingProducts(prodTerm, products);
      const carrierIds = [...new Set(otherMatches.map(p => p.wholesaler_id))].slice(0, 3);
      const carriers = carrierIds.map(id => wholesalers.find(w => w.id === id)).filter(Boolean);
      return makeReply('missing_info', {
        raw,
        follow_up_context: { type: 'draft_order', wholesaler: null, productTerm: prodTerm, quantity: qty },
        hi: carriers.length
          ? `${wholesaler.name_hindi} के पास यह सामान नहीं है। ${carriers.map(c => c.name_hindi).join(', ')} में से चुनें।`
          : `${wholesaler.name_hindi} के कैटलॉग में यह सामान नहीं मिला।`,
        en: carriers.length
          ? `${wholesaler.name} does not carry ${prodTerm}. Try: ${carriers.map(c => c.name).join(', ')}.`
          : `${prodTerm} was not found in ${wholesaler.name}'s catalog.`,
        suggestions: carriers.map(c => ({ text: c.name_hindi || c.name, cmd: `${c.name} se ${qty} ${prodTerm} book karo` }))
      });
    }

    const targetProduct = matchedInSupplier[0];
    const unitPrice = Number(targetProduct.price_per_unit || 0);
    const totalAmount = unitPrice * qty;

    return makeReply('draft_order', {
      raw,
      action: 'confirm_order',
      target_tab: 'orders',
      requires_confirmation: true,
      parameters: {
        wholesaler_id: wholesaler.id,
        wholesaler_name: wholesaler.name,
        wholesaler_name_hindi: wholesaler.name_hindi,
        product_id: targetProduct.id,
        product_name: targetProduct.name_hinglish,
        product_name_hindi: targetProduct.name_hindi,
        quantity: qty,
        unit: targetProduct.unit_hinglish,
        unit_hindi: targetProduct.unit_hindi,
        unit_price: unitPrice,
        total_amount: totalAmount
      },
      action_payload: {
        wholesaler_id: wholesaler.id,
        items: [{ product_id: targetProduct.id, quantity: qty }]
      },
      sumHi: `${wholesaler.name_hindi} से ${qty} ${targetProduct.unit_hindi} ${targetProduct.name_hindi}`,
      sumEn: `Order ${qty} ${targetProduct.unit_hinglish} of ${targetProduct.name_hinglish} from ${wholesaler.name}`,
      hi: `${wholesaler.name_hindi} से ${qty} ${targetProduct.unit_hindi} ${targetProduct.name_hindi} का ऑर्डर तैयार है। पक्का करें?`,
      en: `Order ${qty} ${targetProduct.unit_hinglish} of ${targetProduct.name_hinglish} from ${wholesaler.name}. Confirm?`
    });
  }

  global.DukaanParser = { parse, normalizeText, levenshtein };
})(window);
