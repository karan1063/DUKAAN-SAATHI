/**
 * DukaanSaathi - Unified Client-Side Storage & API Layer
 * Stores user accounts and per-user shop data in localStorage so the app works
 * identically both on Django/localhost and stateless serverless Vercel deployments.
 *
 * SECURITY NOTE: Client-side PIN hashing via crypto.subtle SHA-256 in localStorage
 * is demo-level security only and is NOT suitable for production authentication.
 */

const ACCOUNTS_KEY = 'dukaansaathi_accounts_v1';
const CURRENT_USER_KEY = 'dukaansaathi_current_user_v1';
const USER_DATA_PREFIX = 'dukaansaathi_data_v1_';

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizePhone10(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function formatFakePhone(digits10) {
  const d = normalizePhone10(digits10);
  if (d.length === 10) {
    return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  }
  return digits10 || '+91 90000 00000';
}

// Demo-level security only: SHA-256 hash using Web Crypto API.
// Not suitable for production authentication (no server-side salt/KDF/session).
async function hashPinSha256(pin) {
  const raw = `dukaansaathi_demo:${String(pin || '')}`;
  if (window.crypto && window.crypto.subtle && window.TextEncoder) {
    const data = new TextEncoder().encode(raw);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash only if Web Crypto is unavailable in restricted context
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return `fallback_${(h >>> 0).toString(16)}`;
}

function isWithinDays(dateStr, days) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays <= days;
}

function enrichInventoryItem(item) {
  const stock = Number(item.current_stock ?? 0);
  const threshold = Number(item.low_stock_threshold ?? 5);
  const isLow = stock <= threshold;
  const isExp = isWithinDays(item.expiry_date, 7);
  return {
    ...item,
    current_stock: stock,
    low_stock_threshold: threshold,
    is_low_stock: isLow,
    is_expiring_soon: isExp
  };
}

const API = {
  _initPromise: null,

  async ensureInitialized() {
    if (!this._initPromise) {
      this._initPromise = this._seedDefaultAccounts();
    }
    return this._initPromise;
  },

  async _seedDefaultAccounts() {
    const existing = this._readAccounts();
    if (existing.length > 0) return;

    // Pre-seed demo Kirana and Wholesaler accounts with clearly fake phone numbers (PIN: 1234)
    const demoPinHash = await hashPinSha256('1234');
    const defaults = [
      {
        id: 'user_demo_kirana',
        phone: '9000000001',
        phoneDisplay: '+91 90000 00001',
        pinHash: demoPinHash,
        role: 'kirana',
        shopName: 'Jai Durga Kirana Store',
        shopNameHi: 'जय दुर्गा किराना स्टोर',
        ownerName: 'Rajesh Gupta',
        ownerNameHi: 'राजेश गुप्ता',
        location: 'Karkardooma, Delhi',
        locationHi: 'कड़कड़डूमा, दिल्ली',
        isDemo: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'user_demo_wholesaler',
        phone: '9000000002',
        phoneDisplay: '+91 90000 00002',
        pinHash: demoPinHash,
        role: 'wholesaler',
        shopName: 'Sharma Traders',
        shopNameHi: 'शर्मा ट्रेडर्स',
        ownerName: 'Mohan Sharma',
        ownerNameHi: 'मोहन शर्मा',
        location: 'Chawri Bazar, Delhi',
        locationHi: 'चावड़ी बाजार, दिल्ली',
        isDemo: true,
        createdAt: new Date().toISOString()
      }
    ];
    this._writeAccounts(defaults);
  },

  _readAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  _writeAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      if (raw) return JSON.parse(raw);
      return null;
    } catch (e) {
      return null;
    }
  },

  _setCurrentUser(account) {
    if (!account) {
      localStorage.removeItem(CURRENT_USER_KEY);
      sessionStorage.removeItem('dukaan_logged_in');
      sessionStorage.removeItem('dukaan_role');
      return;
    }
    const safeUser = {
      id: account.id,
      phone: account.phone,
      phoneDisplay: account.phoneDisplay || formatFakePhone(account.phone),
      role: account.role || 'kirana',
      shopName: account.shopName,
      shopNameHi: account.shopNameHi || account.shopName,
      ownerName: account.ownerName,
      ownerNameHi: account.ownerNameHi || account.ownerName,
      location: account.location || 'India',
      locationHi: account.locationHi || account.location || 'भारत',
      isDemo: !!account.isDemo
    };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
    sessionStorage.setItem('dukaan_logged_in', 'true');
    sessionStorage.setItem('dukaan_role', safeUser.role);
    return safeUser;
  },

  async registerUser({ shopName, ownerName, location, phone, pin, role }) {
    await this.ensureInitialized();
    const cleanPhone = normalizePhone10(phone);
    if (!shopName || !shopName.trim()) {
      return { success: false, errorKey: 'reg_err_shop' };
    }
    if (!ownerName || !ownerName.trim()) {
      return { success: false, errorKey: 'reg_err_owner' };
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      return { success: false, errorKey: 'reg_err_phone' };
    }
    if (!/^\d{4}$/.test(String(pin || ''))) {
      return { success: false, errorKey: 'reg_err_pin' };
    }

    const accounts = this._readAccounts();
    if (accounts.some(a => normalizePhone10(a.phone) === cleanPhone)) {
      return { success: false, errorKey: 'reg_err_duplicate' };
    }

    const pinHash = await hashPinSha256(pin);
    const cleanLoc = (location || '').trim() || 'Local Market';
    const newAccount = {
      id: `user_${cleanPhone}_${Date.now()}`,
      phone: cleanPhone,
      phoneDisplay: formatFakePhone(cleanPhone),
      pinHash,
      role: role === 'wholesaler' ? 'wholesaler' : 'kirana',
      shopName: shopName.trim(),
      shopNameHi: shopName.trim(),
      ownerName: ownerName.trim(),
      ownerNameHi: ownerName.trim(),
      location: cleanLoc,
      locationHi: cleanLoc,
      isDemo: false,
      createdAt: new Date().toISOString()
    };

    accounts.push(newAccount);
    this._writeAccounts(accounts);

    // Seed isolated demo data for this new account immediately
    this._seedUserData(newAccount);
    const user = this._setCurrentUser(newAccount);
    return { success: true, user };
  },

  async loginWithCredentials(phone, pin) {
    await this.ensureInitialized();
    const cleanPhone = normalizePhone10(phone);
    if (!/^\d{10}$/.test(cleanPhone)) {
      return { success: false, errorKey: 'login_err_phone' };
    }
    if (!/^\d{4}$/.test(String(pin || ''))) {
      return { success: false, errorKey: 'login_err_pin_format' };
    }

    const accounts = this._readAccounts();
    const account = accounts.find(a => normalizePhone10(a.phone) === cleanPhone);
    if (!account) {
      return { success: false, errorKey: 'login_err_not_found' };
    }

    const pinHash = await hashPinSha256(pin);
    if (account.pinHash !== pinHash) {
      return { success: false, errorKey: 'login_err_wrong_pin' };
    }

    this._ensureUserData(account);
    const user = this._setCurrentUser(account);
    return { success: true, user };
  },

  async loginDemo(role = 'kirana') {
    await this.ensureInitialized();
    const targetId = role === 'wholesaler' ? 'user_demo_wholesaler' : 'user_demo_kirana';
    const accounts = this._readAccounts();
    const account = accounts.find(a => a.id === targetId) || accounts[0];
    if (!account) return { success: false };
    this._ensureUserData(account);
    const user = this._setCurrentUser(account);
    return { success: true, user };
  },

  logoutUser() {
    this._setCurrentUser(null);
  },

  _getStorageKeyForUser(userId) {
    const uid = userId || (this.getCurrentUser()?.id) || 'user_demo_kirana';
    return `${USER_DATA_PREFIX}${uid}`;
  },

  _seedUserData(user) {
    const seed = window.DUKAAN_SEED;
    const data = {
      wholesalers: deepClone(seed.WHOLESALERS),
      products: deepClone(seed.PRODUCTS),
      inventory: deepClone(seed.createInitialInventory()).map(enrichInventoryItem),
      passbook: deepClone(seed.createInitialPassbook()),
      orders: deepClone(seed.createInitialOrders(user?.shopName)),
      _invSeededV2: true
    };
    localStorage.setItem(this._getStorageKeyForUser(user?.id), JSON.stringify(data));
    return data;
  },

  _ensureUserData(user = null) {
    const activeUser = user || this.getCurrentUser();
    const key = this._getStorageKeyForUser(activeUser?.id);
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        const seed = window.DUKAAN_SEED;
        if (parsed && !parsed._invSeededV2) {
          const existingInv = Array.isArray(parsed.inventory) ? parsed.inventory : [];
          const existingIds = new Set(existingInv.map(i => i.id));
          const extraItems = deepClone(seed.createInitialInventory()).filter(i => !existingIds.has(i.id));
          parsed.inventory = [...existingInv, ...extraItems].map(enrichInventoryItem);
          parsed._invSeededV2 = true;
          localStorage.setItem(key, JSON.stringify(parsed));
        }
        // Ensure wholesalers/products exist if schema upgraded
        if (parsed && Array.isArray(parsed.wholesalers) && Array.isArray(parsed.products) && parsed.products.length >= 60) {
          parsed.inventory = (parsed.inventory || []).map(enrichInventoryItem);
          return parsed;
        }
        // Upgrade older partial products/wholesalers smoothly while keeping user's inventory, passbook, orders
        if (parsed) {
          parsed.wholesalers = deepClone(seed.WHOLESALERS);
          parsed.products = deepClone(seed.PRODUCTS);
          parsed.inventory = (parsed.inventory || seed.createInitialInventory()).map(enrichInventoryItem);
          localStorage.setItem(key, JSON.stringify(parsed));
          return parsed;
        }
      }
    } catch (e) { }
    return this._seedUserData(activeUser);
  },

  _saveUserData(data) {
    const key = this._getStorageKeyForUser();
    localStorage.setItem(key, JSON.stringify(data));
  },

  // ================= SYSTEM / STATUS =================
  async getStatus() {
    await this.ensureInitialized();
    const data = this._ensureUserData();
    const user = this.getCurrentUser();
    return {
      connected: true,
      is_demo_mode: true,
      db_name: user ? `localStorage (${user.shopName})` : 'localStorage (demo)',
      message: 'All data is persisted locally per logged-in user in localStorage.',
      counts: {
        wholesalers: data.wholesalers.length,
        products: data.products.length,
        orders: data.orders.length,
        inventory: data.inventory.length,
        passbook: data.passbook.length
      }
    };
  },

  async resetSeed() {
    const user = this.getCurrentUser();
    this._seedUserData(user);
    return { success: true, status: await this.getStatus() };
  },

  async resetData() {
    return this.resetSeed();
  },

  // ================= VOICE / TEXT COMMAND PROCESSING =================
  async processVoice(transcript, language = 'auto', context = null) {
    const data = this._ensureUserData();
    if (window.DukaanParser && typeof window.DukaanParser.parse === 'function') {
      return window.DukaanParser.parse(transcript, data, language, context);
    }
    const res = await fetch('/api/voice/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language })
    });
    return res.json();
  },

  // ================= WHOLESALERS & CATALOG =================
  async getWholesalers(q = '', type = '') {
    const data = this._ensureUserData();
    let list = data.wholesalers || [];
    if (type && type !== 'all') {
      list = list.filter(w => w.supplier_type === type);
    }
    if (q) {
      const ql = q.toLowerCase();
      list = list.filter(w => {
        const hay = `${w.name} ${w.name_hindi} ${w.name_hinglish} ${(w.categories || []).join(' ')} ${(w.categories_hindi || []).join(' ')}`.toLowerCase();
        if (hay.includes(ql)) return true;
        // Also match if any product of this wholesaler matches q
        return (data.products || []).some(p =>
          p.wholesaler_id === w.id &&
          `${p.name_hinglish} ${p.name_hindi} ${(p.keywords || []).join(' ')}`.toLowerCase().includes(ql)
        );
      });
    }
    return { wholesalers: list, count: list.length };
  },

  async getWholesalerDetail(id) {
    const data = this._ensureUserData();
    const w = (data.wholesalers || []).find(item => item.id === id) || null;
    const products = (data.products || []).filter(p => p.wholesaler_id === id);
    return { wholesaler: w, products };
  },

  async getProducts(params = {}) {
    const data = this._ensureUserData();
    let list = data.products || [];
    if (params.wholesaler_id) list = list.filter(p => p.wholesaler_id === params.wholesaler_id);
    if (params.category) list = list.filter(p => p.category === params.category);
    if (params.q) {
      const q = params.q.toLowerCase();
      list = list.filter(p => `${p.name_hinglish} ${p.name_hindi} ${(p.keywords || []).join(' ')}`.toLowerCase().includes(q));
    }
    return { products: list, count: list.length };
  },

  async createProduct(productData) {
    const data = this._ensureUserData();
    const product = { id: `prod_${Date.now()}`, ...productData };
    data.products.unshift(product);
    this._saveUserData(data);
    return { success: true, product };
  },

  async updateProduct(id, updates) {
    const data = this._ensureUserData();
    const idx = data.products.findIndex(p => p.id === id);
    if (idx === -1) return { success: false, error: 'Product not found' };
    data.products[idx] = { ...data.products[idx], ...updates };
    this._saveUserData(data);
    return { success: true, product: data.products[idx] };
  },

  async deleteProduct(id) {
    const data = this._ensureUserData();
    data.products = data.products.filter(p => p.id !== id);
    this._saveUserData(data);
    return { success: true };
  },

  // ================= ORDERS =================
  async getOrders(params = {}) {
    const data = this._ensureUserData();
    let orders = data.orders || [];
    if (params.wholesaler_id) orders = orders.filter(o => o.wholesaler_id === params.wholesaler_id);
    if (params.status) orders = orders.filter(o => o.status === params.status);
    orders = [...orders].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    return { orders, count: orders.length };
  },

  async createOrder(orderPayload) {
    const data = this._ensureUserData();
    const user = this.getCurrentUser();
    const wId = orderPayload.wholesaler_id;
    const wholesaler = (data.wholesalers || []).find(w => w.id === wId);
    if (!wholesaler) {
      return { success: false, error: 'Wholesaler not found' };
    }

    // Support both { items: [{ product_id, quantity }] } and single-item { product_id, quantity }
    let rawItems = Array.isArray(orderPayload.items) ? orderPayload.items : [];
    if (!rawItems.length && orderPayload.product_id) {
      rawItems = [{ product_id: orderPayload.product_id, quantity: orderPayload.quantity || 1 }];
    }
    if (!rawItems.length) {
      return { success: false, error: 'At least one item is required' };
    }

    const validatedItems = [];
    let subtotal = 0;
    for (const reqItem of rawItems) {
      const qty = parseInt(reqItem.quantity, 10) || 0;
      if (qty <= 0) continue;
      const product = (data.products || []).find(p => p.id === reqItem.product_id);
      if (!product) continue;

      const moq = product.min_order_qty || 1;
      if (qty < moq && !orderPayload.bypass_moq) {
        return {
          success: false,
          error: `Minimum order quantity for ${product.name_hinglish} is ${moq}.`
        };
      }
      const unitPrice = Number(product.price_per_unit || 0);
      const totalPrice = unitPrice * qty;
      subtotal += totalPrice;
      validatedItems.push({
        product_id: product.id,
        name_hinglish: product.name_hinglish,
        name_hindi: product.name_hindi,
        quantity: qty,
        unit_hinglish: product.unit_hinglish || 'units',
        unit_hindi: product.unit_hindi || 'इकाई',
        unit_price: unitPrice,
        total_price: totalPrice
      });
    }

    if (!validatedItems.length) {
      return { success: false, error: 'No valid products selected' };
    }

    if (orderPayload.enforce_min_order_value && subtotal < (wholesaler.min_order_value || 0)) {
      return {
        success: false,
        error: `Minimum order value for ${wholesaler.name} is ₹${wholesaler.min_order_value}.`
      };
    }

    const nowIso = new Date().toISOString();
    const order = {
      id: `ORD-${String(Date.now()).slice(-6)}`,
      kirana_name: user?.shopName || 'Jai Durga Kirana Store',
      wholesaler_id: wholesaler.id,
      wholesaler_name: wholesaler.name,
      wholesaler_name_hindi: wholesaler.name_hindi,
      items: validatedItems,
      subtotal,
      delivery_fee: 0,
      total_amount: subtotal,
      status: 'placed',
      status_history: [
        {
          status: 'placed',
          timestamp: nowIso,
          note: 'Order placed',
          note_hindi: 'ऑर्डर दर्ज किया गया है',
          note_hinglish: 'Order placed with wholesaler'
        }
      ],
      created_via: orderPayload.created_via || 'app',
      created_at: nowIso,
      estimated_delivery: wholesaler.delivery_estimate || 'Same Day',
      estimated_delivery_hindi: wholesaler.delivery_estimate_hindi || 'आज ही'
    };

    data.orders.unshift(order);

    // Clear low-stock / expiry alerts for any inventory item replenished by this booking
    if (Array.isArray(data.inventory)) {
      const genericToks = new Set(['1kg', '2kg', '5kg', '10kg', '25kg', '30kg', '50kg', '100g', '200g', '400g', '500g', '1l', '15l', 'bag', 'bags', 'sack', 'pack', 'packs', 'packet', 'packets', 'carton', 'case', 'tin', 'tins', 'box', 'crate', 'bottle', 'bottles', 'super', 'fine', 'pure', 'fresh', 'desi', 'shuddh', 'premium', 'special', 'royal', 'sharma', 'gupta', 'bharat', 'laxmi', 'haldiram', 'bikanervala', 'everest', 'mdh', 'fortune', 'madhur', 'tata', 'amul', 'britannia', 'parle', 'nestle', 'dettol', 'colgate', 'surf', 'quick', 'wash', 'original', 'strong', 'teeth', 'powder', 'mix', 'masala']);
      const getCoreTokens = (str, kws = []) => {
        const raw = `${str || ''} ${(kws || []).join(' ')}`.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
        return [...new Set(raw.split(/\s+/).filter(t => t.length >= 3 && !genericToks.has(t)))];
      };
      const freshExpiry = window.DUKAAN_SEED.relativeIsoDate(90);

      for (const ordered of validatedItems) {
        const prodObj = (data.products || []).find(p => p.id === ordered.product_id);
        const prodTokens = getCoreTokens(ordered.name_hinglish, prodObj?.keywords || []);
        data.inventory = data.inventory.map(inv => {
          if (prodObj?.category === 'namkeen' && inv.category !== 'namkeen') return inv;
          if (prodObj?.category === 'sweets' && inv.category !== 'sweets') return inv;
          const invTokens = getCoreTokens(inv.name_hinglish);
          const overlap = prodTokens.some(pt => invTokens.includes(pt));
          if (!overlap) return inv;
          const threshold = Number(inv.low_stock_threshold ?? 5);
          const cur = Number(inv.current_stock ?? 0);
          const minReplenish = Math.max(ordered.quantity, (threshold - cur) + 8);
          const nextStock = cur + minReplenish;
          const updatedInv = {
            ...inv,
            current_stock: nextStock,
            expiry_date: isWithinDays(inv.expiry_date, 7) ? freshExpiry : inv.expiry_date
          };
          return enrichInventoryItem(updatedInv);
        });
      }
    }

    this._saveUserData(data);
    return { success: true, order };
  },

  async updateOrderStatus(orderId, status, noteEn = '', noteHi = '') {
    const data = this._ensureUserData();
    const order = (data.orders || []).find(o => o.id === orderId);
    if (!order) return { success: false, error: 'Order not found' };

    order.status = status;
    order.status_history = order.status_history || [];
    order.status_history.push({
      status,
      timestamp: new Date().toISOString(),
      note: noteEn || status,
      note_hinglish: noteEn || status,
      note_hindi: noteHi || noteEn || status
    });
    this._saveUserData(data);
    return { success: true, order };
  },

  // ================= INVENTORY / STOCK =================
  async getInventory(params = {}) {
    const data = this._ensureUserData();
    let items = (data.inventory || []).map(enrichInventoryItem);

    if (params.filter === 'low' || params.filter === 'low_stock') {
      items = items.filter(i => i.is_low_stock);
    } else if (params.filter === 'expiring' || params.filter === 'expiring_soon') {
      items = items.filter(i => i.is_expiring_soon);
    }
    if (params.q) {
      const q = params.q.toLowerCase();
      items = items.filter(i => `${i.name_hinglish} ${i.name_hindi} ${i.category}`.toLowerCase().includes(q));
    }

    const allEnriched = (data.inventory || []).map(enrichInventoryItem);
    return {
      items,
      count: items.length,
      low_stock_count: allEnriched.filter(i => i.is_low_stock).length,
      expiring_soon_count: allEnriched.filter(i => i.is_expiring_soon).length
    };
  },

  async addInventoryItem(itemData) {
    const data = this._ensureUserData();
    const newItem = enrichInventoryItem({
      id: `inv_${Date.now()}`,
      name_hinglish: itemData.name,
      name_hindi: itemData.nameHi || itemData.name,
      category: itemData.category || 'general',
      current_stock: Number(itemData.quantity ?? 0),
      unit_hinglish: itemData.unit || 'packets',
      unit_hindi: itemData.unitHi || itemData.unit || 'पैकेट',
      low_stock_threshold: Number(itemData.lowStockLimit ?? 5),
      cost_price: Number(itemData.price ?? 0),
      selling_price: Number(itemData.sellingPrice ?? Math.round(Number(itemData.price ?? 0) * 1.15)),
      expiry_date: itemData.expiryDate || window.DUKAAN_SEED.relativeIsoDate(90),
      batch_no: itemData.batchNo || `DS-${String(Date.now()).slice(-4)}`,
      supplier_wholesaler: itemData.supplier || 'Local Supplier'
    });
    data.inventory.unshift(newItem);
    this._saveUserData(data);
    return { success: true, item: newItem };
  },

  async updateInventoryItem(itemId, updates) {
    const data = this._ensureUserData();
    const idx = data.inventory.findIndex(i => i.id === itemId);
    if (idx === -1) return { success: false, error: 'Item not found' };
    const existing = data.inventory[idx];
    const merged = enrichInventoryItem({
      ...existing,
      name_hinglish: updates.name !== undefined ? updates.name : existing.name_hinglish,
      name_hindi: updates.nameHi !== undefined ? updates.nameHi : (updates.name !== undefined ? updates.name : existing.name_hindi),
      current_stock: updates.quantity !== undefined ? Number(updates.quantity) : existing.current_stock,
      unit_hinglish: updates.unit !== undefined ? updates.unit : existing.unit_hinglish,
      unit_hindi: updates.unitHi !== undefined ? updates.unitHi : (updates.unit !== undefined ? updates.unit : existing.unit_hindi),
      cost_price: updates.price !== undefined ? Number(updates.price) : existing.cost_price,
      selling_price: updates.sellingPrice !== undefined ? Number(updates.sellingPrice) : existing.selling_price,
      low_stock_threshold: updates.lowStockLimit !== undefined ? Number(updates.lowStockLimit) : existing.low_stock_threshold,
      expiry_date: updates.expiryDate !== undefined ? updates.expiryDate : existing.expiry_date,
      supplier_wholesaler: updates.supplier !== undefined ? updates.supplier : existing.supplier_wholesaler
    });
    data.inventory[idx] = merged;
    this._saveUserData(data);
    return { success: true, item: merged };
  },

  async updateInventoryStock(itemId, currentStock) {
    return this.updateInventoryItem(itemId, { quantity: currentStock });
  },

  async restockInventoryItem(itemId, addQty) {
    const data = this._ensureUserData();
    const item = data.inventory.find(i => i.id === itemId);
    if (!item) return { success: false, error: 'Item not found' };
    const nextQty = Math.max(0, Number(item.current_stock || 0) + Number(addQty || 0));
    return this.updateInventoryItem(itemId, { quantity: nextQty });
  },

  async deleteInventoryItem(itemId) {
    const data = this._ensureUserData();
    data.inventory = data.inventory.filter(i => i.id !== itemId);
    this._saveUserData(data);
    return { success: true };
  },

  // ================= PASSBOOK / KHATA =================
  async getPassbook(q = '') {
    const data = this._ensureUserData();
    let customers = data.passbook || [];
    if (q) {
      const ql = q.toLowerCase();
      customers = customers.filter(c =>
        `${c.customer_name} ${c.customer_name_hindi || ''} ${c.phone || ''}`.toLowerCase().includes(ql)
      );
    }
    const totalUdhaar = customers.reduce((s, c) => s + Number(c.udhaar_balance || 0), 0);
    return { customers, count: customers.length, total_udhaar_outstanding: totalUdhaar };
  },

  async addCustomer({ name, phone, amount = 0, items = '', dueDate = '' }) {
    const data = this._ensureUserData();
    const cleanPhone = normalizePhone10(phone) || '9000000099';
    const balance = Math.max(0, Number(amount || 0));
    const borrowed = items && items.trim()
      ? [{ item_hinglish: items.trim(), item_en: items.trim(), item_hi: items.trim(), item_hindi: items.trim() }]
      : [];

    const customer = {
      id: `cust_${Date.now()}`,
      customer_name: name.trim(),
      customer_name_hindi: name.trim(),
      customer_name_hinglish: name.trim(),
      phone: formatFakePhone(cleanPhone),
      address: '',
      udhaar_balance: balance,
      due_date: dueDate || window.DUKAAN_SEED.relativeIsoDate(7),
      last_transaction_date: window.DUKAAN_SEED.relativeIsoDate(0),
      status: balance === 0 ? 'all_cleared' : 'active',
      borrowed_items: borrowed,
      payment_history: []
    };
    data.passbook.unshift(customer);
    this._saveUserData(data);
    return { success: true, customer };
  },

  async updateCustomer(customerId, { name, phone, amount, items, dueDate }) {
    const data = this._ensureUserData();
    const idx = data.passbook.findIndex(c => c.id === customerId);
    if (idx === -1) return { success: false, error: 'Customer not found' };
    const existing = data.passbook[idx];
    const cleanPhone = phone !== undefined ? (normalizePhone10(phone) || existing.phone) : existing.phone;
    const balance = amount !== undefined ? Math.max(0, Number(amount)) : existing.udhaar_balance;
    let borrowed = existing.borrowed_items || [];
    if (items !== undefined) {
      const trimmed = items.trim();
      borrowed = trimmed
        ? [{ item_hinglish: trimmed, item_en: trimmed, item_hi: trimmed, item_hindi: trimmed }]
        : [];
    }

    data.passbook[idx] = {
      ...existing,
      customer_name: name !== undefined ? name.trim() : existing.customer_name,
      customer_name_hindi: name !== undefined ? name.trim() : existing.customer_name_hindi,
      customer_name_hinglish: name !== undefined ? name.trim() : existing.customer_name_hinglish,
      phone: formatFakePhone(cleanPhone),
      udhaar_balance: balance,
      due_date: dueDate || existing.due_date,
      status: balance === 0 ? 'all_cleared' : 'active',
      borrowed_items: borrowed
    };
    this._saveUserData(data);
    return { success: true, customer: data.passbook[idx] };
  },

  async deleteCustomer(customerId) {
    const data = this._ensureUserData();
    data.passbook = data.passbook.filter(c => c.id !== customerId);
    this._saveUserData(data);
    return { success: true };
  },

  async addUdhaar(customerId, amount, itemsText = '', dueDate = '') {
    const data = this._ensureUserData();
    const cust = data.passbook.find(c => c.id === customerId);
    if (!cust) return { success: false, error: 'Customer not found' };
    const amt = Math.max(0, Number(amount || 0));
    cust.udhaar_balance = Number(cust.udhaar_balance || 0) + amt;
    cust.status = cust.udhaar_balance === 0 ? 'all_cleared' : 'active';
    cust.last_transaction_date = window.DUKAAN_SEED.relativeIsoDate(0);
    if (dueDate) cust.due_date = dueDate;
    if (itemsText && itemsText.trim()) {
      cust.borrowed_items = cust.borrowed_items || [];
      cust.borrowed_items.push({
        item_hinglish: itemsText.trim(),
        item_en: itemsText.trim(),
        item_hi: itemsText.trim(),
        item_hindi: itemsText.trim()
      });
    }
    // Move updated customer to the top so Home dashboard immediately highlights them
    data.passbook = [cust, ...data.passbook.filter(c => c.id !== customerId)];
    this._saveUserData(data);
    return { success: true, customer: cust };
  },

  async recordPayment(customerId, amount, note = 'Cash payment', method = 'Cash') {
    const data = this._ensureUserData();
    const cust = data.passbook.find(c => c.id === customerId);
    if (!cust) return { success: false, error: 'Customer not found' };
    const amt = Math.max(0, Number(amount || 0));
    cust.udhaar_balance = Math.max(0, Number(cust.udhaar_balance || 0) - amt);
    cust.status = cust.udhaar_balance === 0 ? 'all_cleared' : 'active';
    cust.last_transaction_date = window.DUKAAN_SEED.relativeIsoDate(0);
    cust.payment_history = cust.payment_history || [];
    cust.payment_history.push({
      date: window.DUKAAN_SEED.relativeIsoDate(0),
      amount: amt,
      method,
      note
    });
    this._saveUserData(data);
    return { success: true, customer: cust };
  },

  async markCustomerPaid(customerId) {
    const data = this._ensureUserData();
    const cust = data.passbook.find(c => c.id === customerId);
    if (!cust) return { success: false, error: 'Customer not found' };
    const prev = Number(cust.udhaar_balance || 0);
    if (prev > 0) {
      return this.recordPayment(customerId, prev, 'Marked as fully paid', 'Cash');
    }
    cust.status = 'all_cleared';
    this._saveUserData(data);
    return { success: true, customer: cust };
  },

  async getWhatsAppPreview(customerId) {
    const data = this._ensureUserData();
    const user = this.getCurrentUser();
    const shopName = user?.shopName || 'Jai Durga Kirana Store';
    const shopNameHi = user?.shopNameHi || shopName;
    const entry = data.passbook.find(c => c.id === customerId);
    if (!entry) return { error: 'Customer not found' };
    const bal = Number(entry.udhaar_balance || 0);
    if (bal <= 0) {
      return {
        customer_id: entry.id,
        customer_name: entry.customer_name,
        customer_name_hindi: entry.customer_name_hindi,
        balance: 0,
        error: 'Balance is ₹0 (already cleared)',
        message_hinglish: `${entry.customer_name} ji has ₹0 pending balance (account already cleared).`,
        message_hindi: `${entry.customer_name_hindi || entry.customer_name} जी का ₹0 उधार बाकी है (खाता पहले ही चुकता है)।`,
        is_simulated: true
      };
    }
    return {
      customer_id: entry.id,
      customer_name: entry.customer_name,
      customer_name_hindi: entry.customer_name_hindi,
      balance: bal,
      message_hinglish: `Namaste ${entry.customer_name} ji, reminder from ${shopName}: balance ₹${bal} is pending. Please clear at your convenience. Thank you!`,
      message_hindi: `नमस्ते ${entry.customer_name_hindi || entry.customer_name} जी, ${shopNameHi} से आपका ₹${bal} उधार बाकी है। कृपया समय पर भुगतान करें। धन्यवाद!`,
      is_simulated: true
    };
  }
};
