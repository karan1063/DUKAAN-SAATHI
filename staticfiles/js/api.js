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
const B2B_ORDERS_KEY = 'dukaansaathi_b2b_orders_v1';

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

function getDiffDaysFromToday(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function isWithinDays(dateStr, days) {
  const diffDays = getDiffDaysFromToday(dateStr);
  return diffDays !== null && diffDays <= days;
}

function _unitToHindi(u) {
  if (window.DUKAAN_SEED && typeof window.DUKAAN_SEED.unitToHindiLabel === 'function') {
    return window.DUKAAN_SEED.unitToHindiLabel(u);
  }
  return u || 'पैकेट';
}

function enrichInventoryItem(item) {
  const catItem = (item && item.productId && typeof window !== 'undefined' && window.MASTER_CATALOG_BY_ID)
    ? window.MASTER_CATALOG_BY_ID[item.productId]
    : null;

  const stock = Number(item.qty !== undefined ? item.qty : (item.current_stock ?? 0));
  const threshold = Number(
    item.reorderLevel !== undefined ? item.reorderLevel : (item.low_stock_threshold ?? catItem?.reorderLevel ?? 8)
  );
  const expiryDate = item.expiryDate || item.expiry_date || '';
  const diffDays = getDiffDaysFromToday(expiryDate);
  const isExpired = diffDays !== null && diffDays < 0;
  const alertSuppressed = !!item.alert_cleared_by_order;
  const isExp = !alertSuppressed && diffDays !== null && diffDays <= 7;
  const isOut = stock <= 0;
  const isLow = !alertSuppressed && stock <= threshold;

  const nameEn = item.name_hinglish || item.customName || catItem?.name || item.productId || 'Item';
  const nameHi = item.name_hindi || item.customNameHi || catItem?.name_hi || nameEn;
  const unitEn = item.unit_hinglish || item.customUnit || catItem?.unit || 'pkt';
  const unitHi = item.unit_hindi || item.customUnitHi || _unitToHindi(unitEn);
  const cost = Number(item.costPrice !== undefined ? item.costPrice : (item.cost_price ?? (catItem ? Math.round(catItem.mrp * 0.87) : 0)));
  const sell = Number(item.sellingPrice !== undefined ? item.sellingPrice : (item.selling_price ?? catItem?.mrp ?? cost));
  const cat = item.category || catItem?.category || 'General';
  const catHi = item.category_hi || catItem?.category_hi || cat;
  const subcat = item.subcategory || catItem?.subcategory || '';
  const brand = item.brand || catItem?.brand || '';
  const icon = item.icon || catItem?.icon || '📦';
  const supplier = item.supplier || item.supplier_wholesaler || 'Gupta Kirana Wholesale';
  const searchStr = catItem?._search
    || `${nameEn} ${nameHi} ${brand} ${cat} ${catHi} ${subcat}`.toLowerCase();

  return {
    id: item.id || (item.productId ? `stk_${item.productId}` : `inv_${Date.now()}`),
    productId: item.productId || null,
    name_hinglish: nameEn,
    name_hindi: nameHi,
    brand,
    size: item.size || catItem?.size || '',
    icon,
    category: cat,
    category_hi: catHi,
    subcategory: subcat,
    current_stock: stock,
    qty: stock,
    unit_hinglish: unitEn,
    unit_hindi: unitHi,
    low_stock_threshold: threshold,
    reorderLevel: threshold,
    mrp: catItem?.mrp || sell,
    cost_price: cost,
    costPrice: cost,
    selling_price: sell,
    sellingPrice: sell,
    expiry_date: expiryDate,
    expiryDate,
    supplier_wholesaler: supplier,
    supplier,
    batch_no: item.batch_no || (item.productId ? `DS-${String(item.productId).slice(-4).toUpperCase()}` : 'DS-CUST'),
    pending_order_qty: Number(item.pending_order_qty || 0),
    alert_cleared_by_order: !!item.alert_cleared_by_order,
    is_out_of_stock: isOut,
    is_low_stock: isLow,
    is_expired: isExpired,
    is_expiring_soon: isExp,
    is_expiring_7_days: isExp,
    _search: searchStr
  };
}

function compactInventoryRecord(item) {
  if (item.productId && (typeof window === 'undefined' || !window.MASTER_CATALOG_BY_ID || window.MASTER_CATALOG_BY_ID[item.productId])) {
    const rec = {
      id: item.id || `stk_${item.productId}`,
      productId: item.productId,
      qty: Number(item.qty !== undefined ? item.qty : (item.current_stock ?? 0)),
      costPrice: Number(item.costPrice !== undefined ? item.costPrice : (item.cost_price ?? 0)),
      sellingPrice: Number(item.sellingPrice !== undefined ? item.sellingPrice : (item.selling_price ?? 0)),
      expiryDate: item.expiryDate || item.expiry_date || '',
      reorderLevel: Number(item.reorderLevel !== undefined ? item.reorderLevel : (item.low_stock_threshold ?? 8)),
      supplier: item.supplier || item.supplier_wholesaler || 'Gupta Kirana Wholesale'
    };
    if (item.pending_order_qty) rec.pending_order_qty = Number(item.pending_order_qty);
    if (item.alert_cleared_by_order) rec.alert_cleared_by_order = true;
    return rec;
  }
  const rec = {
    id: item.id || `inv_${Date.now()}`,
    customName: item.name_hinglish || item.customName || 'Item',
    customNameHi: item.name_hindi || item.customNameHi || item.name_hinglish || 'Item',
    category: item.category || 'General',
    qty: Number(item.qty !== undefined ? item.qty : (item.current_stock ?? 0)),
    customUnit: item.unit_hinglish || item.customUnit || 'packet',
    customUnitHi: item.unit_hindi || item.customUnitHi || _unitToHindi(item.unit_hinglish || 'packet'),
    reorderLevel: Number(item.reorderLevel !== undefined ? item.reorderLevel : (item.low_stock_threshold ?? 5)),
    costPrice: Number(item.costPrice !== undefined ? item.costPrice : (item.cost_price ?? 0)),
    sellingPrice: Number(item.sellingPrice !== undefined ? item.sellingPrice : (item.selling_price ?? 0)),
    expiryDate: item.expiryDate || item.expiry_date || '',
    supplier: item.supplier || item.supplier_wholesaler || 'General Store'
  };
  if (item.pending_order_qty) rec.pending_order_qty = Number(item.pending_order_qty);
  if (item.alert_cleared_by_order) rec.alert_cleared_by_order = true;
  return rec;
}

const API = {
  _initPromise: null,
  _catalogLoadPromise: null,
  _wholesalerIndexCache: null,
  _sessionUser: null,

  async ensureInitialized() {
    if (!this._initPromise) {
      // Clear any legacy persistent login token from localStorage so opening the app always starts at the login screen
      try { localStorage.removeItem(CURRENT_USER_KEY); } catch (e) {}
      this._initPromise = this._seedDefaultAccounts();
    }
    return this._initPromise;
  },

  ensureCatalogLoaded() {
    const g = typeof window !== 'undefined' ? window : globalThis;
    if (g.MASTER_CATALOG && Array.isArray(g.MASTER_CATALOG) && g.MASTER_CATALOG.length > 0) {
      return Promise.resolve(g.MASTER_CATALOG);
    }
    if (this._catalogLoadPromise) return this._catalogLoadPromise;
    if (typeof document === 'undefined') {
      return Promise.resolve(g.MASTER_CATALOG || []);
    }
    this._catalogLoadPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector('script[data-master-catalog]');
      if (existingScript) {
        if (g.MASTER_CATALOG) { resolve(g.MASTER_CATALOG); return; }
        existingScript.addEventListener('load', () => resolve(g.MASTER_CATALOG || []));
        existingScript.addEventListener('error', (err) => reject(err));
        return;
      }
      const s = document.createElement('script');
      s.src = '/static/js/catalog_data.js?v=202612030010';
      s.async = true;
      s.setAttribute('data-master-catalog', '1');
      s.onload = () => {
        this._wholesalerIndexCache = null;
        resolve(g.MASTER_CATALOG || []);
      };
      s.onerror = (err) => {
        this._catalogLoadPromise = null;
        reject(new Error('Failed to load master catalog'));
      };
      document.head.appendChild(s);
    });
    return this._catalogLoadPromise;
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
    if (this._sessionUser) return this._sessionUser;
    try {
      const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CURRENT_USER_KEY) : null;
      if (raw) {
        this._sessionUser = JSON.parse(raw);
        return this._sessionUser;
      }
      return null;
    } catch (e) {
      return null;
    }
  },

  _setCurrentUser(account) {
    try { localStorage.removeItem(CURRENT_USER_KEY); } catch (e) {}
    if (!account) {
      this._sessionUser = null;
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(CURRENT_USER_KEY);
          sessionStorage.removeItem('dukaan_logged_in');
          sessionStorage.removeItem('dukaan_role');
        }
      } catch (e) {}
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
    this._sessionUser = safeUser;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
        sessionStorage.setItem('dukaan_logged_in', 'true');
        sessionStorage.setItem('dukaan_role', safeUser.role);
      }
    } catch (e) {}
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

  getWholesalerIdForUser(user = null) {
    const u = user || this.getCurrentUser();
    if (!u || u.role !== 'wholesaler') return null;
    if (u.id === 'user_demo_wholesaler') return 'wholesaler_sharma';
    const seedW = window.DUKAAN_SEED?.WHOLESALERS || [];
    const sName = String(u.shopName || '').toLowerCase().trim();
    const matched = seedW.find(w =>
      String(w.name || '').toLowerCase().trim() === sName ||
      String(w.name_hinglish || '').toLowerCase().trim() === sName
    );
    return matched ? matched.id : 'wholesaler_sharma';
  },

  _readB2BOrders() {
    try {
      const raw = localStorage.getItem(B2B_ORDERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  _writeB2BOrders(list) {
    try {
      localStorage.setItem(B2B_ORDERS_KEY, JSON.stringify(list || []));
    } catch (e) {}
  },

  _seedUserData(user) {
    const seed = window.DUKAAN_SEED;
    const g = typeof window !== 'undefined' ? window : globalThis;
    const hasCatalog = Array.isArray(g.MASTER_CATALOG) && g.MASTER_CATALOG.length > 0;
    const isWholesaler = user?.role === 'wholesaler';
    const wId = isWholesaler ? this.getWholesalerIdForUser(user) : null;

    if (isWholesaler) {
      const whInv = hasCatalog && typeof seed.createWholesalerWarehouseStock === 'function'
        ? seed.createWholesalerWarehouseStock(g.MASTER_CATALOG, wId)
        : [];
      const data = {
        wholesalers: deepClone(seed.WHOLESALERS),
        customProducts: [],
        inventory: whInv,
        passbook: deepClone(seed.createInitialWholesalerPassbook ? seed.createInitialWholesalerPassbook() : []),
        orders: deepClone(seed.createInitialWholesalerOrders ? seed.createInitialWholesalerOrders(user?.shopName, wId) : []),
        _invCatalogSeededV3: hasCatalog,
        _invSeededV2: true,
        _roleDataVersion: 'wholesaler_v1'
      };
      localStorage.setItem(this._getStorageKeyForUser(user?.id), JSON.stringify(data));
      return data;
    }

    const starterInv = hasCatalog && typeof seed.createStarterInventoryFromCatalog === 'function'
      ? seed.createStarterInventoryFromCatalog(g.MASTER_CATALOG)
      : deepClone(seed.createInitialInventory()).map(compactInventoryRecord);

    const data = {
      wholesalers: deepClone(seed.WHOLESALERS),
      customProducts: [],
      inventory: starterInv,
      passbook: deepClone(seed.createInitialPassbook()),
      orders: deepClone(seed.createInitialOrders(user?.shopName)),
      _invCatalogSeededV3: hasCatalog,
      _invSeededV2: true,
      _roleDataVersion: 'kirana_v1'
    };
    localStorage.setItem(this._getStorageKeyForUser(user?.id), JSON.stringify(data));
    return data;
  },

  _ensureUserData(user = null) {
    const activeUser = user || this.getCurrentUser();
    const key = this._getStorageKeyForUser(activeUser?.id);
    const seed = window.DUKAAN_SEED;
    const g = typeof window !== 'undefined' ? window : globalThis;
    const hasCatalog = Array.isArray(g.MASTER_CATALOG) && g.MASTER_CATALOG.length > 0;
    const isWholesaler = activeUser?.role === 'wholesaler';

    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);

        // Migrate any wholesaler account that still had legacy Kirana seed data cleanly
        if (isWholesaler && parsed && parsed._roleDataVersion !== 'wholesaler_v1') {
          return this._seedUserData(activeUser);
        }

        let dirty = false;

        // Drop bloated legacy products array from localStorage (use dynamic catalog index instead)
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          if (!Array.isArray(parsed.customProducts)) parsed.customProducts = [];
          delete parsed.products;
          dirty = true;
        }
        if (parsed && (!Array.isArray(parsed.wholesalers) || parsed.wholesalers.length < seed.WHOLESALERS.length)) {
          parsed.wholesalers = deepClone(seed.WHOLESALERS);
          dirty = true;
        }

        if (parsed && hasCatalog && !parsed._invCatalogSeededV3) {
          if (isWholesaler && typeof seed.createWholesalerWarehouseStock === 'function') {
            const wId = this.getWholesalerIdForUser(activeUser);
            parsed.inventory = seed.createWholesalerWarehouseStock(g.MASTER_CATALOG, wId);
            parsed._invCatalogSeededV3 = true;
            parsed._invSeededV2 = true;
            dirty = true;
          } else if (!isWholesaler && typeof seed.createStarterInventoryFromCatalog === 'function') {
            const existingInv = Array.isArray(parsed.inventory) ? parsed.inventory : [];
            const legacySeedIds = new Set((seed.createInitialInventory() || []).map(x => x.id));
            const customKept = existingInv
              .filter(x => !legacySeedIds.has(x.id))
              .map(compactInventoryRecord);
            const customPids = new Set(customKept.map(x => x.productId).filter(Boolean));
            const starter = seed.createStarterInventoryFromCatalog(g.MASTER_CATALOG)
              .filter(x => !customPids.has(x.productId));
            parsed.inventory = [...customKept, ...starter];
            parsed._invCatalogSeededV3 = true;
            parsed._invSeededV2 = true;
            dirty = true;
          }
        }

        if (dirty && parsed) {
          localStorage.setItem(key, JSON.stringify(parsed));
        }
        if (parsed) {
          return parsed;
        }
      }
    } catch (e) { }
    return this._seedUserData(activeUser);
  },

  _saveUserData(data) {
    const key = this._getStorageKeyForUser();
    const copy = {
      ...data,
      inventory: (data.inventory || []).map(compactInventoryRecord)
    };
    delete copy.products;
    localStorage.setItem(key, JSON.stringify(copy));
  },

  _getWholesalerIndex() {
    const g = typeof window !== 'undefined' ? window : globalThis;
    const seed = window.DUKAAN_SEED;
    if (Array.isArray(g.MASTER_CATALOG) && g.MASTER_CATALOG.length > 0 && typeof seed.buildWholesalerCatalogIndex === 'function') {
      if (!this._wholesalerIndexCache || this._wholesalerIndexCache._len !== g.MASTER_CATALOG.length) {
        const idx = seed.buildWholesalerCatalogIndex(g.MASTER_CATALOG);
        idx._len = g.MASTER_CATALOG.length;
        this._wholesalerIndexCache = idx;
      }
      return this._wholesalerIndexCache;
    }
    // Fallback to compact seed.PRODUCTS if catalog isn't loaded yet
    const byWholesaler = Object.create(null);
    const byProduct = Object.create(null);
    for (const p of (seed.PRODUCTS || [])) {
      if (!byWholesaler[p.wholesaler_id]) byWholesaler[p.wholesaler_id] = [];
      byWholesaler[p.wholesaler_id].push(p);
      byProduct[p.id] = [p];
    }
    return { byWholesaler, byProduct, _len: 0 };
  },

  // ================= SYSTEM / STATUS =================
  async getStatus() {
    await this.ensureInitialized();
    const data = this._ensureUserData();
    const user = this.getCurrentUser();
    const idx = this._getWholesalerIndex();
    const totalProducts = Object.values(idx.byProduct || {}).length || (window.DUKAAN_SEED?.PRODUCTS?.length || 0);
    return {
      connected: true,
      is_demo_mode: true,
      db_name: user ? `localStorage (${user.shopName})` : 'localStorage (demo)',
      message: 'All data is persisted locally per logged-in user in localStorage.',
      counts: {
        wholesalers: (data.wholesalers || []).length,
        products: totalProducts,
        orders: (data.orders || []).length,
        inventory: (data.inventory || []).length,
        passbook: (data.passbook || []).length
      }
    };
  },

  async resetSeed() {
    await this.ensureCatalogLoaded().catch(() => []);
    const user = this.getCurrentUser();
    this._seedUserData(user);
    return { success: true, status: await this.getStatus() };
  },

  async resetData() {
    return this.resetSeed();
  },

  // ================= VOICE / TEXT COMMAND PROCESSING =================
  async processVoice(transcript, language = 'auto', context = null) {
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const hydratedData = {
      ...data,
      inventory: (data.inventory || []).map(enrichInventoryItem),
      products: this._getWholesalerIndex().byProduct ? Object.values(this._getWholesalerIndex().byWholesaler || {}).flat() : (window.DUKAAN_SEED?.PRODUCTS || [])
    };
    if (window.DukaanParser && typeof window.DukaanParser.parse === 'function') {
      return window.DukaanParser.parse(transcript, hydratedData, language, context);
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
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const idx = this._getWholesalerIndex();
    let list = (data.wholesalers || []).map(w => ({
      ...w,
      product_count: (idx.byWholesaler[w.id] || []).length + (data.customProducts || []).filter(p => p.wholesaler_id === w.id).length
    }));
    if (type && type !== 'all') {
      list = list.filter(w => w.supplier_type === type);
    }
    if (q) {
      const ql = q.toLowerCase();
      list = list.filter(w => {
        const hay = `${w.name} ${w.name_hindi} ${w.name_hinglish} ${(w.categories || []).join(' ')} ${(w.categories_hindi || []).join(' ')}`.toLowerCase();
        if (hay.includes(ql)) return true;
        const wProds = idx.byWholesaler[w.id] || [];
        return wProds.some(p => (p._search || `${p.name_hinglish} ${p.name_hindi}`).toLowerCase().includes(ql));
      });
    }
    return { wholesalers: list, count: list.length };
  },

  async getWholesalerDetail(id) {
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const idx = this._getWholesalerIndex();
    const w = (data.wholesalers || []).find(item => item.id === id) || null;
    const catalogProds = idx.byWholesaler[id] || [];
    const customProds = (data.customProducts || []).filter(p => p.wholesaler_id === id);
    return { wholesaler: w, products: [...customProds, ...catalogProds] };
  },

  async getProducts(params = {}) {
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const idx = this._getWholesalerIndex();
    let list = [];
    if (params.wholesaler_id) {
      list = [...(data.customProducts || []).filter(p => p.wholesaler_id === params.wholesaler_id), ...(idx.byWholesaler[params.wholesaler_id] || [])];
    } else {
      list = [...(data.customProducts || []), ...Object.values(idx.byWholesaler || {}).flat()];
    }
    if (params.category) list = list.filter(p => p.category === params.category);
    if (params.q) {
      const q = params.q.toLowerCase();
      list = list.filter(p => (p._search || `${p.name_hinglish} ${p.name_hindi}`).toLowerCase().includes(q));
    }
    return { products: list, count: list.length };
  },

  async createProduct(productData) {
    const data = this._ensureUserData();
    if (!Array.isArray(data.customProducts)) data.customProducts = [];
    const product = { id: `prod_${Date.now()}`, ...productData };
    data.customProducts.unshift(product);
    this._saveUserData(data);
    return { success: true, product };
  },

  async updateProduct(id, updates) {
    const data = this._ensureUserData();
    if (!Array.isArray(data.customProducts)) data.customProducts = [];
    const idx = data.customProducts.findIndex(p => p.id === id);
    if (idx === -1) return { success: false, error: 'Product not found' };
    data.customProducts[idx] = { ...data.customProducts[idx], ...updates };
    this._saveUserData(data);
    return { success: true, product: data.customProducts[idx] };
  },

  async deleteProduct(id) {
    const data = this._ensureUserData();
    data.customProducts = (data.customProducts || []).filter(p => p.id !== id);
    this._saveUserData(data);
    return { success: true };
  },

  // ================= ORDERS =================
  async getOrders(params = {}) {
    const data = this._ensureUserData();
    const user = this.getCurrentUser();
    let orders = [...(data.orders || [])];

    if (user?.role === 'wholesaler') {
      const myWId = this.getWholesalerIdForUser(user);
      const b2bAll = this._readB2BOrders().filter(o => o.wholesaler_id === myWId);
      const seenIds = new Set(orders.map(o => o.id));
      for (const b2bOrd of b2bAll) {
        if (!seenIds.has(b2bOrd.id)) {
          orders.push({ ...b2bOrd, order_direction: 'incoming' });
        } else {
          // Prefer latest synced status from shared B2B dispatch registry
          orders = orders.map(o => o.id === b2bOrd.id ? { ...o, status: b2bOrd.status, status_history: b2bOrd.status_history || o.status_history } : o);
        }
      }
    } else if (user) {
      // Sync any status updates triggered by the Wholesaler back into Kirana's order view
      const b2bAll = this._readB2BOrders().filter(o => !o.kirana_id || o.kirana_id === user.id);
      if (b2bAll.length) {
        orders = orders.map(o => {
          const synced = b2bAll.find(b => b.id === o.id);
          return synced ? { ...o, status: synced.status, status_history: synced.status_history || o.status_history } : o;
        });
      }
    }

    if (params.wholesaler_id) orders = orders.filter(o => o.wholesaler_id === params.wholesaler_id);
    if (params.status) orders = orders.filter(o => o.status === params.status);
    orders = [...orders].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    return { orders, count: orders.length };
  },

  async createOrder(orderPayload) {
    await this.ensureCatalogLoaded().catch(() => []);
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

    const idx = this._getWholesalerIndex();
    const wProds = [...(data.customProducts || []).filter(p => p.wholesaler_id === wId), ...(idx.byWholesaler[wId] || [])];
    const wProdMap = Object.create(null);
    for (const p of wProds) {
      wProdMap[p.id] = p;
      if (p.productId) wProdMap[p.productId] = p;
    }

    const validatedItems = [];
    let subtotal = 0;
    for (const reqItem of rawItems) {
      const qty = parseInt(reqItem.quantity, 10) || 0;
      if (qty <= 0) continue;
      let product = wProdMap[reqItem.product_id];
      if (!product && typeof window !== 'undefined' && window.MASTER_CATALOG_BY_ID && window.MASTER_CATALOG_BY_ID[reqItem.product_id]) {
        const mc = window.MASTER_CATALOG_BY_ID[reqItem.product_id];
        const unitPrice = window.DUKAAN_SEED.computeWholesalePrice(mc.mrp, wId, mc.id);
        product = {
          id: `wp_${wId}_${mc.id}`,
          productId: mc.id,
          name_hinglish: mc.name,
          name_hindi: mc.name_hi,
          unit_hinglish: mc.unit,
          unit_hindi: _unitToHindi(mc.unit),
          price_per_unit: unitPrice,
          min_order_qty: 1
        };
      }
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
        catalog_id: product.productId || null,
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
      id: `ORD-${String(Date.now()).slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
      order_direction: 'outgoing',
      kirana_id: user?.id || 'user_demo_kirana',
      kirana_name: user?.shopName || 'Jai Durga Kirana Store',
      kirana_name_hindi: user?.shopNameHi || user?.shopName || 'जय दुर्गा किराना स्टोर',
      kirana_phone: user?.phoneDisplay || '+91 90000 00001',
      wholesaler_id: wholesaler.id,
      wholesaler_name: wholesaler.name,
      wholesaler_name_hindi: wholesaler.name_hindi,
      items: validatedItems,
      subtotal,
      delivery_fee: 0,
      total_amount: subtotal,
      status: 'placed',
      _stockCredited: false,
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

    // Mirror order to shared B2B dispatch registry so Wholesaler login sees it immediately
    const b2bList = this._readB2BOrders();
    b2bList.unshift({ ...deepClone(order), order_direction: 'incoming' });
    this._writeB2BOrders(b2bList);

    // Clear low-stock / expiry reminders immediately on matching items & track pending incoming qty
    if (Array.isArray(data.inventory)) {
      const genericToks = new Set(['1kg', '2kg', '5kg', '10kg', '25kg', '30kg', '50kg', '100g', '200g', '400g', '500g', '1l', '15l', 'bag', 'bags', 'sack', 'pack', 'packs', 'packet', 'packets', 'carton', 'case', 'tin', 'tins', 'box', 'crate', 'bottle', 'bottles', 'super', 'fine', 'pure', 'fresh', 'desi', 'shuddh', 'premium', 'special', 'royal', 'sharma', 'gupta', 'bharat', 'laxmi', 'haldiram', 'bikanervala', 'everest', 'mdh', 'fortune', 'madhur', 'tata', 'amul', 'britannia', 'parle', 'nestle', 'dettol', 'colgate', 'surf', 'quick', 'wash', 'original', 'strong', 'teeth', 'powder', 'mix', 'masala']);
      const getCoreTokens = (str) => {
        const raw = String(str || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
        return [...new Set(raw.split(/\s+/).filter(t => t.length >= 3 && !genericToks.has(t)))];
      };
      for (const ordered of validatedItems) {
        const ordToks = getCoreTokens(ordered.name_hinglish);
        for (let idxInv = 0; idxInv < data.inventory.length; idxInv++) {
          const curInv = enrichInventoryItem(data.inventory[idxInv]);
          const exactMatch = (ordered.catalog_id && curInv.productId === ordered.catalog_id) || (curInv.id === ordered.product_id);
          const tokOverlap = !exactMatch && ordToks.length && getCoreTokens(curInv.name_hinglish).some(t => ordToks.includes(t));
          if (exactMatch || tokOverlap) {
            data.inventory[idxInv] = compactInventoryRecord({
              ...curInv,
              alert_cleared_by_order: true,
              pending_order_qty: Number(curInv.pending_order_qty || 0) + ordered.quantity
            });
          }
        }
      }
    }

    this._saveUserData(data);
    return { success: true, order };
  },

  _creditOrderToKiranaInventory(data, order) {
    if (!order || order._stockCredited) return false;
    order._stockCredited = true;
    if (!Array.isArray(data.inventory)) data.inventory = [];
    const g = typeof window !== 'undefined' ? window : globalThis;
    const byId = g.MASTER_CATALOG_BY_ID || {};
    const freshExpiryDefault = window.DUKAAN_SEED.relativeIsoDate(90);

    for (const ordItem of (order.items || [])) {
      let catId = ordItem.catalog_id || null;
      if (!catId && ordItem.product_id && String(ordItem.product_id).startsWith('wp_')) {
        const prefix = `wp_${order.wholesaler_id}_`;
        if (String(ordItem.product_id).startsWith(prefix)) {
          catId = String(ordItem.product_id).slice(prefix.length);
        }
      }
      const mc = catId ? byId[catId] : null;
      const freshExpiry = mc && mc.shelfLifeDays
        ? window.DUKAAN_SEED.relativeIsoDate(mc.shelfLifeDays)
        : freshExpiryDefault;

      let invIdx = data.inventory.findIndex(inv =>
        (catId && inv.productId === catId) ||
        (inv.id === ordItem.product_id)
      );
      if (invIdx === -1 && ordItem.name_hinglish) {
        const targetName = ordItem.name_hinglish.toLowerCase();
        invIdx = data.inventory.findIndex(inv => {
          const h = enrichInventoryItem(inv);
          return h.name_hinglish.toLowerCase() === targetName;
        });
        if (invIdx === -1 && !catId) {
          const genericToks = new Set(['1kg', '2kg', '5kg', '10kg', '25kg', '30kg', '50kg', '100g', '200g', '400g', '500g', '1l', '15l', 'bag', 'bags', 'sack', 'pack', 'packs', 'packet', 'packets', 'carton', 'case', 'tin', 'tins', 'box', 'crate', 'bottle', 'bottles', 'super', 'fine', 'pure', 'fresh', 'desi', 'shuddh', 'premium', 'special', 'royal', 'sharma', 'gupta', 'bharat', 'laxmi', 'haldiram', 'bikanervala', 'everest', 'mdh', 'fortune', 'madhur', 'tata', 'amul', 'britannia', 'parle', 'nestle', 'dettol', 'colgate', 'surf', 'quick', 'wash', 'original', 'strong', 'teeth', 'powder', 'mix', 'masala']);
          const getCore = s => [...new Set(String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length >= 3 && !genericToks.has(t)))];
          const ordToks = getCore(ordItem.name_hinglish);
          invIdx = data.inventory.findIndex(inv => {
            const h = enrichInventoryItem(inv);
            return getCore(h.name_hinglish).some(t => ordToks.includes(t));
          });
        }
      }

      const addQty = Math.max(0, Number(ordItem.quantity || 0));
      if (invIdx !== -1) {
        const cur = enrichInventoryItem(data.inventory[invIdx]);
        const nextQty = cur.current_stock + addQty;
        const nextPending = Math.max(0, Number(cur.pending_order_qty || 0) - addQty);
        const wasExpiring = getDiffDaysFromToday(cur.expiry_date) !== null && getDiffDaysFromToday(cur.expiry_date) <= 7;
        data.inventory[invIdx] = compactInventoryRecord({
          ...cur,
          qty: nextQty,
          pending_order_qty: nextPending,
          alert_cleared_by_order: false,
          costPrice: ordItem.unit_price || cur.costPrice,
          expiryDate: wasExpiring ? freshExpiry : cur.expiryDate,
          supplier: order.wholesaler_name || cur.supplier
        });
      } else if (catId && mc) {
        data.inventory.unshift(compactInventoryRecord({
          id: `stk_${mc.id}`,
          productId: mc.id,
          qty: addQty,
          costPrice: ordItem.unit_price || Math.round(mc.mrp * 0.87),
          sellingPrice: mc.mrp,
          expiryDate: freshExpiry,
          reorderLevel: mc.reorderLevel || 8,
          supplier: order.wholesaler_name || 'Wholesaler'
        }));
      } else {
        data.inventory.unshift(compactInventoryRecord({
          id: `inv_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          name_hinglish: ordItem.name_hinglish,
          name_hindi: ordItem.name_hindi || ordItem.name_hinglish,
          category: 'General',
          qty: addQty,
          unit_hinglish: ordItem.unit_hinglish || 'pkt',
          unit_hindi: ordItem.unit_hindi || 'पैकेट',
          costPrice: ordItem.unit_price || 0,
          sellingPrice: Math.round((ordItem.unit_price || 0) * 1.15),
          expiryDate: freshExpiry,
          reorderLevel: 8,
          supplier: order.wholesaler_name || 'Wholesaler'
        }));
      }
    }
    return true;
  },

  async updateOrderStatus(orderId, status, noteEn = '', noteHi = '') {
    await this.ensureCatalogLoaded().catch(() => []);
    const user = this.getCurrentUser();
    const data = this._ensureUserData();
    const isWholesaler = user?.role === 'wholesaler';
    let order = (data.orders || []).find(o => o.id === orderId);

    // If wholesaler is acting on an order placed by a Kirana shop from B2B registry, pull into wholesaler orders
    const b2bList = this._readB2BOrders();
    const b2bIdx = b2bList.findIndex(o => o.id === orderId);
    if (!order && b2bIdx !== -1 && isWholesaler) {
      order = deepClone(b2bList[b2bIdx]);
      data.orders.unshift(order);
    }
    if (!order) return { success: false, error: 'Order not found' };

    const historyEntry = {
      status,
      timestamp: new Date().toISOString(),
      note: noteEn || status,
      note_hinglish: noteEn || status,
      note_hindi: noteHi || noteEn || status
    };

    order.status = status;
    order.status_history = order.status_history || [];
    order.status_history.push(historyEntry);

    if (b2bIdx !== -1) {
      b2bList[b2bIdx].status = status;
      b2bList[b2bIdx].status_history = deepClone(order.status_history);
      this._writeB2BOrders(b2bList);
    }

    if (!isWholesaler && status === 'delivered') {
      this._creditOrderToKiranaInventory(data, order);
    }

    // If Wholesaler updated status on a real Kirana account's order, propagate back to that Kirana account!
    if (isWholesaler && order.kirana_id) {
      const kKey = this._getStorageKeyForUser(order.kirana_id);
      try {
        const kRaw = localStorage.getItem(kKey);
        if (kRaw) {
          const kData = JSON.parse(kRaw);
          const kOrd = (kData.orders || []).find(o => o.id === orderId);
          if (kOrd) {
            kOrd.status = status;
            kOrd.status_history = deepClone(order.status_history);
            if (status === 'delivered') {
              this._creditOrderToKiranaInventory(kData, kOrd);
            }
            kData.inventory = (kData.inventory || []).map(compactInventoryRecord);
            localStorage.setItem(kKey, JSON.stringify(kData));
          }
        }
      } catch (e) {}
    }

    this._saveUserData(data);
    return { success: true, order };
  },

  // ================= INVENTORY / STOCK =================
  async getInventory(params = {}) {
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const allEnriched = (data.inventory || []).map(enrichInventoryItem);
    let items = allEnriched;

    if (params.filter === 'low' || params.filter === 'low_stock') {
      items = items.filter(i => i.is_low_stock);
    } else if (params.filter === 'expiring' || params.filter === 'expiring_soon') {
      items = items.filter(i => i.is_expiring_soon);
    } else if (params.filter === 'out' || params.filter === 'out_of_stock') {
      items = items.filter(i => i.is_out_of_stock);
    }
    if (params.category && params.category !== 'all') {
      items = items.filter(i => i.category === params.category);
    }
    if (params.subcategory && params.subcategory !== 'all') {
      items = items.filter(i => i.subcategory === params.subcategory);
    }
    if (params.brand && params.brand !== 'all') {
      items = items.filter(i => i.brand === params.brand);
    }
    if (params.q) {
      const q = params.q.toLowerCase();
      items = items.filter(i => (i._search || `${i.name_hinglish} ${i.name_hindi} ${i.category}`).toLowerCase().includes(q));
    }

    return {
      items,
      count: items.length,
      total_stocked_count: allEnriched.length,
      low_stock_count: allEnriched.filter(i => i.is_low_stock).length,
      expiring_soon_count: allEnriched.filter(i => i.is_expiring_soon).length,
      out_of_stock_count: allEnriched.filter(i => i.is_out_of_stock).length
    };
  },

  async addCatalogItemToStock(productId, overrides = {}) {
    await this.ensureCatalogLoaded();
    const g = typeof window !== 'undefined' ? window : globalThis;
    const mc = g.MASTER_CATALOG_BY_ID?.[productId];
    if (!mc) return { success: false, error: 'Catalog item not found' };

    const data = this._ensureUserData();
    const idx = this._getWholesalerIndex();
    const offers = idx.byProduct[productId] || [];
    const cheapest = offers[0] || null;
    const defaultExp = window.DUKAAN_SEED.relativeIsoDate(mc.shelfLifeDays || 90);

    const existingIdx = data.inventory.findIndex(i => i.productId === productId);
    const addQty = Math.max(0, Number(overrides.qty ?? overrides.quantity ?? mc.reorderLevel ?? 10));

    if (existingIdx !== -1) {
      const cur = enrichInventoryItem(data.inventory[existingIdx]);
      const updated = compactInventoryRecord({
        ...cur,
        qty: cur.current_stock + addQty,
        expiryDate: overrides.expiryDate || cur.expiryDate || defaultExp,
        reorderLevel: overrides.reorderLevel ?? cur.reorderLevel
      });
      data.inventory[existingIdx] = updated;
      this._saveUserData(data);
      return { success: true, item: enrichInventoryItem(updated), updatedExisting: true };
    }

    const entry = compactInventoryRecord({
      id: `stk_${mc.id}`,
      productId: mc.id,
      qty: addQty,
      costPrice: overrides.costPrice ?? cheapest?.price_per_unit ?? Math.round(mc.mrp * 0.87),
      sellingPrice: overrides.sellingPrice ?? mc.mrp,
      expiryDate: overrides.expiryDate || defaultExp,
      reorderLevel: overrides.reorderLevel ?? mc.reorderLevel ?? 8,
      supplier: overrides.supplier || cheapest?.wholesaler_name || 'Gupta Kirana Wholesale'
    });
    data.inventory.unshift(entry);
    this._saveUserData(data);
    return { success: true, item: enrichInventoryItem(entry), updatedExisting: false };
  },

  async recordSale(invOrCatalogId, soldQty) {
    await this.ensureCatalogLoaded().catch(() => []);
    const data = this._ensureUserData();
    const qty = Math.max(0, Number(soldQty || 0));
    if (qty <= 0) return { success: false, error: 'Invalid sale quantity' };
    const idx = data.inventory.findIndex(i => i.id === invOrCatalogId || i.productId === invOrCatalogId);
    if (idx === -1) return { success: false, error: 'Item not stocked' };

    const cur = enrichInventoryItem(data.inventory[idx]);
    const prevQty = cur.current_stock;
    const deducted = Math.min(prevQty, qty);
    const nextQty = Math.max(0, prevQty - qty);
    data.inventory[idx] = compactInventoryRecord({ ...cur, qty: nextQty });
    this._saveUserData(data);
    return {
      success: true,
      item: enrichInventoryItem(data.inventory[idx]),
      previousQty: prevQty,
      deductedQty: deducted,
      nextQty
    };
  },

  async restoreSale(invOrCatalogId, previousQty) {
    const data = this._ensureUserData();
    const idx = data.inventory.findIndex(i => i.id === invOrCatalogId || i.productId === invOrCatalogId);
    if (idx === -1) return { success: false, error: 'Item not found' };
    const cur = enrichInventoryItem(data.inventory[idx]);
    data.inventory[idx] = compactInventoryRecord({ ...cur, qty: Number(previousQty || 0) });
    this._saveUserData(data);
    return { success: true, item: enrichInventoryItem(data.inventory[idx]) };
  },

  async buildSmartRestockPlan() {
    await this.ensureCatalogLoaded();
    const data = this._ensureUserData();
    const idx = this._getWholesalerIndex();
    const allInv = (data.inventory || []).map(enrichInventoryItem);
    const urgent = allInv.filter(i => (i.is_low_stock || i.is_out_of_stock) && i.productId);
    const groupedByWholesaler = Object.create(null);

    for (const inv of urgent) {
      const targetQty = Math.max(2, (inv.low_stock_threshold || 8) * 2);
      const orderQty = Math.max(1, targetQty - Math.max(0, inv.current_stock));
      const offers = idx.byProduct[inv.productId] || [];
      const cheapest = offers[0];
      if (!cheapest) continue;
      const wId = cheapest.wholesaler_id;
      if (!groupedByWholesaler[wId]) {
        const w = (data.wholesalers || []).find(x => x.id === wId);
        groupedByWholesaler[wId] = {
          wholesaler_id: wId,
          wholesaler_name: w?.name_hinglish || cheapest.wholesaler_name,
          wholesaler_name_hindi: w?.name_hindi || cheapest.wholesaler_name_hindi,
          items: [],
          subtotal: 0
        };
      }
      const lineTotal = cheapest.price_per_unit * orderQty;
      groupedByWholesaler[wId].items.push({
        product_id: cheapest.id,
        catalog_id: inv.productId,
        name_hinglish: inv.name_hinglish,
        name_hindi: inv.name_hindi,
        current_stock: inv.current_stock,
        reorder_level: inv.low_stock_threshold,
        quantity: orderQty,
        unit_hinglish: inv.unit_hinglish,
        unit_hindi: inv.unit_hindi,
        unit_price: cheapest.price_per_unit,
        total_price: lineTotal
      });
      groupedByWholesaler[wId].subtotal += lineTotal;
    }

    const groups = Object.values(groupedByWholesaler);
    const totalAmount = groups.reduce((s, g) => s + g.subtotal, 0);
    const totalItems = groups.reduce((s, g) => s + g.items.length, 0);
    return { groups, totalAmount, totalItems };
  },

  async executeSmartRestockPlan(groups) {
    const orders = [];
    for (const grp of (groups || [])) {
      if (!grp.items || !grp.items.length) continue;
      const res = await this.createOrder({
        wholesaler_id: grp.wholesaler_id,
        items: grp.items.map(it => ({ product_id: it.product_id, quantity: it.quantity })),
        created_via: 'smart_restock',
        bypass_moq: true
      });
      if (res.success && res.order) orders.push(res.order);
    }
    return { success: orders.length > 0, orders };
  },

  async addInventoryItem(itemData) {
    if (itemData.productId) {
      return this.addCatalogItemToStock(itemData.productId, itemData);
    }
    const data = this._ensureUserData();
    const entry = compactInventoryRecord({
      id: `inv_${Date.now()}`,
      name_hinglish: itemData.name,
      name_hindi: itemData.nameHi || itemData.name,
      category: itemData.category || 'General',
      qty: Number(itemData.quantity ?? 0),
      unit_hinglish: itemData.unit || 'packet',
      unit_hindi: itemData.unitHi || itemData.unit || 'पैकेट',
      reorderLevel: Number(itemData.lowStockLimit ?? 5),
      costPrice: Number(itemData.price ?? 0),
      sellingPrice: Number(itemData.sellingPrice ?? Math.round(Number(itemData.price ?? 0) * 1.15)),
      expiryDate: itemData.expiryDate || window.DUKAAN_SEED.relativeIsoDate(90),
      supplier: itemData.supplier || 'Local Supplier'
    });
    data.inventory.unshift(entry);
    this._saveUserData(data);
    return { success: true, item: enrichInventoryItem(entry) };
  },

  async updateInventoryItem(itemId, updates) {
    const data = this._ensureUserData();
    const idx = data.inventory.findIndex(i => i.id === itemId || i.productId === itemId);
    if (idx === -1) return { success: false, error: 'Item not found' };
    const existing = enrichInventoryItem(data.inventory[idx]);
    const merged = enrichInventoryItem({
      ...existing,
      name_hinglish: updates.name !== undefined ? updates.name : existing.name_hinglish,
      name_hindi: updates.nameHi !== undefined ? updates.nameHi : (updates.name !== undefined ? updates.name : existing.name_hindi),
      qty: updates.quantity !== undefined ? Number(updates.quantity) : existing.current_stock,
      current_stock: updates.quantity !== undefined ? Number(updates.quantity) : existing.current_stock,
      unit_hinglish: updates.unit !== undefined ? updates.unit : existing.unit_hinglish,
      unit_hindi: updates.unitHi !== undefined ? updates.unitHi : (updates.unit !== undefined ? updates.unit : existing.unit_hindi),
      costPrice: updates.price !== undefined ? Number(updates.price) : existing.cost_price,
      sellingPrice: updates.sellingPrice !== undefined ? Number(updates.sellingPrice) : existing.selling_price,
      reorderLevel: updates.lowStockLimit !== undefined ? Number(updates.lowStockLimit) : existing.low_stock_threshold,
      expiryDate: updates.expiryDate !== undefined ? updates.expiryDate : existing.expiry_date,
      supplier: updates.supplier !== undefined ? updates.supplier : existing.supplier_wholesaler
    });
    data.inventory[idx] = compactInventoryRecord(merged);
    this._saveUserData(data);
    return { success: true, item: merged };
  },

  async updateInventoryStock(itemId, currentStock) {
    return this.updateInventoryItem(itemId, { quantity: currentStock });
  },

  async restockInventoryItem(itemId, addQty) {
    const data = this._ensureUserData();
    const item = data.inventory.find(i => i.id === itemId || i.productId === itemId);
    if (!item) return { success: false, error: 'Item not found' };
    const cur = enrichInventoryItem(item);
    const nextQty = Math.max(0, Number(cur.current_stock || 0) + Number(addQty || 0));
    return this.updateInventoryItem(cur.id, { quantity: nextQty });
  },

  async deleteInventoryItem(itemId) {
    const data = this._ensureUserData();
    data.inventory = data.inventory.filter(i => i.id !== itemId && i.productId !== itemId);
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
