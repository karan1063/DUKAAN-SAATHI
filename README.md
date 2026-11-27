# DukaanSaathi (दुकानसाथी) 🎙️🏪
**Voice-Led Kirana & Wholesaler Commerce Platform**

DukaanSaathi connects everyday Indian neighbourhood kirana shopkeepers with nearby wholesalers through voice. Designed mobile-first for busy shopkeepers, it transforms routine commercial operations—finding wholesalers, checking product rates, booking bulk orders, monitoring stock, tracking product expiries, and managing customer udhaar—into natural spoken Hindi and Hinglish dialogues.

---

## 🎨 Product Design & Color Palette
The interface is designed specifically for everyday Indian kirana shopkeepers with a fresh grocery theme:
- **Crisp White Background:** `#FFFFFF` (Clean, high contrast, readable)
- **Forest Green (Primary & Freshness):** `#1E6F50` / `#14533C`
- **Warm Orange / Amber (Action Buttons):** `#F59E0B` / `#D97706` / `#EA580C`
- **Simplified Terminology:** Intuitive Hindi headings such as **खाता बुक (उधार-जमा)**, **थोक सप्लायर**, **दुकान का सामान**, and **मेरे ऑर्डर** for small shopkeepers.

---

## 🌟 Key Roles & Features

### 0. 🔐 Role-Based Login Screen & Quick Demo Access
- Dedicated login screen with role selection:
  - 🏪 **छोटा दुकानदार (जय दुर्गा किराना स्टोर)**
  - 🚚 **थोक व्यापारी (शर्मा ट्रेडर्स)**
- 1-click quick demo buttons for judges to log in without credentials.
- Top navigation bar displays the active business badge and a **`🚪 लॉगआउट`** button to switch roles anytime.

### 1. 📊 Interactive Dashboard & Post-Login Voice Guidance
- **Audio Voice Guidance:** Immediately upon login, browser speech synthesis asks the user which feature they want to go to:
  - *Kirana:* *"नमस्ते! दुकानसाथी में आपका स्वागत है। आप किस सुविधा पर जाना चाहते हैं? जैसे: खाता बुक देखना है तो बोलें 'खाता बुक', नया सामान मंगाना है तो बोलें 'बुकिंग', या दुकान का स्टॉक देखना है तो बोलें 'स्टॉक'।"*
  - *Wholesaler:* *"नमस्ते शर्मा जी! थोक डैशबोर्ड में आपका स्वागत है। नए ऑर्डर देखने के लिए बोलें 'नए ऑर्डर', या सामान का रेट देखने के लिए बोलें 'कैटलॉग'।"*
- **Voice Feature Guide Banner:** Live banner with pulsing speaker, spoken transcript readout, and 1-tap quick action pills.
- **Voice Navigation Routing:** Natural speech understanding for *"खाता बुक"*, *"बुकिंग"*, *"दुकान का सामान"*, *"मेरे ऑर्डर"*, *"नए ऑर्डर"*, *"कैटलॉग"*, *"बिक्री"*.
- **Store Summary Metrics:** Daily estimated sales, total udhaar balance (₹3,050), low-stock alerts, and active wholesale deliveries.
- **Launchpad Cards:** 4 large feature cards with tips on how to speak each command.

### 2. 🏪 Kirana Shopkeeper Experience
- **Voice-Led Wholesaler Discovery:** Search nearby wholesalers by product, distance, rating, and delivery speed.
- **Voice Order Draft & Confirmation:** Converts spoken commands into structured order drafts with server-side MOQ validation, pricing calculation, and mandatory confirmation before saving.
- **Order Tracking & History:** Real-time visibility into order lifecycles (*Pending Acceptance*, *Accepted*, *Out for Delivery*, *Delivered*).
- **Shop Inventory & Expiry Tracker:** Shelf stock monitoring, low-stock alerts with one-click reorder, and expiry date alerts for items expiring within 30–45 days.
- **Customer Passbook (Khata & Udhaar):** Track customer balances, borrowed crates/bottles, payment logging with instant balance recalculation, and automated bilingual WhatsApp reminders.

### 2. 🚚 Wholesaler Experience (Sharma Traders)
- **Wholesaler Profile:** View location, rating (4.8★), service radius (8 km), and delivery estimates.
- **Incoming Orders Queue:** Instant view of orders placed by kiranas, with one-click **Accept**, **Reject**, **Dispatch (Out for Delivery)**, and **Mark Delivered** actions.
- **Catalogue Management:** Add new products, update prices, manage minimum order quantities (MOQ), and delete catalogue items.
- **Sales Analytics:** Summary dashboard showing total revenue generated, total orders, pending orders, and fulfilled volume.

---

## 🗣️ Voice Journey & Demonstrated Commands

