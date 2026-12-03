#!/usr/bin/env node
/**
 * DukaanSaathi Supermarket Master Catalog Generator
 * Generates static/js/catalog_data.js (compact encoded rows unpacked to window.MASTER_CATALOG).
 * Excludes tobacco, cigarettes, alcohol, prescription drugs, and age-restricted items.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_STATIC = path.join(ROOT, 'static', 'js', 'catalog_data.js');
const OUT_STATICFILES = path.join(ROOT, 'staticfiles', 'js', 'catalog_data.js');

// Devanagari transliteration dictionary for brands, common grocery words, and units
const HI_DICT = {
  // Brands
  'Aashirvaad': 'आशीर्वाद',
  'Pillsbury': 'पिल्सबरी',
  'Fortune': 'फॉर्च्यून',
  'Rajdhani': 'राजधानी',
  'Patanjali': 'पतंजलि',
  '24 Mantra': '24 मंत्रा',
  'Organic Tattva': 'ऑर्गेनिक तत्व',
  'Natureland': 'नेचरलैंड',
  'Shakti Bhog': 'शक्ति भोग',
  'India Gate': 'इंडिया गेट',
  'Daawat': 'दावत',
  'Kohinoor': 'कोहिनूर',
  'Lal Qilla': 'लाल किला',
  'Tata Sampann': 'टाटा संपन्न',
  'Tata': 'टाटा',
  'Saffola': 'सफोला',
  'Dhara': 'धारा',
  'Sundrop': 'सनड्रॉप',
  'Dalda': 'डालडा',
  'Emami': 'इमामी',
  'Amul': 'अमूल',
  'Mother Dairy': 'मदर डेयरी',
  'Gowardhan': 'गोवर्धन',
  'Parag': 'पराग',
  'MDH': 'एमडीएच',
  'Everest': 'एवरेस्ट',
  'Catch': 'कैच',
  'Badshah': 'बादशाह',
  'Ramdev': 'रामदेव',
  'Eastern': 'ईस्टर्न',
  'Shan': 'शान',
  'Suhana': 'सुहाना',
  'Happilo': 'हैप्पिलो',
  'Tulsi': 'तुलसी',
  'Nutraj': 'नटराज',
  'Farmley': 'फार्मली',
  'Red Label': 'रेड लेबल',
  'Taj Mahal': 'ताज महल',
  'Tata Tea': 'टाटा टी',
  'Wagh Bakri': 'वाघ बकरी',
  'Society': 'सोसाइटी',
  'Nescafe': 'नेस्कैफे',
  'Bru': 'ब्रू',
  'Continental': 'कॉन्टिनेंटल',
  'Girnar': 'गिरनार',
  'Tetley': 'टेटली',
  'Gokul': 'गोकुल',
  'Nandini': 'नंदिनी',
  'Britannia': 'ब्रिटानिया',
  'Parle': 'पार्ले',
  'Sunfeast': 'सनफीस्ट',
  'Oreo': 'ओरियो',
  'McVities': 'मैकविटीज़',
  'Dukes': 'ड्यूक्स',
  'Unibic': 'यूनीबिक',
  'Cremica': 'क्रेमिका',
  'Bikano': 'बीकानो',
  'Lays': 'लेज़',
  'Kurkure': 'कुरकुरे',
  'Haldiram': 'हल्दीराम',
  'Bikaji': 'बीकाजी',
  'Balaji': 'बालाजी',
  'Bingo': 'बिंगो',
  'Uncle Chipps': 'अंकल चिप्स',
  'Act II': 'एक्ट II',
  'Too Yumm': 'टू यम',
  'Pringles': 'प्रिंगल्स',
  'Yellow Diamond': 'येलो डायमंड',
  'Cadbury': 'कैडबरी',
  'Nestle': 'नेस्ले',
  'Ferrero': 'फेरेरो',
  'Mars': 'मार्स',
  'Perfetti': 'परफेटी',
  'Parle Confectionery': 'पार्ले',
  'Hersheys': 'हर्शीज़',
  'Lotte': 'लॉट्टे',
  'Bikanervala': 'बीकानेरवाला',
  'Chitale': 'चितले',
  'Maggi': 'मैगी',
  'Yippee': 'यिप्पी',
  'Top Ramen': 'टॉप रेमन',
  'Knorr': 'नॉर',
  'Chings': 'चिंग्स',
  'MTR': 'एमटीआर',
  'Gits': 'गिट्स',
  'Kelloggs': 'केलॉग्स',
  'Quaker': 'क्वेकर',
  'Bagrrys': 'बैगरीज़',
  'Bambino': 'बैम्बिनो',
  'Kissan': 'किसान',
  'Heinz': 'हेंज',
  'Del Monte': 'डेल मॉन्टे',
  'Veeba': 'वीबा',
  'Funfoods': 'फनफूड्स',
  'Mothers Recipe': 'मदर्स रेसिपी',
  'Priya': 'प्रिया',
  'Lijjat': 'लिज्जत',
  'Tops': 'टॉप्स',
  'Mapro': 'मैप्रो',
  'Coca-Cola': 'कोका-कोला',
  'Pepsi': 'पेप्सी',
  'Sprite': 'स्प्राइट',
  'Thums Up': 'थम्स अप',
  'Fanta': 'फैंटा',
  'Limca': 'लिम्का',
  'Maaza': 'माज़ा',
  'Frooti': 'फ्रूटी',
  'Slice': 'स्लाइस',
  'Real': 'रियल',
  'Tropicana': 'ट्रॉपिकाना',
  'Paper Boat': 'पेपर बोट',
  'Bisleri': 'बिसलेरी',
  'Kinley': 'किनले',
  'Aquafina': 'एक्वाफिना',
  'Red Bull': 'रेड बुल',
  'Sting': 'स्टिंग',
  'Gatorade': 'गेटोरेड',
  'Harvest Gold': 'हार्वेस्ट गोल्ड',
  'English Oven': 'इंग्लिश ओवन',
  'Wibs': 'विब्स',
  'Modern': 'मॉडर्न',
  'Monginis': 'मोंजिनिस',
  'Lux': 'लक्स',
  'Dove': 'डव',
  'Lifebuoy': 'लाइफबॉय',
  'Dettol': 'डेटॉल',
  'Santoor': 'संतूर',
  'Pears': 'पियर्स',
  'Cinthol': 'सिंथॉल',
  'Medimix': 'मेडिमिक्स',
  'Mysore Sandal': 'मैसूर सैंडल',
  'Fiama': 'फियामा',
  'Nivea': 'नीविया',
  'Clinic Plus': 'क्लिनिक प्लस',
  'Head & Shoulders': 'हेड एंड शोल्डर्स',
  'Pantene': 'पैंटीन',
  'Sunsilk': 'सनसिल्क',
  'Tresemme': 'ट्रेसेमे',
  'Loreal': 'लॉरियल',
  'Indulekha': 'इंदुलेखा',
  'Parachute': 'पैराशूट',
  'Dabur': 'डाबर',
  'Bajaj': 'बजाज',
  'Navratna': 'नवरत्न',
  'Himalaya': 'हिमालया',
  'Colgate': 'कोलगेट',
  'Pepsodent': 'पेप्सोडेंट',
  'Close Up': 'क्लोज़अप',
  'Sensodyne': 'सेंसोडाइन',
  'Listerine': 'लिस्टरीन',
  'Oral-B': 'ओरल-बी',
  'Meswak': 'मेसवाक',
  'Ponds': 'पॉन्ड्स',
  'Fair & Lovely': 'फेयर एंड लवली',
  'Glow & Lovely': 'ग्लो एंड लवली',
  'Garnier': 'गार्नियर',
  'Vaseline': 'वैसलीन',
  'Boroplus': 'बोरोप्लस',
  'Boroline': 'बोरोलीन',
  'Lakme': 'लैक्मे',
  'Joy': 'जॉय',
  'Biotique': 'बायोटिक',
  'Wild Stone': 'वाइल्ड स्टोन',
  'Fogg': 'फॉग',
  'Axe': 'एक्स',
  'Nivea Men': 'नीविया मेन',
  'Engage': 'एंगेज',
  'Denver': 'डेनवर',
  'Park Avenue': 'पार्क एवेन्यू',
  'Yardley': 'यार्डली',
  'Set Wet': 'सेट वेट',
  'Gillette': 'जिलेट',
  'Whisper': 'व्हिस्पर',
  'Stayfree': 'स्टेफ्री',
  'Sofy': 'सोफी',
  'Pampers': 'पैम्पर्स',
  'Huggies': 'हगीज़',
  'MamyPoko': 'मैमीपोको',
  'Johnsons': 'जॉनसन्स',
  'Surf Excel': 'सर्फ एक्सेल',
  'Tide': 'टाइड',
  'Ariel': 'एरियल',
  'Rin': 'रिन',
  'Wheel': 'व्हील',
  'Ghadi': 'घड़ी',
  'Nirma': 'निरमा',
  'Comfort': 'कम्फर्ट',
  'Vim': 'विम',
  'Pril': 'प्रिल',
  'Exo': 'एक्सो',
  'Lizol': 'लाइज़ॉल',
  'Harpic': 'हार्पिक',
  'Colin': 'कॉलिन',
  'Domex': 'डोमेक्स',
  'Odonil': 'ओडोनिल',
  'Mangaldeep': 'मंगलदीप',
  'Cycle': 'साइकल',
  'Zed Black': 'ज़ेड ब्लैक',
  'Classmate': 'क्लासमेट',
  'Navneet': 'नवनीत',
  'Reynolds': 'रेनॉल्ड्स',
  'Cello': 'सेलो',
  'Parker': 'पार्कर',
  'Nataraj': 'नटराज',
  'Apsara': 'अप्सरा',
  'Camlin': 'कैमलिन',
  'Fevicol': 'फेविकॉल',
  'Duracell': 'ड्यूरासेल',
  'Eveready': 'एवरेडी',
  'Philips': 'फिलिप्स',
  'Syska': 'सिस्का',
  'Origami': 'ओरिगामी',
  'Scotch-Brite': 'स्कॉच-ब्राइट',
  'Freshwrapp': 'फ्रेशरैप',
  'HomeLite': 'होमलाइट',
  'Godrej No.1': 'गोदरेज नंबर 1',
  'Vi-John': 'वी-जॉन',
  'Supermax': 'सुपरमैक्स',
  'Wilkinson': 'विल्किंसन',
  'Bombay Shaving': 'बॉम्बे शेविंग',
  'Moksh': 'मोक्ष',
  'Pee Safe': 'पी सेफ',
  'Nua': 'नुआ',
  'Uttam': 'उत्तम',
  'Trust': 'ट्रस्ट',
  'Dhampure': 'धामपुर',
  'Vicks': 'विक्स',
  'Zandu': 'झंडू',
  'Moov': 'मूव',
  'Iodex': 'आयोडेक्स',
  'Band-Aid': 'बैंड-एड',
  'Savlon': 'सैवलॉन',
  'Electral': 'इलेक्ट्रल',
  'Eno': 'ईनो',
  'Pudin Hara': 'पुदीन हरा',
  'Pedigree': 'पेडिग्री',
  'Whiskas': 'व्हिस्कास',
  'Drools': 'ड्रूल्स',
  'Purepet': 'प्योरपेट',

  // Common grocery & product words
  'Sharbati': 'शरबती', 'Chakki': 'चक्की', 'Whole': 'साबुत', 'Wheat': 'गेहूं',
  'Atta': 'आटा', 'Multigrain': 'मल्टीग्रेन', 'Maida': 'मैदा', 'Besan': 'बेसन',
  'Suji': 'सूजी', 'Rava': 'रवा', 'Sooji': 'सूजी', 'Daliya': 'दलिया', 'Poha': 'पोहा',
  'Sattu': 'सत्तू', 'Flour': 'आटा', 'Ragi': 'रागी', 'Jowar': 'ज्वार', 'Bajra': 'बाजरा',
  'Makki': 'मक्की', 'Corn': 'मक्का', 'Rice': 'चावल', 'Basmati': 'बासमती', 'Sona': 'सोना',
  'Masoori': 'मसूरी', 'Kolam': 'कोलम', 'Idli': 'इडली', 'Brown': 'ब्राउन', 'Steam': 'स्टीम',
  'Tibar': 'तिबार', 'Dubar': 'दुबार', 'Rozana': 'रोज़ाना', 'Classic': 'क्लासिक',
  'Gold': 'गोल्ड', 'Super': 'सुपर', 'Premium': 'प्रीमियम', 'Royal': 'रॉयल',
  'Select': 'सेलेक्ट', 'Supreme': 'सुप्रीम', 'Toor': 'तूर', 'Arhar': 'अरहर', 'Dal': 'दाल',
  'Moong': 'मूंग', 'Masoor': 'मसूर', 'Urad': 'उड़द', 'Chana': 'चना', 'Kabuli': 'काबुली',
  'Kala': 'काला', 'Rajma': 'राजमा', 'Chitra': 'चित्रा', 'Red': 'लाल', 'Lobhia': 'लोबिया',
  'Matar': 'मटर', 'Soyabean': 'सोयाबीन', 'Chunks': 'चंक्स', 'Split': 'दली हुई', 'Mogar': 'मोगर',
  'Oil': 'तेल', 'Mustard': 'सरसों', 'Kachi': 'कच्ची', 'Ghani': 'घानी', 'Sunflower': 'सूरजमुखी',
  'Groundnut': 'मूंगफली', 'Rice Bran': 'राइस ब्रान', 'Refined': 'रिफाइंड', 'Ghee': 'घी',
  'Cow': 'गाय', 'Pure': 'शुद्ध', 'Desi': 'देसी', 'Vanaspati': 'वनस्पति', 'Coconut': 'नारियल',
  'Sesame': 'तिल', 'Olive': 'जैतून', 'Salt': 'नमक', 'Iodized': 'आयोडीनयुक्त',
  'Rock': 'सेंधा', 'Sendha': 'सेंधा', 'Black': 'काला', 'Sugar': 'चीनी', 'Crystal': 'दानेदार',
  'Sulphurless': 'सल्फर-मुक्त', 'Jaggery': 'गुड़', 'Gur': 'गुड़', 'Powder': 'पाउडर',
  'Bura': 'बूरा', 'Mishri': 'मिश्री', 'Jeera': 'जीरा', 'Cumin': 'जीरा', 'Coriander': 'धनिया',
  'Dhania': 'धनिया', 'Turmeric': 'हल्दी', 'Haldi': 'हल्दी', 'Chilli': 'मिर्च', 'Mirch': 'मिर्च',
  'Pepper': 'काली मिर्च', 'Cardamom': 'इलायची', 'Elaichi': 'इलायची', 'Cloves': 'लौंग',
  'Laung': 'लौंग', 'Cinnamon': 'दालचीनी', 'Dalchini': 'दालचीनी', 'Mustard Seeds': 'राई',
  'Rai': 'राई', 'Fenugreek': 'मेथी', 'Methi': 'मेथी', 'Fennel': 'सौंफ', 'Saunf': 'सौंफ',
  'Ajwain': 'अजवाइन', 'Hing': 'हींग', 'Asafoetida': 'हींग', 'Bay Leaf': 'तेजपत्ता',
  'Nutmeg': 'जायफल', 'Mace': 'जावित्री', 'Star Anise': 'चक्रफूल', 'Kalonji': 'कलौंजी',
  'Kesar': 'केसर', 'Saffron': 'केसर', 'Kasuri': 'कसूरी', 'Dry': 'सूखा', 'Masala': 'मसाला',
  'Garam': 'गरम', 'Kitchen King': 'किचन किंग', 'Chole': 'छोले', 'Pav Bhaji': 'पाव भाजी',
  'Sambar': 'सांभर', 'Rasam': 'रसम', 'Biryani': 'बिरयानी', 'Paneer': 'पनीर',
  'Chaat': 'चाट', 'Rajma Masala': 'राजमा मसाला', 'Sabzi': 'सब्ज़ी', 'Meat': 'मीट',
  'Chicken': 'चिकन', 'Fish': 'मछली', 'Egg': 'अंडा', 'Pani Puri': 'पानी पूरी',
  'Jaljeera': 'जलजीरा', 'Tandoori': 'तंदूरी', 'Kadai': 'कड़ाही', 'Shahi': 'शाही',
  'Kashmiri': 'कश्मीरी', 'Almonds': 'बादाम', 'Badam': 'बादाम', 'Cashews': 'काजू',
  'Kaju': 'काजू', 'Raisins': 'किशमिश', 'Kishmish': 'किशमिश', 'Pistachios': 'पिस्ता',
  'Pista': 'पिस्ता', 'Walnuts': 'अखरोट', 'Akhrot': 'अखरोट', 'Dates': 'खजूर',
  'Khajoor': 'खजूर', 'Makhana': 'मखाना', 'Figs': 'अंजीर', 'Anjeer': 'अंजीर',
  'Chia': 'चिया', 'Flax': 'अलसी', 'Pumpkin': 'कद्दू', 'Seeds': 'बीज', 'Peanuts': 'मूंगफली',
  'Tea': 'चाय', 'Chai': 'चाय', 'Leaf': 'पत्ती', 'Dust': 'डस्ट', 'Green': 'ग्रीन',
  'Lemon': 'नींबू', 'Ginger': 'अदरक', 'Tulsi': 'तुलसी', 'Coffee': 'कॉफ़ी',
  'Instant': 'इंस्टेंट', 'Filter': 'फ़िल्टर', 'Roast': 'रोस्ट', 'Milk': 'दूध',
  'Toned': 'टोंड', 'Full Cream': 'फुल क्रीम', 'Double Toned': 'डबल टोंड',
  'Curd': 'दही', 'Dahi': 'दही', 'Butter': 'मक्खन', 'Cheese': 'चीज़', 'Slices': 'स्लाइस',
  'Cubes': 'क्यूब्स', 'Buttermilk': 'छाछ', 'Chaas': 'छाछ', 'Lassi': 'लस्सी',
  'Cream': 'क्रीम', 'Biscuits': 'बिस्कुट', 'Cookies': 'कुकीज़', 'Glucose': 'ग्लूकोज़',
  'Marie': 'मैरी', 'Butter': 'बटर', 'Cream': 'क्रीम', 'Digestive': 'डाइजेस्टिव',
  'Chocolate': 'चॉकलेट', 'Bourbon': 'बोरबॉन', 'Krackjack': 'क्रैकजैक', 'Monaco': 'मोनाको',
  'Good Day': 'गुड डे', 'Hide & Seek': 'हाइड एंड सीक', 'Dark Fantasy': 'डार्क फैंटेसी',
  'Chips': 'चिप्स', 'Salted': 'सॉल्टेड', 'Cream & Onion': 'क्रीम एंड अनियन',
  'Tomato': 'टमाटर', 'Namkeen': 'नमकीन', 'Bhujia': 'भुजिया', 'Sev': 'सेव',
  'Mixture': 'मिक्सचर', 'Moong Dal': 'मूंग दाल', 'Aloo': 'आलू', 'Khatta Meetha': 'खट्टा मीठा',
  'Popcorn': 'पॉपकॉर्न', 'Soya': 'सोया', 'Sticks': 'स्टिक्स', 'Makhana': 'मखाना',
  'Bar': 'बार', 'Candy': 'कैंडी', 'Toffee': 'टॉफ़ी', 'Mint': 'मिंट', 'Wafer': 'वेफर',
  'Ladoo': 'लड्डू', 'Besan Ladoo': 'बेसन लड्डू', 'Soan Papdi': 'सोन पापड़ी',
  'Gulab Jamun': 'गुलाब जामुन', 'Rasgulla': 'रसगुल्ला', 'Kaju Katli': 'काजू कतली',
  'Barfi': 'बर्फी', 'Noodles': 'नूडल्स', 'Pasta': 'पास्ता', 'Vermicelli': 'सेवइयां',
  'Seviyan': 'सेवइयां', 'Anti-Dandruff': 'एंटी-डैंड्रफ',
  'Body Spray': 'बॉडी स्प्रे', 'No-Gas': 'नो-गैस', 'Roll-On': 'रोल-ऑन',
  'Pocket': 'पॉकेट', 'Spray': 'स्प्रे', 'Safety': 'सेफ्टी', 'Daylight': 'डेलाइट',
  'LED': 'एलईडी', 'Oats': 'ओट्स', 'Cornflakes': 'कॉर्नफ्लेक्स', 'Muesli': 'म्यूसली',
  'Upma': 'उपमा', 'Idli Mix': 'इडली मिक्स', 'Dosa Mix': 'डोसा मिक्स', 'Soup': 'सूप',
  'Gluco': 'ग्लूको', 'Parle-G': 'पार्ले-जी', 'Milk Bikis': 'मिल्क बिकिस',
  'Dairy Milk': 'डेयरी मिल्क', 'Silk': 'सिल्क', 'KitKat': 'किटकैट',
  'Mogra': 'मोगरा', 'Rose': 'गुलाब', 'Jasmine': 'चमेली', 'Sandalwood': 'चंदन',
  'Lavender': 'लैवेंडर', 'Loban': 'लोबान', 'Ganga Jal': 'गंगाजल',
  'Kalawa': 'कलावा', 'Hawan': 'हवन', 'Samagri': 'सामग्री',
  'Intense': 'इंटेंस', 'Sport': 'स्पोर्ट', 'Noir': 'नोयर', 'Musk': 'मस्क', 'Oud': 'ऊद',
  'Guard': 'गार्ड', 'Mach 3': 'मैक 3', 'Vector': 'वेक्टर', 'Presto': 'प्रेस्टो',
  'Ketchup': 'केचप', 'Sauce': 'सॉस', 'Soy': 'सोया', 'Chilli': 'चिली', 'Jam': 'जैम',
  'Mixed Fruit': 'मिक्स्ड फ्रूट', 'Pickle': 'अचार', 'Achar': 'अचार', 'Mango': 'आम',
  'Papad': 'पापड़', 'Mayonnaise': 'मेयोनीज़', 'Vinegar': 'सिरका', 'Honey': 'शहद',
  'Juice': 'जूस', 'Water': 'पानी', 'Drink': 'ड्रिंक', 'Energy': 'एनर्जी',
  'Orange': 'संतरा', 'Apple': 'सेब', 'Guava': 'अमरूद', 'Litchi': 'लीची',
  'Bread': 'ब्रेड', 'White': 'वाइट', 'Wheat': 'व्हीट', 'Rusk': 'रस्क', 'Cake': 'केक',
  'Pav': 'पाव', 'Bun': 'बन', 'Soap': 'साबुन', 'Body Wash': 'बॉडी वॉश', 'Handwash': 'हैंडवॉश',
  'Shampoo': 'शैम्पू', 'Conditioner': 'कंडीशनर', 'Hair Oil': 'हेयर ऑयल',
  'Toothpaste': 'टूथपेस्ट', 'Toothbrush': 'टूथब्रश', 'Mouthwash': 'माउथवॉश',
  'Face Wash': 'फेस वॉश', 'Moisturizer': 'मॉइस्चराइज़र', 'Lotion': 'लोशन',
  'Sunscreen': 'सनस्क्रीन', 'Lip Balm': 'लिप बाम', 'Deodorant': 'डियोडोरेंट',
  'Perfume': 'परफ्यूम', 'Talc': 'टैल्कम पाउडर', 'Powder': 'पाउडर',
  'Razor': 'रेज़र', 'Shaving': 'शेविंग', 'Foam': 'फोम', 'Gel': 'जेल',
  'Pads': 'पैड्स', 'Sanitary': 'सैनिटरी', 'Diapers': 'डायपर', 'Baby': 'बेबी',
  'Wipes': 'वाइप्स', 'Detergent': 'डिटर्जेंट', 'Liquid': 'लिक्विड', 'Bar': 'बार',
  'Dishwash': 'बर्तन धोने का', 'Floor': 'फ़र्श', 'Cleaner': 'क्लीनर', 'Toilet': 'टॉयलेट',
  'Glass': 'ग्लास', 'Freshener': 'फ्रेशनर', 'Agarbatti': 'अगरबत्ती', 'Dhoop': 'धूप',
  'Camphor': 'कपूर', 'Kapoor': 'कपूर', 'Diya': 'दीया', 'Cotton': 'रुई', 'Wicks': 'बाती',
  'Kumkum': 'कुमकुम', 'Chandan': 'चंदन', 'Notebook': 'कॉपी', 'Pen': 'पेन',
  'Pencil': 'पेंसिल', 'Eraser': 'रबर', 'Sharpener': 'शार्पनर', 'Scale': 'स्केल',
  'Glue': 'गोंद', 'Marker': 'मार्कर', 'Matchbox': 'माचिस', 'Foil': 'फ़ॉइल',
  'Tissue': 'टिश्यू', 'Garbage': 'कचरा', 'Bags': 'बैग', 'Battery': 'बैटरी',
  'Bulb': 'बल्ब', 'Scrubber': 'स्क्रबर', 'Candle': 'मोमबत्ती', 'Balm': 'बाम',
  'Bandage': 'पट्टी', 'Sanitizer': 'सैनिटाइज़र', 'ORS': 'ओआरएस', 'Antiseptic': 'एंटीसेप्टिक',
  'Dog': 'कुत्ते का', 'Cat': 'बिल्ली का', 'Adult': 'एडल्ट', 'Puppy': 'पपी', 'Kitten': 'किटन',
  'Pack': 'पैक', 'Bottle': 'बोतल', 'Jar': 'जार', 'Pouch': 'पाउच', 'Box': 'बॉक्स',
  'Tin': 'टिन', 'Tube': 'ट्यूब', 'pcs': 'पीस', 'Roll': 'रोल', 'Bag': 'बैग',
  'Original': 'ओरिजिनल', 'Masala': 'मसाला', 'Classic': 'क्लासिक', 'Family': 'फ़ैमिली',
  'Strong': 'स्ट्रॉन्ग', 'Fresh': 'फ्रेश', 'Cool': 'कूल', 'Herbal': 'हर्बल',
  'Extra': 'एक्स्ट्रा', 'Light': 'लाइट', 'Rich': 'रिच', 'Special': 'स्पेशल',
  'Combo': 'कॉम्बो', 'Mini': 'मिनी', 'Large': 'लार्ज', 'Medium': 'मीडियम',
  'Small': 'स्मॉल', 'Regular': 'रेगुलर', 'Ultra': 'अल्ट्रा', 'Soft': 'सॉफ्ट',
  'Hard': 'हार्ड', 'Spicy': 'तीखा', 'Sweet': 'मीठा', 'Crispy': 'क्रिस्पी'
};

const UNIT_HI = {
  kg: 'किलो',
  g: 'ग्राम',
  L: 'लीटर',
  ml: 'मिली',
  pcs: 'पीस',
  pkt: 'पैक',
  roll: 'रोल',
  pair: 'जोड़ी'
};

function toHindiName(enName) {
  let out = enName;
  // Replace longest keys first so multi-word brands/terms translate cleanly
  const keys = Object.keys(HI_DICT).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    out = out.replace(re, HI_DICT[k]);
  }
  out = out.replace(/(\d+(?:\.\d+)?)\s*(kg|g|L|ml|pcs|pkt|roll|pair)\b/gi, (_, n, u) => {
    const key = u.toLowerCase() === 'l' ? 'L' : u.toLowerCase();
    return `${n} ${UNIT_HI[key] || u}`;
  });
  return out.replace(/\s+/g, ' ').trim();
}

const CATEGORIES = [
  { key: 'Atta & Flours', hi: 'आटा और बेसन', min: 80, icon: '🌾', shelf: 150, perish: false, reorder: 10 },
  { key: 'Rice & Poha', hi: 'चावल और पोहा', min: 70, icon: '🍚', shelf: 300, perish: false, reorder: 10 },
  { key: 'Pulses & Dal', hi: 'दालें और राजमा', min: 70, icon: '🫘', shelf: 270, perish: false, reorder: 10 },
  { key: 'Cooking Oils & Ghee', hi: 'तेल और घी', min: 70, icon: '🫗', shelf: 270, perish: false, reorder: 10 },
  { key: 'Salt, Sugar & Jaggery', hi: 'नमक, चीनी और गुड़', min: 25, icon: '🧂', shelf: 540, perish: false, reorder: 15 },
  { key: 'Whole Spices', hi: 'खड़े मसाले', min: 80, icon: '🌿', shelf: 365, perish: false, reorder: 8 },
  { key: 'Ground Masala & Blends', hi: 'पिसे मसाले', min: 120, icon: '🌶️', shelf: 300, perish: false, reorder: 12 },
  { key: 'Dry Fruits & Seeds', hi: 'सूखे मेवे और बीज', min: 50, icon: '🥜', shelf: 240, perish: false, reorder: 8 },
  { key: 'Tea & Coffee', hi: 'चाय और कॉफ़ी', min: 50, icon: '☕', shelf: 365, perish: false, reorder: 10 },
  { key: 'Dairy & Paneer', hi: 'दूध, दही और पनीर', min: 50, icon: '🥛', shelf: 7, perish: true, reorder: 12 },
  { key: 'Biscuits & Cookies', hi: 'बिस्कुट और कुकीज़', min: 150, icon: '🍪', shelf: 180, perish: false, reorder: 18 },
  { key: 'Chips & Namkeen', hi: 'चिप्स और नमकीन', min: 150, icon: '🥨', shelf: 120, perish: false, reorder: 15 },
  { key: 'Chocolates & Candy', hi: 'चॉकलेट और कैंडी', min: 100, icon: '🍫', shelf: 240, perish: false, reorder: 18 },
  { key: 'Sweets & Mithai', hi: 'मिठाई और सोनपापड़ी', min: 40, icon: '🍬', shelf: 45, perish: true, reorder: 8 },
  { key: 'Noodles, Oats & Ready Mix', hi: 'नूडल्स, ओट्स और मिक्स', min: 80, icon: '🍜', shelf: 240, perish: false, reorder: 15 },
  { key: 'Sauces, Jam & Pickles', hi: 'सॉस, जैम, अचार और पापड़', min: 80, icon: '🥫', shelf: 270, perish: false, reorder: 10 },
  { key: 'Cold Drinks & Juices', hi: 'कोल्ड ड्रिंक, जूस और पानी', min: 100, icon: '🥤', shelf: 180, perish: false, reorder: 18 },
  { key: 'Bakery & Bread', hi: 'ब्रेड, रस्क और केक', min: 30, icon: '🍞', shelf: 6, perish: true, reorder: 10 },
  { key: 'Soap & Body Wash', hi: 'साबुन और हैंडवॉश', min: 70, icon: '🧼', shelf: 730, perish: false, reorder: 15 },
  { key: 'Shampoo & Hair Oil', hi: 'शैम्पू और हेयर ऑयल', min: 80, icon: '🧴', shelf: 730, perish: false, reorder: 12 },
  { key: 'Oral Care', hi: 'टूथपेस्ट और ब्रश', min: 40, icon: '🪥', shelf: 730, perish: false, reorder: 12 },
  { key: 'Skin Care & Creams', hi: 'स्किन केयर और क्रीम', min: 60, icon: '✨', shelf: 730, perish: false, reorder: 8 },
  { key: 'Perfumes & Deodorants', hi: 'डियो और परफ्यूम', min: 80, icon: '💨', shelf: 900, perish: false, reorder: 6 },
  { key: 'Shaving & Grooming', hi: 'शेविंग और ग्रूमिंग', min: 40, icon: '🪒', shelf: 900, perish: false, reorder: 8 },
  { key: 'Hygiene & Baby Care', hi: 'हाइजीन और बेबी केयर', min: 60, icon: '👶', shelf: 730, perish: false, reorder: 10 },
  { key: 'Detergents & Cleaners', hi: 'डिटर्जेंट और क्लीनर', min: 100, icon: '🧹', shelf: 730, perish: false, reorder: 14 },
  { key: 'Pooja Items', hi: 'पूजा सामग्री', min: 50, icon: '🪔', shelf: 540, perish: false, reorder: 12 },
  { key: 'Stationery & School', hi: 'स्टेशनरी और स्कूल', min: 50, icon: '✏️', shelf: 1095, perish: false, reorder: 12 },
  { key: 'Kitchen & Utility', hi: 'रसोई और यूटिलिटी', min: 60, icon: '🔋', shelf: 900, perish: false, reorder: 12 },
  { key: 'OTC & First Aid', hi: 'प्राथमिक उपचार और ओआरएस', min: 30, icon: '🩹', shelf: 540, perish: false, reorder: 10 },
  { key: 'Pet Food', hi: 'पालतू पशु आहार', min: 20, icon: '🐾', shelf: 365, perish: false, reorder: 6 }
];

const CAT_PREFIX = {
  'Atta & Flours': 'att',
  'Rice & Poha': 'ric',
  'Pulses & Dal': 'dal',
  'Cooking Oils & Ghee': 'oil',
  'Salt, Sugar & Jaggery': 'ssj',
  'Whole Spices': 'wsp',
  'Ground Masala & Blends': 'mas',
  'Dry Fruits & Seeds': 'dry',
  'Tea & Coffee': 'tea',
  'Dairy & Paneer': 'dai',
  'Biscuits & Cookies': 'bsk',
  'Chips & Namkeen': 'snk',
  'Chocolates & Candy': 'cho',
  'Sweets & Mithai': 'swt',
  'Noodles, Oats & Ready Mix': 'ndm',
  'Sauces, Jam & Pickles': 'sau',
  'Cold Drinks & Juices': 'bev',
  'Bakery & Bread': 'bak',
  'Soap & Body Wash': 'sop',
  'Shampoo & Hair Oil': 'hai',
  'Oral Care': 'orl',
  'Skin Care & Creams': 'skn',
  'Perfumes & Deodorants': 'deo',
  'Shaving & Grooming': 'shv',
  'Hygiene & Baby Care': 'bab',
  'Detergents & Cleaners': 'cln',
  'Pooja Items': 'poj',
  'Stationery & School': 'stn',
  'Kitchen & Utility': 'utl',
  'OTC & First Aid': 'otc',
  'Pet Food': 'pet'
};

// Compact recipe blueprints per category:
// [subcategory, brands[], lines[[variant, unit, basePricePerPackRatio, packSpecs[[sizeLabel, price]], extraAliases[], shelfOverride?, perishOverride?]]]
const RECIPES = {
  'Atta & Flours': [
    ['Wheat Atta', ['Aashirvaad', 'Pillsbury', 'Fortune', 'Rajdhani', 'Patanjali', 'Shakti Bhog'],
      [
        ['Chakki Fresh Atta', 'bag', [['1kg', 56], ['5kg', 255], ['10kg', 485]], ['atta', 'आटा', 'gehu atta', 'wheat flour']],
        ['Sharbati Atta', 'bag', [['5kg', 325], ['10kg', 620]], ['sharbati atta', 'आटा']],
        ['Multigrain Atta', 'bag', [['1kg', 78], ['5kg', 345]], ['multigrain atta', 'आटा']]
      ]
    ],
    ['Maida & Suji', ['Fortune', 'Rajdhani', 'Tata Sampann', 'Patanjali', '24 Mantra'],
      [
        ['Fine Maida', 'pkt', [['500g', 34], ['1kg', 64]], ['maida', 'मैदा', 'maide']],
        ['Bombay Rava Suji', 'pkt', [['500g', 38], ['1kg', 72]], ['suji', 'सूजी', 'rava', 'sooji']],
        ['Roasted Daliya', 'pkt', [['500g', 45]], ['daliya', 'दलिया']]
      ]
    ],
    ['Besan & Millet Flours', ['Fortune', 'Tata Sampann', 'Rajdhani', '24 Mantra', 'Organic Tattva'],
      [
        ['Chana Besan', 'pkt', [['500g', 62], ['1kg', 118]], ['besan', 'बेसन', 'gram flour']],
        ['Ragi Flour', 'pkt', [['500g', 65]], ['ragi atta', 'रागी आटा']],
        ['Jowar Flour', 'pkt', [['500g', 58]], ['jowar atta', 'ज्वार आटा']],
        ['Bajra Flour', 'pkt', [['500g', 52]], ['bajra atta', 'बाजरा आटा']],
        ['Makki Atta', 'pkt', [['500g', 55]], ['makki atta', 'मक्की आटा']]
      ]
    ]
  ],
  'Rice & Poha': [
    ['Basmati Rice', ['India Gate', 'Daawat', 'Kohinoor', 'Lal Qilla', 'Fortune'],
      [
        ['Classic Basmati Rice', 'bag', [['1kg', 155], ['5kg', 735]], ['basmati chawal', 'चावल', 'chawal', 'basmati rice']],
        ['Rozana Basmati Rice', 'bag', [['1kg', 105], ['5kg', 495]], ['rozana chawal', 'चावल', 'rice']],
        ['Tibar Basmati Rice', 'bag', [['1kg', 128], ['5kg', 595]], ['tibar chawal', 'चावल']],
        ['Dubar Basmati Rice', 'bag', [['1kg', 115]], ['dubar chawal', 'चावल']],
        ['Biryani Special Basmati', 'bag', [['1kg', 175]], ['biryani chawal', 'चावल']]
      ]
    ],
    ['Everyday & Regional Rice', ['India Gate', 'Daawat', '24 Mantra', 'Tata Sampann', 'Organic Tattva'],
      [
        ['Sona Masoori Rice', 'bag', [['1kg', 78], ['5kg', 375]], ['sona masoori', 'chawal', 'चावल']],
        ['Kolam Steam Rice', 'bag', [['1kg', 84], ['5kg', 395]], ['kolam chawal', 'चावल']],
        ['Idli Rice', 'pkt', [['1kg', 76]], ['idli chawal', 'चावल']],
        ['Brown Basmati Rice', 'pkt', [['1kg', 165]], ['brown rice', 'ब्राउन चावल']]
      ]
    ],
    ['Poha & Puffed Rice', ['Rajdhani', 'Tata Sampann', 'Fortune', 'Patanjali', 'Natureland'],
      [
        ['Thick Poha', 'pkt', [['500g', 46], ['1kg', 86]], ['poha', 'पोहा', 'chivda']],
        ['Thin Poha', 'pkt', [['500g', 48]], ['thin poha', 'पतला पोहा']],
        ['Kurmura Mamra', 'pkt', [['250g', 32]], ['mamra', 'मुरमुरा', 'kurmura']]
      ]
    ]
  ],
  'Pulses & Dal': [
    ['Toor & Moong Dal', ['Tata Sampann', 'Fortune', 'Rajdhani', '24 Mantra', 'Organic Tattva'],
      [
        ['Unpolished Toor Arhar Dal', 'pkt', [['500g', 96], ['1kg', 186]], ['toor dal', 'arhar dal', 'दाल', 'dal', 'daal']],
        ['Yellow Moong Dal', 'pkt', [['500g', 84], ['1kg', 162]], ['moong dal', 'मूंग दाल', 'daal']],
        ['Green Moong Split', 'pkt', [['500g', 82]], ['chilka moong', 'हरी मूंग']],
        ['Green Moong Whole', 'pkt', [['500g', 86]], ['sabut moong', 'साबुत मूंग']]
      ]
    ],
    ['Masoor & Urad Dal', ['Tata Sampann', 'Rajdhani', 'Natureland', '24 Mantra', 'Organic Tattva'],
      [
        ['Red Masoor Dal', 'pkt', [['500g', 74], ['1kg', 142]], ['masoor dal', 'मसूर दाल']],
        ['Masoor Whole', 'pkt', [['500g', 76]], ['kali masoor', 'साबुत मसूर']],
        ['White Urad Gota', 'pkt', [['500g', 94], ['1kg', 182]], ['urad dal', 'उड़द दाल']],
        ['Black Urad Split', 'pkt', [['500g', 92]], ['kali urad', 'काली उड़द']]
      ]
    ],
    ['Chana, Rajma & Soya', ['Tata Sampann', 'Rajdhani', 'Fortune', '24 Mantra', 'Natureland'],
      [
        ['Chana Dal', 'pkt', [['500g', 62], ['1kg', 118]], ['chana dal', 'चना दाल']],
        ['Kabuli Chana', 'pkt', [['500g', 98], ['1kg', 188]], ['kabuli chana', 'काबुली चना', 'chole']],
        ['Kala Chana', 'pkt', [['500g', 68]], ['kala chana', 'काला चना']],
        ['Jammu Red Rajma', 'pkt', [['500g', 98], ['1kg', 188]], ['rajma', 'राजमा']],
        ['Chitra Rajma', 'pkt', [['500g', 92]], ['chitra rajma', 'राजमा']],
        ['Nutrela Soya Chunks', 'pkt', [['200g', 45]], ['soya chunks', 'सोयाबीन बरी']]
      ]
    ]
  ],
  'Cooking Oils & Ghee': [
    ['Refined Cooking Oils', ['Fortune', 'Saffola', 'Dhara', 'Sundrop', 'Emami'],
      [
        ['Sunflower Oil', 'pouch', [['500ml', 78], ['1L', 148], ['5L', 735]], ['sunflower oil', 'तेल', 'tel', 'cooking oil']],
        ['Soyabean Refined Oil', 'pouch', [['1L', 138], ['5L', 680]], ['soyabean oil', 'तेल', 'tel']],
        ['Rice Bran Oil', 'pouch', [['1L', 162], ['5L', 795]], ['rice bran oil', 'तेल']],
        ['Groundnut Oil', 'bottle', [['1L', 215], ['5L', 1050]], ['moongfali tel', 'मूंगफली तेल']],
        ['Gold Blended Active Oil', 'pouch', [['1L', 182]], ['saffola oil', 'तेल']]
      ]
    ],
    ['Mustard & Specialty Oils', ['Fortune', 'Dhara', 'Emami', 'Patanjali', '24 Mantra'],
      [
        ['Kachi Ghani Mustard Oil', 'bottle', [['500ml', 95], ['1L', 178], ['2L', 352]], ['sarso tel', 'सरसों तेल', 'mustard oil']],
        ['Sesame Til Oil', 'bottle', [['200ml', 110], ['500ml', 245]], ['til tel', 'तिल का तेल']],
        ['Pure Virgin Coconut Oil (Cooking)', 'jar', [['500ml', 235]], ['coconut oil', 'नारियल तेल']]
      ]
    ],
    ['Desi Ghee & Vanaspati', ['Amul', 'Mother Dairy', 'Gowardhan', 'Patanjali', 'Parag', 'Dalda'],
      [
        ['Pure Cow Ghee', 'jar', [['200ml', 155], ['500ml', 355], ['1L', 685]], ['ghee', 'घी', 'cow ghee', 'desi ghee']],
        ['Desi Ghee Pouch', 'pouch', [['500ml', 340], ['1L', 665]], ['ghee', 'घी']],
        ['Classic Vanaspati', 'pouch', [['500ml', 82]], ['vanaspati', 'डालडा']]
      ]
    ]
  ],
  'Salt, Sugar & Jaggery': [
    ['Salt', ['Tata', 'Catch', 'Aashirvaad', 'Patanjali', 'Saffola'],
      [
        ['Iodized Crystal Salt', 'pkt', [['1kg', 28]], ['namak', 'नमक', 'salt', 'tata salt']],
        ['Lite Low Sodium Salt', 'pkt', [['1kg', 48]], ['lite salt', 'नमक']],
        ['Sendha Rock Salt', 'pkt', [['500g', 45], ['1kg', 78]], ['sendha namak', 'सेंधा नमक']],
        ['Black Salt Kala Namak', 'pkt', [['200g', 28]], ['kala namak', 'काला नमक']]
      ]
    ],
    ['Sugar & Jaggery', ['Uttam', 'Trust', '24 Mantra', 'Organic Tattva', 'Dhampure'],
      [
        ['Sulphurless Refined Sugar', 'pkt', [['1kg', 54], ['5kg', 260]], ['chini', 'चीनी', 'cheeni', 'shakkar', 'sugar']],
        ['Brown Sugar', 'pkt', [['500g', 65]], ['brown sugar', 'ब्राउन शुगर']],
        ['Desi Organic Jaggery Cube', 'pkt', [['500g', 62], ['1kg', 115]], ['gud', 'गुड़', 'jaggery']],
        ['Jaggery Powder', 'pkt', [['500g', 68]], ['shakkar', 'शक्कर', 'gud powder']],
        ['Dhaga Mishri', 'pkt', [['400g', 58]], ['mishri', 'मिश्री']]
      ]
    ]
  ],
  'Whole Spices': [
    ['Everyday Seeds & Pods', ['Everest', 'Catch', 'MDH', 'Tata Sampann', 'Ramdev', 'Patanjali'],
      [
        ['Whole Cumin Jeera', 'pkt', [['100g', 68], ['200g', 132]], ['jeera', 'जीरा', 'cumin']],
        ['Black Pepper Sabut Kali Mirch', 'pkt', [['50g', 68], ['100g', 132]], ['kali mirch', 'काली मिर्च']],
        ['Green Cardamom Hari Elaichi', 'pkt', [['25g', 85], ['50g', 165]], ['elaichi', 'इलायची']],
        ['Whole Cloves Laung', 'pkt', [['25g', 48], ['50g', 92]], ['laung', 'लौंग']],
        ['Cinnamon Sticks Dalchini', 'pkt', [['50g', 46]], ['dalchini', 'दालचीनी']],
        ['Coriander Whole Dhania', 'pkt', [['200g', 64]], ['sabut dhania', 'साबुत धनिया']],
        ['Fennel Seeds Saunf', 'pkt', [['100g', 48]], ['saunf', 'सौंफ']],
        ['Carom Seeds Ajwain', 'pkt', [['100g', 52]], ['ajwain', 'अजवाइन']],
        ['Fenugreek Seeds Methi Dana', 'pkt', [['100g', 32]], ['methi dana', 'मेथी दाना']]
      ]
    ],
    ['Aromatics & Tadka Spices', ['Everest', 'Catch', 'MDH', 'Badshah', 'Ramdev'],
      [
        ['Small Mustard Rai', 'pkt', [['100g', 34]], ['rai', 'राई', 'sarso']],
        ['Kalonji Nigella Seeds', 'pkt', [['100g', 48]], ['kalonji', 'कलौंजी']],
        ['Dry Bay Leaf Tejpatta', 'pkt', [['50g', 28]], ['tejpatta', 'तेजपत्ता']],
        ['Black Cardamom Badi Elaichi', 'pkt', [['50g', 95]], ['badi elaichi', 'बड़ी इलायची']],
        ['Whole Dry Red Chilli', 'pkt', [['100g', 56]], ['sabut mirch', 'साबुत लाल मिर्च']],
        ['Compounded Hing', 'jar', [['50g', 98]], ['hing', 'हींग']]
      ]
    ]
  ],
  'Ground Masala & Blends': [
    ['Basic Ground Spices', ['Everest', 'MDH', 'Catch', 'Tata Sampann', 'Badshah', 'Ramdev'],
      [
        ['Haldi Turmeric Powder', 'pkt', [['100g', 42], ['200g', 78]], ['haldi', 'हल्दी', 'turmeric']],
        ['Tikhalal Red Chilli Powder', 'pkt', [['100g', 52], ['200g', 98]], ['lal mirch', 'लाल मिर्च', 'chilli powder']],
        ['Kashmiri Lal Mirch Powder', 'pkt', [['100g', 72]], ['kashmiri mirch', 'कश्मीरी मिर्च']],
        ['Dhania Coriander Powder', 'pkt', [['100g', 38], ['200g', 72]], ['dhania powder', 'धनिया पाउडर']],
        ['Roasted Jeera Powder', 'pkt', [['100g', 75]], ['jeera powder', 'जीरा पाउडर']],
        ['Black Pepper Powder', 'pkt', [['50g', 74]], ['kali mirch powder', 'काली मिर्च पाउडर']],
        ['Dry Ginger Sonth Powder', 'pkt', [['50g', 48]], ['sonth', 'सोंठ']],
        ['Amchur Dry Mango Powder', 'pkt', [['100g', 56]], ['amchur', 'अमचूर']]
      ]
    ],
    ['Signature Blended Masalas', ['MDH', 'Everest', 'Catch', 'Badshah', 'Suhana', 'Eastern', 'Tata Sampann'],
      [
        ['Garam Masala', 'pkt', [['50g', 48], ['100g', 92]], ['garam masala', 'गरम मसाला']],
        ['Kitchen King Masala', 'pkt', [['50g', 44], ['100g', 84]], ['kitchen king', 'किचन किंग']],
        ['Chana Chole Masala', 'pkt', [['50g', 42], ['100g', 78]], ['chole masala', 'छोले मसाला']],
        ['Pav Bhaji Masala', 'pkt', [['50g', 44], ['100g', 82]], ['pav bhaji masala', 'पाव भाजी मसाला']],
        ['Sambar Masala', 'pkt', [['50g', 42], ['100g', 78]], ['sambar masala', 'सांभर मसाला']],
        ['Shahi Paneer Masala', 'pkt', [['50g', 48]], ['paneer masala', 'पनीर मसाला']],
        ['Biryani Pulav Masala', 'pkt', [['50g', 52]], ['biryani masala', 'बिरयानी मसाला']],
        ['Chaat Masala', 'pkt', [['50g', 38], ['100g', 72]], ['chaat masala', 'चाट मसाला']],
        ['Sabji Masala', 'pkt', [['100g', 64]], ['sabji masala', 'सब्ज़ी मसाला']],
        ['Kasuri Methi', 'pkt', [['25g', 26], ['50g', 48]], ['kasuri methi', 'कसूरी मेथी']]
      ]
    ]
  ],
  'Dry Fruits & Seeds': [
    ['Nuts & Raisins', ['Happilo', 'Nutraj', 'Farmley', 'Tata Sampann', 'Tulsi'],
      [
        ['California Almonds Badam', 'pkt', [['100g', 135], ['250g', 295], ['500g', 565]], ['badam', 'बादाम', 'almonds']],
        ['Whole W320 Cashews Kaju', 'pkt', [['100g', 145], ['250g', 325], ['500g', 625]], ['kaju', 'काजू', 'cashews']],
        ['Green Kishmish Raisins', 'pkt', [['100g', 65], ['250g', 145]], ['kishmish', 'किशमिश', 'raisins']],
        ['Roasted Salted Pistachios Pista', 'pkt', [['100g', 165], ['250g', 385]], ['pista', 'पिस्ता']],
        ['Walnut Kernels Akhrot', 'pkt', [['100g', 155]], ['akhrot', 'अखरोट']]
      ]
    ],
    ['Dates, Makhana & Seeds', ['Happilo', 'Farmley', 'Nutraj', '24 Mantra', 'Tulsi'],
      [
        ['Kimia Soft Dates Khajoor', 'box', [['250g', 125], ['500g', 225]], ['khajoor', 'खजूर', 'dates']],
        ['Phool Makhana Lotus Seeds', 'pkt', [['100g', 115]], ['makhana', 'मखाना']],
        ['Chia Seeds', 'pkt', [['200g', 145]], ['chia seeds', 'चिया बीज']],
        ['Roasted Flax Seeds Alsi', 'pkt', [['200g', 95]], ['alsi', 'अलसी']],
        ['Pumpkin Seeds', 'pkt', [['200g', 165]], ['pumpkin seeds', 'कद्दू के बीज']]
      ]
    ]
  ],
  'Tea & Coffee': [
    ['CTC & Leaf Tea', ['Red Label', 'Tata Tea', 'Taj Mahal', 'Wagh Bakri', 'Society', 'Girnar'],
      [
        ['Gold Leaf Tea', 'pkt', [['100g', 68], ['250g', 158], ['500g', 305]], ['chai patti', 'चाय पत्ती', 'tea', 'chai']],
        ['Premium Dust Tea', 'pkt', [['250g', 135], ['500g', 260]], ['chai', 'चाय']],
        ['Natural Care Herbal Tea', 'pkt', [['250g', 165]], ['chai', 'चाय']]
      ]
    ],
    ['Green Tea & Coffee', ['Tetley', 'Nescafe', 'Bru', 'Continental', 'Tata'],
      [
        ['Lemon Honey Green Tea Bags', 'box', [['25 pcs', 165]], ['green tea', 'ग्रीन टी']],
        ['Classic Instant Coffee', 'jar', [['45g', 175], ['90g', 330]], ['coffee', 'कॉफ़ी']],
        ['Gold Freeze Dried Coffee', 'jar', [['50g', 285]], ['coffee', 'कॉफ़ी']],
        ['Coffee 2 Rupee Sachet Pack', 'pkt', [['20 pcs', 40]], ['coffee pouch', 'कॉफ़ी पाउच']],
        ['Filter Coffee Powder', 'pkt', [['200g', 135]], ['filter coffee', 'फ़िल्टर कॉफ़ी']]
      ]
    ]
  ],
  'Dairy & Paneer': [
    ['Milk & Curd', ['Amul', 'Mother Dairy', 'Gokul', 'Nandini', 'Parag'],
      [
        ['Taaza Toned Milk', 'pouch', [['500ml', 28], ['1L', 54]], ['dudh', 'दूध', 'doodh', 'milk']],
        ['Gold Full Cream Milk', 'pouch', [['500ml', 34], ['1L', 66]], ['full cream milk', 'दूध']],
        ['Masti Fresh Curd Dahi', 'jar', [['200g', 24], ['400g', 44]], ['dahi', 'दही', 'curd']],
        ['Spiced Chaas Buttermilk', 'pkt', [['200ml', 15]], ['chaas', 'छाछ']]
      ]
    ],
    ['Paneer, Butter & Cheese', ['Amul', 'Mother Dairy', 'Gowardhan', 'Britannia', 'Parag'],
      [
        ['Fresh Malai Paneer', 'pkt', [['200g', 92], ['500g', 215]], ['paneer', 'पनीर'], 14, true],
        ['Pasteurised Salted Butter', 'box', [['100g', 58], ['500g', 275]], ['butter', 'मक्खन', 'makkhan'], 90, true],
        ['Processed Cheese Slices', 'pkt', [['200g', 145]], ['cheese slice', 'चीज़ स्लाइस'], 120, true],
        ['Cheese Cubes', 'box', [['200g', 135]], ['cheese cube', 'चीज़ क्यूब'], 120, true],
        ['Sweet Lassi Tetra Pack', 'pkt', [['200ml', 25]], ['lassi', 'लस्सी'], 30, true]
      ]
    ]
  ],
  'Biscuits & Cookies': [
    ['Glucose & Parle-G Biscuits', ['Parle'],
      [
        ['Parle-G Original Gluco Biscuits', 'pkt', [['50g', 5], ['100g', 10], ['250g', 25], ['500g', 55], ['800g', 85]], ['parle g', 'parleg', 'gluco biscuit', 'बिस्कुट']],
        ['Parle-G Gold Rich Gluco Biscuits', 'pkt', [['100g', 15], ['250g', 35], ['600g', 80]], ['parle g gold', 'parleg', 'बिस्कुट']],
        ['Monaco Classic Salted Crackers', 'pkt', [['63g', 10], ['200g', 35], ['400g', 68]], ['monaco', 'namkeen biscuit']],
        ['Krackjack Sweet & Salty Biscuits', 'pkt', [['63g', 10], ['200g', 35], ['400g', 68]], ['krackjack', 'बिस्कुट']],
        ['Hide & Seek Chocolate Chip Cookies', 'pkt', [['33g', 10], ['100g', 30], ['200g', 55]], ['hide and seek', 'choco cookies']],
        ['20-20 Cashew Butter Cookies', 'pkt', [['38g', 5], ['80g', 10], ['200g', 30]], ['20-20 biscuit', 'butter cookies']],
        ['Parle Marie Light Biscuits', 'pkt', [['75g', 10], ['250g', 32]], ['marie biscuit', 'बिस्कुट']],
        ['Top Crisp Salted Crackers', 'pkt', [['100g', 20], ['200g', 38]], ['top biscuit', 'बिस्कुट']]
      ]
    ],
    ['Marie, Milk & Good Day Cookies', ['Britannia'],
      [
        ['Marie Gold Classic Biscuits', 'pkt', [['75g', 10], ['250g', 35], ['400g', 58]], ['marie gold', 'marie biscuit', 'बिस्कुट']],
        ['Milk Bikis Classic Biscuits', 'pkt', [['75g', 10], ['200g', 30], ['400g', 60]], ['milk bikis', 'milk biscuit']],
        ['Good Day Cashew Cookies', 'pkt', [['60g', 10], ['200g', 40], ['600g', 120]], ['good day', 'kaju biscuit', 'कुकीज़']],
        ['Good Day Butter Cookies', 'pkt', [['60g', 10], ['200g', 38], ['600g', 110]], ['good day butter', 'बिस्कुट']],
        ['Good Day Pista Badam Cookies', 'pkt', [['75g', 20], ['200g', 50]], ['good day pista', 'कुकीज़']],
        ['Bourbon Chocolate Cream', 'pkt', [['60g', 15], ['150g', 35], ['300g', 68]], ['bourbon', 'क्रीम बिस्कुट']],
        ['50-50 Maska Chaska Crackers', 'pkt', [['45g', 10], ['105g', 25]], ['50-50', 'maska chaska', 'बिस्कुट']],
        ['NutriChoice High Fibre Digestive', 'pkt', [['100g', 22], ['200g', 45], ['400g', 88]], ['digestive biscuit', 'बिस्कुट']],
        ['Little Hearts Sugar Glazed', 'pkt', [['34g', 10], ['75g', 25]], ['little hearts', 'बिस्कुट']]
      ]
    ],
    ['Cream, Choco & Digestive Cookies', ['Sunfeast', 'Oreo', 'McVities', 'Unibic', 'Dukes', 'Cremica', 'Patanjali'],
      [
        ['Dark Fantasy Choco Fills', 'pkt', [['75g', 35], ['150g', 65], ['300g', 125]], ['dark fantasy', 'choco biscuit']],
        ['Moms Magic Cashew Almond Cookies', 'pkt', [['60g', 10], ['200g', 38]], ['moms magic', 'कुकीज़']],
        ['Bounce Tangy Orange Cream', 'pkt', [['55g', 10], ['150g', 30]], ['bounce cream', 'क्रीम बिस्कुट']],
        ['Vanilla Sandwich Cream Biscuits', 'pkt', [['50g', 10], ['120g', 30]], ['cream biscuit', 'क्रीम बिस्कुट']],
        ['Chocolate Sandwich Cream', 'pkt', [['50g', 12], ['120g', 32], ['240g', 60]], ['oreo', 'ओरियो', 'cream biscuit']],
        ['Strawberry Cream Biscuits', 'pkt', [['50g', 10], ['120g', 30]], ['strawberry biscuit', 'क्रीम बिस्कुट']],
        ['Oats & Honey Digestive', 'pkt', [['100g', 25], ['250g', 55]], ['digestive', 'ओट्स बिस्कुट']],
        ['Jeera Classic Crackers', 'pkt', [['100g', 22], ['200g', 42]], ['jeera biscuit', 'जीरा बिस्कुट']],
        ['Marie Light Wheat Biscuits', 'pkt', [['75g', 10], ['250g', 34]], ['marie biscuit', 'बिस्कुट']],
        ['Butter Jeera Bake Cookies', 'pkt', [['150g', 35], ['300g', 65]], ['jeera cookies', 'बिस्कुट']]
      ]
    ]
  ],
  'Chips & Namkeen': [
    ['Potato Chips & Puffs', ['Lays', 'Bingo', 'Uncle Chipps', 'Balaji', 'Yellow Diamond', 'Pringles', 'Too Yumm'],
      [
        ['Classic Salted Potato Chips', 'pkt', [['24g', 10], ['50g', 20], ['90g', 50]], ['chips', 'चिप्स', 'aloo chips']],
        ['Magic Masala Chips', 'pkt', [['24g', 10], ['50g', 20], ['90g', 50]], ['masala chips', 'चिप्स']],
        ['Cream & Onion Chips', 'pkt', [['24g', 10], ['50g', 20], ['90g', 50]], ['green lays', 'चिप्स']],
        ['Spicy Tangy Tomato Chips', 'pkt', [['24g', 10], ['50g', 20]], ['tomato chips', 'चिप्स']]
      ]
    ],
    ['Extruded Snacks & Popcorn', ['Kurkure', 'Bingo', 'Act II', 'Haldiram', 'Balaji', 'Too Yumm'],
      [
        ['Masala Munch Puff Sticks', 'pkt', [['40g', 10], ['82g', 20]], ['kurkure', 'कुरकुरे']],
        ['Mad Angles Achaari Masti', 'pkt', [['36g', 10], ['72g', 20]], ['bingo', 'चिप्स']],
        ['Golden Sizzle Butter Popcorn', 'pkt', [['30g', 10], ['90g', 35]], ['popcorn', 'पॉपकॉर्न']]
      ]
    ],
    ['Traditional Indian Namkeen', ['Haldiram', 'Bikaji', 'Bikano', 'Balaji', 'Patanjali'],
      [
        ['Aloo Bhujia', 'pkt', [['42g', 10], ['200g', 52], ['400g', 98], ['1kg', 235]], ['aloo bhujia', 'भुजिया', 'namkeen']],
        ['Bikaneri Bhujia', 'pkt', [['200g', 54], ['400g', 102]], ['bikaneri bhujia', 'भुजिया']],
        ['Khatta Meetha Mixture', 'pkt', [['200g', 48], ['400g', 92]], ['khatta meetha', 'नमकीन', 'mixture']],
        ['Salted Moong Dal', 'pkt', [['42g', 10], ['200g', 56]], ['moong dal namkeen', 'नमकीन']],
        ['Ratlami Sev', 'pkt', [['200g', 52], ['400g', 98]], ['ratlami sev', 'सेव', 'sev']],
        ['Navratan Mixture', 'pkt', [['200g', 52]], ['navratan', 'मिक्सचर']]
      ]
    ]
  ],
  'Chocolates & Candy': [
    ['Chocolate Bars & Packs', ['Cadbury', 'Nestle', 'Ferrero', 'Mars', 'Hersheys', 'Amul'],
      [
        ['Dairy Milk Silk Chocolate', 'bar', [['13g', 10], ['50g', 45], ['110g', 95], ['150g', 175]], ['dairy milk', 'chocolate', 'चॉकलेट']],
        ['Crispy Wafer Chocolate Bar', 'bar', [['18g', 10], ['38g', 30], ['76g', 55]], ['kitkat', 'munch', 'chocolate']],
        ['Caramel Nougat Chocolate Bar', 'bar', [['22g', 10], ['45g', 25]], ['5 star', 'bar one', 'चॉकलेट']],
        ['Dark Roasted Almond Bar', 'bar', [['40g', 50], ['150g', 180]], ['dark chocolate', 'डार्क चॉकलेट']]
      ]
    ],
    ['Candies, Mints & Wafers', ['Perfetti', 'Parle Confectionery', 'Lotte', 'Cadbury', 'Nestle'],
      [
        ['Coffee Toffee Jar', 'jar', [['200g', 50], ['500g', 110]], ['toffee', 'टॉफ़ी', 'candy']],
        ['Kacha Mango Candy Jar', 'jar', [['250g', 50], ['500g', 100]], ['candy', 'कैंडी', 'toffee']],
        ['Fresh Mint Roll', 'pkt', [['15g', 10], ['35g', 25]], ['mint', 'polo', 'mentos']],
        ['Choco Pie Box', 'box', [['6 pcs', 90], ['12 pcs', 170]], ['choco pie', 'चोको पाई']],
        ['Lollipop Jar', 'jar', [['300g', 120]], ['lollipop', 'लॉलीपॉप']]
      ]
    ]
  ],
  'Sweets & Mithai': [
    ['Packaged Indian Mithai', ['Haldiram', 'Bikanervala', 'Bikano', 'Chitale', 'Gits', 'Bikaji'],
      [
        ['Classic Soan Papdi', 'box', [['250g', 72], ['500g', 135]], ['soan papdi', 'सोन पापड़ी']],
        ['Tin Rasgulla', 'tin', [['500g', 135], ['1kg', 250]], ['rasgulla', 'रसगुल्ला']],
        ['Tin Gulab Jamun', 'tin', [['500g', 145], ['1kg', 265]], ['gulab jamun', 'गुलाब जामुन']],
        ['Pure Ghee Besan Ladoo', 'box', [['200g', 140], ['400g', 260]], ['besan ladoo', 'लड्डू']],
        ['Kaju Katli Gift Box', 'box', [['200g', 245]], ['kaju katli', 'काजू कतली']],
        ['Milk Barfi Box', 'box', [['250g', 165]], ['barfi', 'बर्फी']]
      ]
    ]
  ],
  'Noodles, Oats & Ready Mix': [
    ['Instant Noodles & Pasta', ['Maggi', 'Yippee', 'Top Ramen', 'Chings', 'Knorr', 'Bambino'],
      [
        ['2-Minute Masala Noodles', 'pkt', [['70g', 14], ['140g', 28], ['280g', 56], ['560g', 108]], ['maggi', 'noodles', 'मैगी', 'नूडल्स']],
        ['Atta Vegetable Noodles', 'pkt', [['72g', 25], ['290g', 96]], ['atta noodles', 'नूडल्स']],
        ['Schezwan Instant Noodles', 'pkt', [['60g', 15], ['240g', 58]], ['schezwan noodles', 'नूडल्स']],
        ['Creamy Masala Pasta', 'pkt', [['70g', 32]], ['pasta', 'पास्ता']],
        ['Roasted Vermicelli Seviyan', 'pkt', [['400g', 52]], ['seviyan', 'सेवइयां']]
      ]
    ],
    ['Cereals, Oats & Ready Mix', ['Kelloggs', 'Quaker', 'Bagrrys', 'MTR', 'Gits'],
      [
        ['Rolled Plain Oats', 'pkt', [['400g', 92], ['1kg', 198]], ['oats', 'ओट्स']],
        ['Classic Cornflakes', 'box', [['250g', 110], ['475g', 195]], ['cornflakes', 'कॉर्नफ्लेक्स']],
        ['Fruit & Nut Muesli', 'pkt', [['400g', 245]], ['muesli', 'म्यूसली']],
        ['Instant Khaman Dhokla Mix', 'pkt', [['180g', 72]], ['dhokla mix', 'ढोकला मिक्स']],
        ['Rava Idli Instant Mix', 'pkt', [['200g', 78]], ['idli mix', 'इडली मिक्स']],
        ['Gulab Jamun Instant Mix', 'pkt', [['200g', 115]], ['gulab jamun mix', 'मिक्स']]
      ]
    ]
  ],
  'Sauces, Jam & Pickles': [
    ['Ketchup, Sauces & Mayonnaise', ['Kissan', 'Maggi', 'Heinz', 'Veeba', 'Chings', 'Funfoods'],
      [
        ['Fresh Tomato Ketchup', 'bottle', [['200g', 45], ['500g', 105], ['950g', 135]], ['ketchup', 'tomato sauce', 'टमाटर सॉस']],
        ['Hot & Sweet Chilli Sauce', 'bottle', [['200g', 62], ['500g', 132]], ['chilli sauce', 'सॉस']],
        ['Dark Soy Sauce', 'bottle', [['200g', 58]], ['soy sauce', 'सोया सॉस']],
        ['Eggless Veg Mayonnaise', 'jar', [['250g', 95], ['500g', 165]], ['mayo', 'mayonnaise', 'मेयोनीज़']],
        ['Synthetic White Vinegar', 'bottle', [['500ml', 65]], ['sirka', 'सिरका', 'vinegar']]
      ]
    ],
    ['Jam, Honey, Pickles & Papad', ['Kissan', 'Mothers Recipe', 'Priya', 'Dabur', 'Lijjat', 'Tops'],
      [
        ['Mixed Fruit Jam', 'jar', [['200g', 78], ['500g', 168]], ['jam', 'जैम']],
        ['Pure Natural Honey', 'jar', [['250g', 135], ['500g', 245]], ['honey', 'शहद', 'shahad']],
        ['Punjabi Mango Pickle', 'jar', [['200g', 65], ['400g', 118]], ['aam ka achar', 'अचार', 'pickle']],
        ['Mixed Vegetable Pickle', 'jar', [['400g', 112]], ['mixed achar', 'अचार']],
        ['Urad Jeera Papad', 'pkt', [['200g', 64]], ['papad', 'पापड़']],
        ['Moong Masala Papad', 'pkt', [['200g', 68]], ['papad', 'पापड़']]
      ]
    ]
  ],
  'Cold Drinks & Juices': [
    ['Aerated Cold Drinks', ['Coca-Cola', 'Pepsi', 'Sprite', 'Thums Up', 'Fanta', 'Limca'],
      [
        ['Chilled Cold Drink PET', 'bottle', [['250ml', 20], ['750ml', 40], ['1.25L', 65], ['2.25L', 99]], ['cold drink', 'कोल्ड ड्रिंक', 'cola']],
        ['Cold Drink Slim Can', 'tin', [['300ml', 40]], ['can', 'कोल्ड ड्रिंक']]
      ]
    ],
    ['Fruit Drinks & Packaged Juices', ['Maaza', 'Frooti', 'Slice', 'Real', 'Tropicana', 'Paper Boat'],
      [
        ['Mango Drink', 'bottle', [['160ml', 10], ['600ml', 40], ['1.2L', 75]], ['aam ras', 'mango juice', 'जूस']],
        ['Mixed Fruit 100% Juice', 'pkt', [['200ml', 25], ['1L', 125]], ['fruit juice', 'जूस']],
        ['Orange Pulp Juice', 'pkt', [['1L', 125]], ['orange juice', 'जूस']],
        ['Guava Pink Juice', 'pkt', [['1L', 120]], ['guava juice', 'जूस']]
      ]
    ],
    ['Water & Packaged Drinks', ['Bisleri', 'Kinley', 'Aquafina'],
      [
        ['Mineral Drinking Water Bottle', 'bottle', [['250ml', 6], ['500ml', 10], ['1L', 20], ['2L', 30], ['5L', 75]], ['paani', 'पानी', 'water bottle']],
        ['Club Soda Sparkling Bottle', 'bottle', [['750ml', 20], ['1.25L', 35]], ['soda', 'सोडा']]
      ]
    ],
    ['Energy & Sports Drinks', ['Red Bull', 'Sting', 'Gatorade'],
      [
        ['Energy Refresh Drink', 'tin', [['250ml', 20], ['350ml', 115]], ['energy drink', 'एनर्जी ड्रिंक', 'sting', 'red bull']],
        ['Electrolyte Sports Drink', 'bottle', [['500ml', 50]], ['sports drink', 'एनर्जी ड्रिंक']]
      ]
    ]
  ],
  'Bakery & Bread': [
    ['Bread, Pav & Buns', ['Harvest Gold', 'English Oven', 'Wibs', 'Modern'],
      [
        ['Fresh White Sandwich Bread', 'pkt', [['400g', 45]], ['bread', 'ब्रेड']],
        ['100% Whole Wheat Brown Bread', 'pkt', [['400g', 55]], ['brown bread', 'ब्राउन ब्रेड']],
        ['Ladi Pav', 'pkt', [['6 pcs', 35]], ['pav', 'पाव']],
        ['Soft Burger Buns', 'pkt', [['4 pcs', 40]], ['bun', 'बन']]
      ]
    ],
    ['Rusk & Tea Cakes', ['Britannia', 'Parle', 'Harvest Gold', 'Monginis', 'English Oven'],
      [
        ['Toastea Elaichi Rusk', 'pkt', [['200g', 40], ['400g', 75]], ['rusk', 'toast', 'टोस्ट']],
        ['Sooji Crispy Rusk', 'pkt', [['200g', 42]], ['suji rusk', 'रस्क']],
        ['Fruit Sliced Cake', 'pkt', [['150g', 45]], ['cake', 'केक']],
        ['Chocolate Sponge Cupcake', 'pkt', [['45g', 15]], ['cupcake', 'केक']]
      ]
    ]
  ],
  'Soap & Body Wash': [
    ['Bathing Bars', ['Lux', 'Dove', 'Lifebuoy', 'Dettol', 'Santoor', 'Pears', 'Cinthol', 'Medimix', 'Mysore Sandal', 'Godrej No.1'],
      [
        ['Soft Glow Bathing Soap', 'bar', [['100g', 36], ['3x100g', 105]], ['sabun', 'साबुन', 'soap']],
        ['Original Protection Soap', 'bar', [['125g', 44], ['4x125g', 165]], ['soap', 'साबुन']],
        ['Herbal Neem & Turmeric Soap', 'bar', [['100g', 35], ['3x100g', 99]], ['neem soap', 'साबुन']],
        ['Cool Menthol Fresh Soap', 'bar', [['100g', 38], ['3x100g', 108]], ['cool soap', 'साबुन']]
      ]
    ],
    ['Handwash & Shower Gel', ['Dettol', 'Lifebuoy', 'Dove', 'Nivea', 'Fiama', 'Santoor'],
      [
        ['Liquid Handwash Pump', 'bottle', [['200ml', 99]], ['handwash', 'हैंडवॉश']],
        ['Handwash Refill Pouch', 'pouch', [['750ml', 119]], ['handwash refill', 'हैंडवॉश']],
        ['Moisturising Body Wash', 'bottle', [['250ml', 199]], ['body wash', 'बॉडी वॉश']]
      ]
    ]
  ],
  'Shampoo & Hair Oil': [
    ['Shampoo & Conditioner', ['Clinic Plus', 'Head & Shoulders', 'Pantene', 'Sunsilk', 'Tresemme', 'Loreal', 'Indulekha', 'Himalaya'],
      [
        ['Strong & Long Shampoo', 'bottle', [['180ml', 135], ['340ml', 245]], ['shampoo', 'शैम्पू']],
        ['Anti-Dandruff Shampoo', 'bottle', [['180ml', 185], ['340ml', 345]], ['dandruff shampoo', 'शैम्पू']],
        ['Shampoo Sachet Strip', 'pkt', [['16 pcs', 32]], ['shampoo pouch', 'शैम्पू पाउच']],
        ['Smooth & Silky Conditioner', 'bottle', [['180ml', 195]], ['conditioner', 'कंडीशनर']]
      ]
    ],
    ['Hair Oils', ['Parachute', 'Dabur', 'Bajaj', 'Navratna', 'Indulekha', 'Himalaya'],
      [
        ['Pure Coconut Hair Oil', 'bottle', [['100ml', 45], ['250ml', 105], ['500ml', 198]], ['tel', 'balon ka tel', 'hair oil', 'नारियल तेल']],
        ['Almond Drops Hair Oil', 'bottle', [['100ml', 72], ['200ml', 138]], ['almond oil', 'हेयर ऑयल']],
        ['Amla Cooling Hair Oil', 'bottle', [['200ml', 96], ['450ml', 199]], ['amla oil', 'हेयर ऑयल']]
      ]
    ]
  ],
  'Oral Care': [
    ['Toothpaste', ['Colgate', 'Pepsodent', 'Close Up', 'Sensodyne', 'Dabur', 'Patanjali', 'Meswak'],
      [
        ['Strong Teeth Herbal Toothpaste', 'tube', [['100g', 62], ['200g', 118]], ['toothpaste', 'manjan', 'मंजन', 'टूथपेस्ट']],
        ['Fresh Gel Toothpaste', 'tube', [['150g', 105]], ['gel paste', 'टूथपेस्ट']],
        ['Sensitive Care Toothpaste', 'tube', [['75g', 145]], ['sensitive paste', 'टूथपेस्ट']]
      ]
    ],
    ['Toothbrush & Mouthwash', ['Colgate', 'Oral-B', 'Pepsodent', 'Listerine'],
      [
        ['Soft ZigZag Toothbrush', 'pcs', [['1 pcs', 25], ['3 pcs', 69]], ['brush', 'ब्रश', 'toothbrush']],
        ['Fresh Mint Mouthwash', 'bottle', [['250ml', 155]], ['mouthwash', 'माउथवॉश']]
      ]
    ]
  ],
  'Skin Care & Creams': [
    ['Face Wash & Creams', ['Ponds', 'Glow & Lovely', 'Garnier', 'Himalaya', 'Lakme', 'Nivea', 'Biotique'],
      [
        ['Neem Purifying Face Wash', 'tube', [['50g', 79], ['100g', 149]], ['face wash', 'फेस वॉश']],
        ['Daily Brightening Cream', 'tube', [['50g', 125], ['80g', 185]], ['face cream', 'क्रीम']],
        ['Soft Moisturizing Cream', 'jar', [['100ml', 165], ['200ml', 295]], ['moisturizer', 'क्रीम']]
      ]
    ],
    ['Body Lotion & Winter Care', ['Vaseline', 'Nivea', 'Boroplus', 'Boroline', 'Joy', 'Ponds'],
      [
        ['Deep Moisture Body Lotion', 'bottle', [['100ml', 105], ['400ml', 345]], ['body lotion', 'लोशन']],
        ['Antiseptic Healing Cream', 'tube', [['40ml', 45], ['80ml', 82]], ['boroplus', 'बोरोप्लस']],
        ['Lip Care Protecting Balm', 'tube', [['10g', 45]], ['lip balm', 'लिप बाम']],
        ['Petroleum Jelly', 'jar', [['42g', 45]], ['vaseline', 'वैसलीन']]
      ]
    ]
  ],
  'Perfumes & Deodorants': [
    ['Deodorants & Body Sprays', ['Wild Stone', 'Fogg', 'Axe', 'Nivea Men', 'Engage', 'Denver', 'Park Avenue', 'Set Wet'],
      [
        ['Classic Body Spray', 'tin', [['150ml', 215], ['2x150ml', 399]], ['deo', 'deodorant', 'body spray', 'डियो', 'perfume']],
        ['Intense Cool Body Spray', 'tin', [['150ml', 225]], ['deo', 'perfume', 'डियो']],
        ['Sport Fresh Body Spray', 'tin', [['150ml', 220]], ['deo', 'perfume', 'परफ्यूम']],
        ['Long Lasting No-Gas Perfume', 'bottle', [['120ml', 235]], ['perfume', 'परफ्यूम', 'deo']],
        ['Musk & Oud Body Perfume', 'bottle', [['100ml', 295]], ['perfume', 'परफ्यूम', 'oud']],
        ['Fresh Roll-On Deodorant', 'bottle', [['50ml', 199]], ['roll on', 'डियो']],
        ['Pocket Perfume Spray', 'bottle', [['18ml', 65], ['25ml', 85]], ['pocket perfume', 'परफ्यूम']]
      ]
    ],
    ['Talcum Powders & EDT', ['Ponds', 'Yardley', 'Wild Stone', 'Denver', 'Fogg', 'Nivea'],
      [
        ['Dreamflower Fragrant Talc', 'bottle', [['100g', 88], ['300g', 225]], ['powder', 'talcum powder', 'पाउडर']],
        ['Sandals & Rose Body Talc', 'bottle', [['100g', 95], ['250g', 215]], ['talcum powder', 'पाउडर']],
        ['Eau De Parfum Luxury', 'bottle', [['50ml', 395], ['100ml', 595]], ['perfume', 'परफ्यूम', 'itr']]
      ]
    ]
  ],
  'Shaving & Grooming': [
    ['Razors & Blades', ['Gillette', 'Park Avenue', 'Supermax', 'Wilkinson', 'Vi-John', 'Bombay Shaving'],
      [
        ['Guard Twin Blade Razor', 'pcs', [['1 pcs', 25], ['5 pcs', 85]], ['razor', 'रेज़र']],
        ['Presto Disposable Razor', 'pkt', [['1 pcs', 20], ['5 pcs', 95]], ['razor', 'रेज़र']],
        ['Mach 3 Cartridge Pack', 'pkt', [['2 pcs', 245], ['4 pcs', 470]], ['blade', 'ब्लेड']],
        ['Double Edge Platinum Blades', 'pkt', [['10 pcs', 30]], ['shaving blade', 'ब्लेड']]
      ]
    ],
    ['Shaving Foam, Gel & Aftershave', ['Gillette', 'Nivea Men', 'Park Avenue', 'Wild Stone', 'Axe', 'Vi-John'],
      [
        ['Classic Shaving Cream Tube', 'tube', [['30g', 35], ['70g', 75]], ['shaving cream', 'शेविंग क्रीम']],
        ['Sensitive Shaving Foam', 'tin', [['196g', 225]], ['shaving foam', 'फोम']],
        ['Refreshing Aftershave Lotion', 'bottle', [['50ml', 145], ['100ml', 245]], ['aftershave', 'आफ्टरशेव']]
      ]
    ]
  ],
  'Hygiene & Baby Care': [
    ['Feminine Hygiene', ['Whisper', 'Stayfree', 'Sofy', 'Pee Safe', 'Nua'],
      [
        ['Ultra Clean XL Sanitary Pads', 'pkt', [['7 pcs', 48], ['15 pcs', 115], ['30 pcs', 245]], ['pads', 'sanitary pads', 'पैड्स']],
        ['Overnight Wings Pads', 'pkt', [['14 pcs', 155]], ['pads', 'पैड्स']],
        ['Cotton Soft Regular Pads', 'pkt', [['8 pcs', 42]], ['pads', 'पैड्स']]
      ]
    ],
    ['Baby Care & Diapers', ['Pampers', 'Huggies', 'MamyPoko', 'Johnsons', 'Himalaya'],
      [
        ['Pants Style Diaper Medium', 'pkt', [['10 pcs', 129], ['28 pcs', 349]], ['diaper', 'डायपर']],
        ['Pants Style Diaper Large', 'pkt', [['10 pcs', 145], ['26 pcs', 379]], ['diaper', 'डायपर']],
        ['Gentle Baby Soap', 'bar', [['75g', 58]], ['baby soap', 'बेबी साबुन']],
        ['No More Tears Baby Shampoo', 'bottle', [['200ml', 195]], ['baby shampoo', 'बेबी शैम्पू']],
        ['Soft Baby Powder', 'bottle', [['200g', 165]], ['baby powder', 'बेबी पाउडर']],
        ['Aloe Gentle Baby Wipes', 'pkt', [['72 pcs', 145]], ['wipes', 'वाइप्स']]
      ]
    ]
  ],
  'Detergents & Cleaners': [
    ['Laundry Detergents', ['Surf Excel', 'Tide', 'Ariel', 'Rin', 'Wheel', 'Ghadi', 'Nirma', 'Comfort'],
      [
        ['Easy Wash Detergent Powder', 'pkt', [['500g', 62], ['1kg', 124], ['3kg', 345]], ['detergent', 'surf', 'सर्फ', 'डिटर्जेंट']],
        ['Matic Front Load Liquid', 'bottle', [['500ml', 118], ['1L', 225]], ['liquid detergent', 'डिटर्जेंट']],
        ['Detergent Bar Soap', 'bar', [['150g', 15], ['250g', 25]], ['kapde ka sabun', 'कपड़े का साबुन']],
        ['Fabric Conditioner Fresh', 'bottle', [['220ml', 58]], ['fabric softener', 'कम्फर्ट']]
      ]
    ],
    ['Dishwash & Home Cleaners', ['Vim', 'Pril', 'Exo', 'Lizol', 'Harpic', 'Colin', 'Domex', 'Odonil'],
      [
        ['Lemon Dishwash Gel', 'bottle', [['250ml', 62], ['500ml', 115]], ['vim', 'बर्तन धोने का लिक्विड']],
        ['Dishwash Tub Bar', 'box', [['200g', 22], ['500g', 55]], ['vim bar', 'बर्तन का साबुन']],
        ['Floral Disinfectant Floor Cleaner', 'bottle', [['500ml', 99], ['1L', 189]], ['lizol', 'फ़र्श क्लीनर', 'phenyl']],
        ['Power Plus Toilet Cleaner', 'bottle', [['500ml', 98], ['1L', 185]], ['harpic', 'टॉयलेट क्लीनर']],
        ['Glass & Surface Spray', 'bottle', [['500ml', 105]], ['colin', 'कांच क्लीनर']],
        ['Bathroom Air Freshener Block', 'pkt', [['50g', 55]], ['odonil', 'फ्रेशनर']]
      ]
    ]
  ],
  'Pooja Items': [
    ['Agarbatti & Dhoop', ['Mangaldeep', 'Cycle', 'Zed Black', 'Moksh', 'Patanjali'],
      [
        ['Sandalwood Agarbatti', 'pkt', [['20 pcs', 15], ['100 pcs', 55]], ['agarbatti', 'अगरबत्ती']],
        ['Rose & Jasmine Agarbatti', 'pkt', [['50 pcs', 30], ['120 pcs', 65]], ['agarbatti', 'अगरबत्ती']],
        ['Mogra Blossom Agarbatti', 'pkt', [['60 pcs', 35]], ['mogra agarbatti', 'अगरबत्ती']],
        ['Sambrani Dhoop Cups', 'box', [['12 pcs', 65]], ['dhoop', 'धूप']],
        ['Natural Wet Dhoop Cones', 'box', [['30 pcs', 40]], ['dhoop batti', 'धूपबत्ती']]
      ]
    ],
    ['Camphor, Diya & Samagri', ['Mangaldeep', 'Cycle', 'Moksh', 'Patanjali'],
      [
        ['Pure Bhimseni Camphor Kapoor', 'jar', [['50g', 85], ['100g', 155]], ['kapoor', 'कपूर']],
        ['Phool Batti Cotton Wicks', 'pkt', [['100 pcs', 25]], ['batti', 'रुई बाती']],
        ['Roli Kumkum Tilak Pack', 'pkt', [['50g', 20]], ['kumkum', 'कुमकुम']],
        ['Puja Til Oil Bottle', 'bottle', [['500ml', 115]], ['diya tel', 'पूजा तेल']],
        ['Sacred Kalawa Moli Thread', 'roll', [['1 pcs', 15]], ['kalawa', 'कलावा']],
        ['Hawan Samagri Mix', 'pkt', [['200g', 45]], ['hawan samagri', 'हवन सामग्री']]
      ]
    ]
  ],
  'Stationery & School': [
    ['Books & Writing', ['Classmate', 'Navneet', 'Reynolds', 'Cello', 'Parker', 'Nataraj', 'Apsara', 'Camlin'],
      [
        ['Single Line Ruled Notebook', 'pcs', [['172 pgs', 55], ['300 pgs', 85]], ['copy', 'notebook', 'कॉपी']],
        ['Blue Ballpoint Pen Pack', 'pkt', [['5 pcs', 35], ['10 pcs', 65]], ['pen', 'पेन']],
        ['Gel Smooth Pen Pack', 'pkt', [['5 pcs', 50]], ['gel pen', 'जेल पेन']],
        ['Extra Dark Graphite Pencils', 'box', [['10 pcs', 50]], ['pencil', 'पेंसिल']],
        ['Dustless Eraser & Sharpener Set', 'pkt', [['5 pcs', 30]], ['rubber', 'eraser', 'रबर']],
        ['Transparent 30cm Plastic Scale', 'pcs', [['1 pcs', 20]], ['scale', 'स्केल']],
        ['White Adhesive Craft Glue', 'bottle', [['50g', 32], ['100g', 55]], ['fevicol', 'गोंद']],
        ['Wax Crayons School Set', 'box', [['12 pcs', 35]], ['crayons', 'रंग']]
      ]
    ]
  ],
  'Kitchen & Utility': [
    ['Matchbox & Candles', ['Cycle', 'HomeLite'],
      [
        ['Safety Matchbox Family Pack', 'pkt', [['10 pcs', 20], ['20 pcs', 38]], ['machis', 'माचिस', 'matchbox']],
        ['Wax White Emergency Candles', 'pkt', [['6 pcs', 35], ['12 pcs', 65]], ['mombatti', 'मोमबत्ती']]
      ]
    ],
    ['Foil, Tissue & Bags', ['Freshwrapp', 'Origami', 'HomeLite'],
      [
        ['Heavy Duty Aluminium Foil', 'roll', [['9m', 85], ['18m', 155], ['72m', 495]], ['foil paper', 'एल्युमिनियम फ़ॉइल']],
        ['Soft Paper Napkins', 'pkt', [['100 pcs', 48]], ['tissue paper', 'टिश्यू']],
        ['Face Tissue Pull Box', 'box', [['100 pcs', 85]], ['tissue box', 'टिश्यू']],
        ['Medium Oxo Garbage Bags', 'roll', [['30 pcs', 75], ['60 pcs', 140]], ['garbage bag', 'कचरा बैग']]
      ]
    ],
    ['Scrubbers & Cleaning Pads', ['Scotch-Brite', 'Vim', 'HomeLite'],
      [
        ['Heavy Scrub Pad Green', 'pcs', [['1 pcs', 15], ['3 pcs', 42], ['6 pcs', 78]], ['scrubber', 'जूना', 'स्क्रबर']],
        ['Steel Mesh Scrubber', 'pcs', [['1 pcs', 20], ['3 pcs', 55]], ['steel juna', 'स्टील जूना']],
        ['Cellulose Kitchen Sponge', 'pcs', [['2 pcs', 65]], ['sponge', 'स्पंज']]
      ]
    ],
    ['Batteries & Bulbs', ['Duracell', 'Eveready', 'Philips', 'Syska'],
      [
        ['AA Alkaline Battery Pack', 'pkt', [['2 pcs', 55], ['4 pcs', 105], ['10 pcs', 240]], ['cell', 'battery', 'बैटरी']],
        ['AAA Remote Battery Pack', 'pkt', [['2 pcs', 55], ['4 pcs', 105]], ['remote cell', 'बैटरी']],
        ['LED Cool Daylight Bulb', 'pcs', [['9W', 99], ['12W', 135], ['15W', 175]], ['led bulb', 'बल्ब']]
      ]
    ]
  ],
  'OTC & First Aid': [
    ['Topical Balms, Antiseptic & ORS', ['Vicks', 'Zandu', 'Moov', 'Dettol', 'Savlon', 'Band-Aid', 'Electral', 'Eno', 'Pudin Hara'],
      [
        ['Pain Relief Balm', 'jar', [['10ml', 45], ['25ml', 95]], ['balm', 'बाम', 'sar dard balm']],
        ['Muscle Relief Cream Tube', 'tube', [['30g', 110]], ['moov', 'कमर दर्द क्रीम']],
        ['Antiseptic First Aid Liquid', 'bottle', [['125ml', 68], ['250ml', 125]], ['antiseptic', 'डेटॉल']],
        ['Washproof Adhesive Bandages', 'pkt', [['10 pcs', 30], ['20 pcs', 55]], ['bandage', 'पट्टी']],
        ['Instant Lemon Fizz Antacid Sachet', 'pkt', [['6 pcs', 60]], ['eno', 'ईनो']],
        ['WHO Formula ORS Rehydration Pack', 'pkt', [['21g', 22], ['200ml', 32]], ['ors', 'ओआरएस']],
        ['Instant Pocket Hand Sanitizer', 'bottle', [['50ml', 25], ['100ml', 50]], ['sanitizer', 'सैनिटाइज़र']],
        ['Sterile Absorbent Cotton Roll', 'pkt', [['50g', 35]], ['rui', 'रुई']]
      ]
    ]
  ],
  'Pet Food': [
    ['Dog & Cat Nutrition', ['Pedigree', 'Whiskas', 'Drools', 'Purepet'],
      [
        ['Adult Chicken & Veg Dog Food', 'pkt', [['400g', 95], ['1.2kg', 275], ['3kg', 645]], ['dog food', 'कुत्ते का खाना']],
        ['Puppy Milk & Cereal Food', 'pkt', [['400g', 105], ['1.2kg', 295]], ['puppy food', 'पपी फ़ूड']],
        ['Adult Ocean Fish Cat Food', 'pkt', [['480g', 195], ['1.2kg', 435]], ['cat food', 'बिल्ली का खाना']],
        ['Gravy Pouch Single Meal', 'pkt', [['85g', 45]], ['pet pouch', 'पैट पाउच']]
      ]
    ]
  ]
};

// Prohibited keywords check (tobacco, cigarettes, alcohol, prescription medicines)
const BANNED_RE = /\b(cigarette|cigarettes|tobacco|beedi|bidi|gutkha|pan masala|zarda|khaini|hookah|vape|beer|whisky|whiskey|vodka|rum|gin|wine|alcohol|liquor|brandy|scotch whisky|antibiotic|amoxicillin|azithromycin|alprazolam|diazepam|prescription|rx)\b/i;

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function deterministicJitter(id, basePrice) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  // Subtle +/- 0..3 INR variation across brands so prices look natural yet round
  const mod = (h % 5) - 2;
  const price = Math.max(5, Math.round(basePrice + (basePrice >= 40 ? mod : 0)));
  return price;
}

function buildCatalog() {
  const rows = [];
  const usedIds = new Set();

  for (const cat of CATEGORIES) {
    const prefix = CAT_PREFIX[cat.key];
    const groups = RECIPES[cat.key] || [];
    for (const [subcat, brands, lines] of groups) {
      for (const brand of brands) {
        for (const line of lines) {
          const [variant, unit, packs, baseAliases, shelfOverride, perishOverride] = line;
          for (const [sizeLabel, baseMrp] of packs) {
            const vLower = variant.toLowerCase();
            const bLower = brand.toLowerCase();
            const prefixVariant = (vLower === bLower || vLower.startsWith(bLower + ' ') || vLower.startsWith(bLower + '-'))
              ? variant
              : `${brand} ${variant}`;
            const name = `${prefixVariant} ${sizeLabel}`.replace(/\s+/g, ' ').trim();
            if (BANNED_RE.test(name)) {
              throw new Error(`Prohibited item encountered: ${name}`);
            }
            const rawId = `${prefix}_${slugify(brand)}_${slugify(variant)}_${slugify(sizeLabel)}`;
            let id = rawId.slice(0, 48).replace(/_+$/g, '');
            if (usedIds.has(id)) {
              let k = 2;
              while (usedIds.has(`${id}_${k}`)) k++;
              id = `${id}_${k}`;
            }
            usedIds.add(id);

            const name_hi = toHindiName(name);
            const mrp = deterministicJitter(id, baseMrp);
            const shelfLifeDays = shelfOverride || cat.shelf;
            const perishable = typeof perishOverride === 'boolean' ? perishOverride : cat.perish;

            // Keep compact aliases without bloating bundle size
            const brandHi = HI_DICT[brand] || '';
            const aliasSet = new Set();
            for (const a of baseAliases || []) aliasSet.add(a.toLowerCase());
            aliasSet.add(brand.toLowerCase());
            if (brandHi) aliasSet.add(brandHi);
            const shortBrandLine = `${brand} ${variant}`.toLowerCase();
            aliasSet.add(shortBrandLine);

            // Compact tuple representation:
            // [id, name, name_hi, catIdx, subcat, brand, sizeLabel, unit, mrp, shelfLifeDays, perishable?1:0, reorderLevel, aliases[]]
            const catIdx = CATEGORIES.indexOf(cat);
            rows.push([
              id,
              name,
              name_hi,
              catIdx,
              subcat,
              brand,
              sizeLabel,
              unit,
              mrp,
              shelfLifeDays,
              perishable ? 1 : 0,
              cat.reorder,
              Array.from(aliasSet)
            ]);
          }
        }
      }
    }
  }

  // Validate minimums, unique ids, empty names, MRP > 0
  const counts = new Array(CATEGORIES.length).fill(0);
  const seen = new Set();
  for (const r of rows) {
    const [id, name, name_hi, catIdx, , , , , mrp] = r;
    if (!id || seen.has(id)) throw new Error(`Duplicate or empty ID: ${id}`);
    seen.add(id);
    if (!name || !name_hi) throw new Error(`Empty name for ${id}`);
    if (!(mrp > 0)) throw new Error(`Invalid MRP for ${id}: ${mrp}`);
    if (BANNED_RE.test(name)) throw new Error(`Banned term in ${name}`);
    counts[catIdx]++;
  }

  console.log('\nDukaanSaathi Master Catalog Generation Report');
  console.log('==============================================================');
  console.log('Category                                  | Count | Min  | OK');
  console.log('------------------------------------------|-------|------|---');
  let failed = false;
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    const ok = counts[i] >= c.min;
    if (!ok) failed = true;
    const label = c.key.padEnd(41);
    const cnt = String(counts[i]).padStart(5);
    const min = String(c.min).padStart(4);
    console.log(`${label} | ${cnt} | ${min} | ${ok ? 'YES' : 'NO'}`);
  }
  console.log('------------------------------------------|-------|------|---');
  console.log(`TOTAL SKUs: ${rows.length} (target >= 2000)`);

  if (rows.length < 2000) {
    throw new Error(`Total SKUs ${rows.length} is below 2000!`);
  }
  if (failed) {
    throw new Error('One or more categories failed to meet minimum SKU count.');
  }

  const catMeta = CATEGORIES.map(c => ({
    key: c.key,
    hi: c.hi,
    icon: c.icon,
    reorder: c.reorder,
    perish: c.perish,
    shelf: c.shelf
  }));

  const payload = `/* Auto-generated by tools/generate_catalog.js — DO NOT EDIT BY HAND */\n` +
`(function (global) {\n` +
`  'use strict';\n` +
`  var CATS = ${JSON.stringify(catMeta)};\n` +
`  var RAW = ${JSON.stringify(rows)};\n` +
`  var list = new Array(RAW.length);\n` +
`  var byId = Object.create(null);\n` +
`  for (var i = 0; i < RAW.length; i++) {\n` +
`    var r = RAW[i];\n` +
`    var c = CATS[r[3]];\n` +
`    var item = {\n` +
`      id: r[0],\n` +
`      name: r[1],\n` +
`      name_hi: r[2],\n` +
`      category: c.key,\n` +
`      category_hi: c.hi,\n` +
`      icon: c.icon,\n` +
`      subcategory: r[4],\n` +
`      brand: r[5],\n` +
`      size: r[6],\n` +
`      unit: r[7],\n` +
`      mrp: r[8],\n` +
`      shelfLifeDays: r[9],\n` +
`      perishable: !!r[10],\n` +
`      reorderLevel: r[11],\n` +
`      aliases: r[12],\n` +
`      _search: (r[1] + ' ' + r[2] + ' ' + r[5] + ' ' + c.key + ' ' + c.hi + ' ' + r[4] + ' ' + r[12].join(' ')).toLowerCase()\n` +
`    };\n` +
`    list[i] = item;\n` +
`    byId[item.id] = item;\n` +
`  }\n` +
`  global.CATALOG_CATEGORIES = CATS;\n` +
`  global.MASTER_CATALOG = list;\n` +
`  global.MASTER_CATALOG_BY_ID = byId;\n` +
`})(typeof window !== 'undefined' ? window : globalThis);\n`;

  fs.mkdirSync(path.dirname(OUT_STATIC), { recursive: true });
  fs.writeFileSync(OUT_STATIC, payload, 'utf8');
  fs.mkdirSync(path.dirname(OUT_STATICFILES), { recursive: true });
  fs.writeFileSync(OUT_STATICFILES, payload, 'utf8');

  const sizeBytes = fs.statSync(OUT_STATIC).size;
  const sizeKB = (sizeBytes / 1024).toFixed(1);
  console.log(`Written: ${OUT_STATIC} (${sizeKB} KB)`);
  if (sizeBytes > 1.2 * 1024 * 1024) {
    throw new Error(`Catalog file ${sizeKB} KB exceeds 1.2 MB budget!`);
  }
}

buildCatalog();