### End-to-End Main Journey:
1. **Kirana Shopkeeper says:** *“Mere paas ke atta wholesalers dikhao.”* (or clicks sample chip)
2. **App responds:** Shows nearby wholesalers (e.g. *Sharma Traders*, 1.4 km, ₹380/bag, 4.8★ rating, Same-day 2–4 hr delivery).
3. **Shopkeeper says:** *“Sharma Traders se 5 bag atta book karo.”*
4. **App responds:** Interprets wholesaler (*Sharma Traders*), item (*Chakki Fresh Sharbati Atta 10kg*), quantity (5 bags), unit price (₹380), and estimated total (₹1,900).
5. **Confirmation:** Displays confirmation modal with editable parameters. Shopkeeper confirms by voice (*“Haan book karo”*) or clicks confirm.
6. **Backend & DB Persistence:** Order validated on server and saved to MongoDB (or demo store if offline).
7. **Wholesaler Incoming Queue:** Switch to Wholesaler role in 1 click; the order appears immediately under *Incoming Orders*.
8. **Status Lifecycle:** Wholesaler updates status (*Pending* ➔ *Accepted* ➔ *Out for Delivery* ➔ *Delivered*). Switch back to Kirana role to see updated status in real-time.

### Other Spoken Commands Supported & Demonstrated:
| Spoken Command (Hinglish / Hindi) | Intent | Resulting Action |
|---|---|---|
| *“Cheeni ke kitne packet bache hain?”* | `check_stock` | Checks kirana inventory; alerts that only 4 packets remain (below 15 threshold) and speaks warning aloud. |
| *“Cheeni ke 10 packet mangao.”* | `draft_order` | Drafts a wholesale reorder for 10 packets / 1 bundle of sugar and prompts confirmation. |
| *“Kaunse products agle mahine expire honge?”* | `check_expiry` | Filters inventory for items expiring in Dec 2026 (Amul Milk on Dec 18, Britannia Bread on Dec 8). |
| *“Ramesh ne kya udhaar liya tha?”* | `check_udhaar` | Looks up Ramesh Kumar in Passbook (₹850 balance, 2 cold drink crates borrowed, atta & rice). |
| *“Ramesh ne 500 rupaye lauta diye.”* | `record_payment` | Prompts confirmation to log ₹500 payment; updates balance to ₹350 and records payment in history. |
| *“Suresh ko samaan lautane ka reminder dikhao.”* | `show_reminder` | Displays Suresh Verma's overdue crates and prepares bilingual WhatsApp return reminder. |

---

## 🌐 Bilingual Data Architecture
All database records store both Hinglish and pure Hindi:
- `name_hinglish` and `name_hindi`
- `description_hinglish` and `description_hindi`
- `message_hinglish` and `message_hindi`
- `unit_hinglish` and `unit_hindi`

A global language toggle (`🌐 Hinglish | हिंदी`) enables judges and shopkeepers to switch between languages instantaneously.

---

## 🛠️ Technology Stack
- **Frontend:** HTML5, CSS3, Modern JavaScript (ES6+), Web Speech Recognition API, Web Speech Synthesis (TTS).
- **Backend:** Python 3.12, Django 6.x.
- **Database:** MongoDB via `pymongo`.
- **Configuration:** `python-dotenv`.

---

## 🚀 Setup & Execution Guide

### 1. Prerequisites
- Python 3.10+ installed.
- (Optional) MongoDB running locally on port 27017 or MongoDB Atlas URI.

### 2. Install Dependencies
```powershell
pip install -r requirements.txt
```

### 3. Configure Database
Copy `.env.example` to `.env`:
```powershell
cp .env.example .env
```

To connect to live MongoDB, ensure MongoDB is running or specify your connection string:
```env
MONGODB_URI=mongodb://localhost:27017/
MONGODB_DB_NAME=dukaansaathi_db
```

> **Honest Demo Behavior:** If MongoDB is offline or unconfigured, DukaanSaathi automatically starts in a clearly labeled **Demo Mode** with full in-memory/session persistence. The top bar displays a yellow badge: `[🟡 Demo Mode (Simulated DB)]` with setup instructions. When MongoDB is online, it displays a green badge: `[🟢 Live MongoDB: dukaansaathi_db]`.

### 4. Seed Bilingual Sample Data
Populate MongoDB or the demo store with sample wholesalers, products, inventory, and passbook entries:
```powershell
python manage.py seed_data
```

### 5. Run the Automated Tests
Run the comprehensive test suite verifying the REST APIs, voice NLP intents, MOQ validations, order lifecycles, and passbook transactions:
```powershell
python manage.py test
```

### 6. Start the Server
```powershell
python manage.py runserver
```
Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser.

---

## 💡 Honest Demo & Simulation Transparency
- **Microphone & Speech Recognition:** Uses browser native `SpeechRecognition` when available. For environments without mic hardware or permission, **1-click quick voice demo chips** are embedded directly on the homepage to simulate speech recognition instantly.
- **Text-to-Speech:** Uses browser native `speechSynthesis` to read aloud responses in Hindi (`hi-IN`) and Indian English (`en-IN`).
- **WhatsApp Integration:** WhatsApp reminders generate bilingual pre-filled messages and require confirmation before triggering. In demo mode, clicking "Send WhatsApp Reminder" confirms the action and opens WhatsApp Web (`https://wa.me/...`) with honest demo labelling.
- **Database Persistence:** Clearly labels when running in Demo Mode vs Live MongoDB persistence.
