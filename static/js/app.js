/**
 * DukaanSaathi - Professional Website Application Controller
 * High-Contrast, Voice-First, Responsive Desktop & Mobile Website
 * Supports Kirana Dukandaar & Wholesalers with full bilingual (Hindi/English) switching.
 */

class DukaanSaathiApp {
  constructor() {
    this.currentUser = API.getCurrentUser();
    this.isLoggedIn = !!this.currentUser || sessionStorage.getItem('dukaan_logged_in') === 'true';
    this.currentRole = this.currentUser?.role || sessionStorage.getItem('dukaan_role') || 'kirana';
    this.currentLang = localStorage.getItem('dukaan_lang') || 'hindi'; // Default to pure Hindi (Devanagari)
    this.isHighContrast = localStorage.getItem('dukaan_high_contrast') === 'true';
    this.currentTab = 'dashboard';
    this.activeWholesalerId = null;
    
    this.voiceEngine = null;
    this.activeVoicePayload = null;
    this.pendingFollowUpContext = null;
    this.isMicTestMode = false;
    this.isDebugMode = new URLSearchParams(window.location.search).get('debug') === '1';
    this.dbStatus = null;
    this.selectedCategory = 'all';
    this.wholesalersSearchQuery = '';
    this.inventoryFilter = 'all';
    this.inventorySearchQuery = '';
    this.inventoryCategory = 'all';
    this.inventorySubcategory = 'all';
    this.inventoryBrand = 'all';
    this.inventorySort = 'urgency';
    this.inventoryPageSize = 40;
    this.inventoryVisibleCount = 40;
    this._inventoryFilteredList = [];
    this._catalogPickerSearch = '';
    this._catalogPickerCategory = 'all';
    this._catalogPickerVisible = 40;
    this._smartRestockPlan = null;
    
    this.init();
  }

  async init() {
    await API.ensureInitialized();
    this.currentUser = API.getCurrentUser();
    if (this.isLoggedIn && !this.currentUser) {
      // Restore demo account if legacy sessionStorage flag existed without user object
      const res = await API.loginDemo(this.currentRole);
      if (res.success) this.currentUser = res.user;
    }
    this.isLoggedIn = !!this.currentUser;
    this.initVoice();
    this.initDebugOverlay();
    this.applyHighContrastState();
    this.bindEvents();
    this.applyLoginState();
    await this.checkDbStatus();
    this.updateLanguageUI();
    if (this.isLoggedIn) {
      await this.loadCurrentTab();
    }
  }

  // ================= BILINGUAL TRANSLATION HELPER =================
  t(key, fallback) {
    const isHi = this.currentLang === 'hindi';
    const langKey = isHi ? 'hi' : 'en';

    // 1. Direct dictionary lookup by key
    if (typeof translations !== 'undefined' && translations[langKey] && translations[langKey][key]) {
      return translations[langKey][key];
    }

    // 2. If key contains Devanagari script (e.g. this.t("सामान", "Product")):
    const keyHasDevanagari = /[\u0900-\u097F]/.test(key);
    if (keyHasDevanagari) {
      return isHi ? key : (fallback || key);
    }

    // 3. If fallback contains Devanagari script (e.g. this.t("Product", "सामान")):
    const fallbackHasDevanagari = fallback ? /[\u0900-\u097F]/.test(fallback) : false;
    if (fallbackHasDevanagari) {
      return isHi ? fallback : key;
    }

    // 4. Default fallback resolution
    return fallback || key;
  }

  formatCurrency(num) {
    if (num === null || num === undefined || isNaN(num)) return '₹0';
    return `₹${Number(num).toLocaleString('en-IN')}`;
  }

  formatDate(dateInput, includeTime = false) {
    if (!dateInput) return '';
    try {
      const d = new Date(dateInput);
      if (isNaN(d.getTime())) return String(dateInput);
      
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();

      if (!includeTime) {
        return `${day}/${month}/${year}`;
      }

      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      const formattedHours = String(hours).padStart(2, '0');

      return `${day}/${month}/${year} ${formattedHours}:${minutes} ${ampm}`;
    } catch (e) {
      return String(dateInput);
    }
  }

  applyHighContrastState() {
    if (this.isHighContrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }
  }

  toggleHighContrast() {
    this.isHighContrast = !this.isHighContrast;
    localStorage.setItem('dukaan_high_contrast', this.isHighContrast ? 'true' : 'false');
    this.applyHighContrastState();
    this.closeProfileDropdown();
    this.showToast(this.isHighContrast 
      ? this.t('हाई कंट्रास्ट मोड चालू हुआ', 'High Contrast Mode Enabled')
      : this.t('सामान्य मोड चालू हुआ', 'Normal Mode Enabled')
    );
  }

  applyLoginState() {
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');

    document.body.classList.toggle('role-wholesaler', this.currentRole === 'wholesaler');
    if (this.isLoggedIn) {
      document.body.classList.add('logged-in');
      if (loginScreen) loginScreen.style.display = 'none';
      if (appContainer) appContainer.style.display = 'flex';
      this.updateNavbarStore();
    } else {
      document.body.classList.remove('logged-in');
      if (loginScreen) loginScreen.style.display = 'flex';
      if (appContainer) appContainer.style.display = 'none';
    }
  }

  updateNavbarStore() {
    const isHi = this.currentLang === 'hindi';
    const u = this.currentUser;
    let storeName, fullTitle, storeSub;

    if (u) {
      storeName = isHi ? (u.shopNameHi || u.shopName) : u.shopName;
      fullTitle = storeName;
      const owner = isHi ? (u.ownerNameHi || u.ownerName) : u.ownerName;
      const loc = isHi ? (u.locationHi || u.location) : u.location;
      storeSub = `${owner}${loc ? ' • ' + loc : ''}`;
    } else {
      storeName = isHi ? 'जय दुर्गा किराना' : 'Jai Durga Kirana';
      fullTitle = isHi ? 'जय दुर्गा किराना स्टोर' : 'Jai Durga Kirana Store';
      storeSub = isHi ? 'राजेश गुप्ता • कड़कड़डूमा, दिल्ली' : 'Rajesh Gupta • Karkardooma, Delhi';
    }

    const navStoreEl = document.getElementById('navStoreName');
    if (navStoreEl) navStoreEl.textContent = storeName;

    const titleEl = document.getElementById('dropdownStoreTitle');
    if (titleEl) titleEl.textContent = fullTitle;

    const subEl = document.getElementById('dropdownStoreSub');
    if (subEl) subEl.textContent = storeSub;
  }

  _showAuthError(elementId, message) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.style.display = 'block';
    } else {
      el.textContent = '';
      el.style.display = 'none';
    }
  }

  async handleLoginSubmit(role) {
    this._showAuthError('loginErrorMsg', '');
    const phoneInput = document.getElementById(role === 'wholesaler' ? 'wholesalerPhoneInput' : 'kiranaPhoneInput');
    const pinInput = document.getElementById(role === 'wholesaler' ? 'wholesalerPinInput' : 'kiranaPinInput');
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const pin = pinInput ? pinInput.value.trim() : '';

    const res = await API.loginWithCredentials(phone, pin);
    if (!res.success) {
      const msg = this.t(res.errorKey, 'Invalid phone or PIN.');
      this._showAuthError('loginErrorMsg', msg);
      this.showToast(msg);
      return;
    }

    this._completeLogin(res.user);
  }

  async loginDemo(role = 'kirana') {
    this._showAuthError('loginErrorMsg', '');
    const res = await API.loginDemo(role);
    if (res.success) {
      this._completeLogin(res.user);
    }
  }

  async login(role = 'kirana') {
    return this.loginDemo(role);
  }

  async handleRegisterSubmit() {
    this._showAuthError('registerErrorMsg', '');
    const shopName = document.getElementById('regShopName')?.value.trim() || '';
    const ownerName = document.getElementById('regOwnerName')?.value.trim() || '';
    const location = document.getElementById('regLocation')?.value.trim() || '';
    const phone = document.getElementById('regPhone')?.value.trim() || '';
    const pin = document.getElementById('regPin')?.value.trim() || '';
    const confirmPin = document.getElementById('regConfirmPin')?.value.trim() || '';
    const role = document.getElementById('regRole')?.value || 'kirana';

    if (!shopName) {
      this._showAuthError('registerErrorMsg', this.t('reg_err_shop', 'Please enter your shop name.'));
      return;
    }
    if (!ownerName) {
      this._showAuthError('registerErrorMsg', this.t('reg_err_owner', 'Please enter the owner name.'));
      return;
    }
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
      this._showAuthError('registerErrorMsg', this.t('reg_err_phone', 'Please enter a valid 10-digit phone number.'));
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      this._showAuthError('registerErrorMsg', this.t('reg_err_pin', 'Please enter a 4-digit PIN.'));
      return;
    }
    if (pin !== confirmPin) {
      this._showAuthError('registerErrorMsg', this.t('reg_err_pin_match', 'PIN and Confirm PIN do not match.'));
      return;
    }

    const res = await API.registerUser({ shopName, ownerName, location, phone, pin, role });
    if (!res.success) {
      this._showAuthError('registerErrorMsg', this.t(res.errorKey, 'Registration failed.'));
      return;
    }

    document.getElementById('formRegisterSubmit')?.reset();
    this._toggleAuthView('login');
    this._completeLogin(res.user);
  }

  _completeLogin(user) {
    this.currentUser = user;
    this.isLoggedIn = true;
    this.currentRole = user.role || 'kirana';
    this.applyLoginState();
    this.updateLanguageUI();
    this.switchTab('dashboard');
    this.checkDbStatus();
    const isHi = this.currentLang === 'hindi';
    const shop = isHi ? (user.shopNameHi || user.shopName) : user.shopName;
    this.showToast(isHi ? `${shop} में आपका स्वागत है!` : `Welcome to ${shop}!`);
  }

  _toggleAuthView(view) {
    const loginSec = document.getElementById('loginSectionWrapper');
    const regSec = document.getElementById('registerSectionWrapper');
    this._showAuthError('loginErrorMsg', '');
    this._showAuthError('registerErrorMsg', '');
    if (view === 'register') {
      if (loginSec) loginSec.style.display = 'none';
      if (regSec) regSec.style.display = 'block';
    } else {
      if (loginSec) loginSec.style.display = 'block';
      if (regSec) regSec.style.display = 'none';
    }
    const loginScreen = document.getElementById('loginScreen');
    if (loginScreen) loginScreen.scrollTop = 0;
  }

  logout() {
    this.isLoggedIn = false;
    this.currentUser = null;
    this.currentRole = 'kirana';
    API.logoutUser();
    
    if (this.voiceEngine) {
      this.voiceEngine.stopListening();
      this.voiceEngine.stopSpeaking();
    }
    
    this.closeProfileDropdown();
    this.closeMobileNav();
    this.applyLoginState();
    this.showToast(this.t('आप सफलतापूर्वक लॉगआउट हो गए।', 'You have logged out successfully.'));
  }

  initVoice() {
    this.voiceEngine = new VoiceEngine({
      language: this.currentLang,
      onStateChange: (state, msg) => this.handleVoiceState(state, msg),
      onTranscript: (text, isFinal, alts) => this.handleVoiceTranscript(text, isFinal, alts),
      onCommandRecognized: (text, alts) => this.handleVoiceCommand(text, alts),
      onError: (errMsg, errCode) => this.handleVoiceError(errMsg, errCode),
      onSubtitle: (text) => this.updateSubtitle(text),
      onDebugEvent: (evt) => this.handleVoiceDebugEvent(evt)
    });
  }

  initDebugOverlay() {
    const overlay = document.getElementById('voiceDebugOverlay');
    if (!overlay) return;
    if (!this.isDebugMode) {
      overlay.style.display = 'none';
      return;
    }
    overlay.style.display = 'block';
    const summary = document.getElementById('voiceDebugSummary');
    if (summary) {
      const supported = this.voiceEngine && this.voiceEngine.isSupported();
      const inApp = this.voiceEngine ? this.voiceEngine.detectInAppBrowser() : null;
      summary.textContent = `SpeechAPI: ${supported ? 'Available' : 'UNSUPPORTED'} | Lang: ${this.currentLang}${inApp ? ' | InApp: ' + inApp : ''}`;
    }
    document.getElementById('btnClearVoiceDebug')?.addEventListener('click', () => {
      const logs = document.getElementById('voiceDebugLogs');
      if (logs) logs.innerHTML = '';
    });
  }

  handleVoiceDebugEvent(evt) {
    if (this.isMicTestMode) {
      const testBox = document.getElementById('voiceTestEventsBox');
      if (testBox) {
        const line = document.createElement('div');
        line.textContent = `[${evt.timestamp}] ${evt.eventName}${evt.detail ? ': ' + evt.detail : ''}${evt.hint ? ' (' + evt.hint + ')' : ''}`;
        testBox.appendChild(line);
        testBox.scrollTop = testBox.scrollHeight;
      }
    }
    if (!this.isDebugMode) return;
    const logs = document.getElementById('voiceDebugLogs');
    if (logs) {
      const line = document.createElement('div');
      line.textContent = `[${evt.timestamp}] ${evt.eventName}${evt.detail ? ': ' + evt.detail : ''}`;
      logs.appendChild(line);
      logs.scrollTop = logs.scrollHeight;
    }
    const summary = document.getElementById('voiceDebugSummary');
    if (summary && evt.hint) {
      summary.textContent = `Diagnostic: ${evt.hint}`;
    }
  }

  updateSubtitle(text) {
    const bar = document.getElementById('voiceSubtitleBar');
    const txt = document.getElementById('voiceSubtitleText');
    if (bar && txt) {
      txt.textContent = `"${text}"`;
      bar.style.display = 'block';
    }
  }

  async checkDbStatus() {
    try {
      this.dbStatus = await API.getStatus();
      this.renderDbInfo();
    } catch (e) {
      console.warn("Could not fetch DB status:", e);
    }
  }

  renderDbInfo() {
    if (!this.dbStatus) return;
    const conn = document.getElementById('dbInfoConnected');
    const mode = document.getElementById('dbInfoMode');
    const name = document.getElementById('dbInfoName');
    const msg = document.getElementById('dbInfoMsg');

    if (conn) conn.textContent = this.dbStatus.connected ? 'Connected' : 'Offline / Standalone';
    if (mode) mode.textContent = this.dbStatus.is_demo_mode ? 'Demo Mode (Simulated Data)' : 'Live MongoDB';
    if (name) name.textContent = this.dbStatus.db_name || 'dukaansaathi_db';
    if (msg) msg.textContent = this.dbStatus.message || 'Ready for all kirana store interactions.';
  }

  showDbInfo() {
    this.closeProfileDropdown();
    document.getElementById('dbInfoModal')?.classList.add('active');
  }

  toggleLanguage() {
    const newLang = this.currentLang === 'hindi' ? 'english' : 'hindi';
    this.applyLanguage(newLang);
    this.updateNavbarStore();
    if (this.isLoggedIn) {
      this.loadCurrentTab();
    }
    this.showToast(this.t('lang_switched_toast', 'भाषा बदली गई / Language changed'));
  }

  applyLanguage(lang) {
    if (lang) {
      this.currentLang = (lang === 'en' || lang === 'english') ? 'english' : 'hindi';
      localStorage.setItem('dukaan_lang', this.currentLang);
    }
    const isHi = this.currentLang === 'hindi';
    const langKey = isHi ? 'hi' : 'en';
    const dict = (typeof translations !== 'undefined' && translations[langKey]) ? translations[langKey] : null;

    if (dict) {
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const k = el.getAttribute('data-i18n');
        if (dict[k]) {
          el.textContent = dict[k];
        }
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const k = el.getAttribute('data-i18n-placeholder');
        if (dict[k]) {
          el.placeholder = dict[k];
        }
      });
    }

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };

    // Navbar & Login Language Buttons
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) langBtn.textContent = isHi ? 'English' : 'हिन्दी';
    const loginLangBtn = document.getElementById('loginLangToggleBtn');
    if (loginLangBtn) loginLangBtn.textContent = isHi ? 'English' : 'हिन्दी';

    // Navbar Links & Mobile Drawer Links (Role-aware: Kirana vs Wholesaler Portal)
    const isWh = this.currentRole === 'wholesaler';
    setTxt('navLinkHome', isWh ? (isHi ? 'थोक डैशबोर्ड' : 'Wholesaler Hub') : this.t('nav_home', 'होम'));
    setTxt('navLinkKhata', isWh ? (isHi ? 'दुकानदार खाता' : 'Kirana Ledger') : this.t('nav_khata', 'खाता बुक'));
    setTxt('navLinkStock', isWh ? (isHi ? 'गोदाम स्टॉक' : 'Warehouse Stock') : this.t('nav_stock', 'स्टॉक और एक्सपायरी'));
    setTxt('navLinkWholesale', isWh ? (isHi ? 'मेरा कैटलॉग' : 'My Catalog') : this.t('nav_wholesale', 'थोक विक्रेता'));
    setTxt('navLinkOrders', isWh ? (isHi ? 'आने वाले ऑर्डर' : 'Incoming Orders') : this.t('nav_orders', 'मेरे ऑर्डर'));

    const drawerLabels = isWh
      ? {
          dashboard: isHi ? 'थोक डैशबोर्ड' : 'Wholesaler Hub',
          passbook: isHi ? 'दुकानदार खाता' : 'Kirana Ledger',
          inventory: isHi ? 'गोदाम स्टॉक' : 'Warehouse Stock',
          wholesalers: isHi ? 'मेरा थोक कैटलॉग' : 'My Catalog',
          orders: isHi ? 'आने वाले ऑर्डर' : 'Incoming Orders'
        }
      : {
          dashboard: this.t('nav_dashboard', 'डैशबोर्ड (Dashboard)'),
          passbook: this.t('nav_khata', 'खाता बुक'),
          inventory: this.t('nav_stock', 'स्टॉक और एक्सपायरी'),
          wholesalers: this.t('nav_wholesale', 'थोक विक्रेता'),
          orders: this.t('nav_orders', 'मेरे ऑर्डर')
        };
    document.querySelectorAll('.mobile-nav-link').forEach(el => {
      const tab = el.getAttribute('data-tab');
      if (tab && drawerLabels[tab]) el.textContent = drawerLabels[tab];
    });

    // Quick Action Bar
    const setQuickLabel = (btnId, icon, text) => {
      const btn = document.getElementById(btnId);
      const lbl = btn?.querySelector('.dash-quick-label');
      if (lbl) lbl.textContent = text;
    };
    if (isWh) {
      setQuickLabel('btnDashQuickUdhaar', '📒', isHi ? '+ दुकानदार उधार' : '+ Kirana Credit');
      setQuickLabel('btnDashQuickStock', '📦', isHi ? '+ गोदाम लॉट' : '+ Warehouse Lot');
      setQuickLabel('btnDashQuickOrder', '📥', isHi ? 'आने वाले ऑर्डर' : 'Incoming Orders');
    } else {
      setQuickLabel('btnDashQuickUdhaar', '📒', this.t('dash_quick_udhaar', '+ उधार जोड़ें'));
      setQuickLabel('btnDashQuickStock', '📦', this.t('dash_quick_stock', '+ स्टॉक जोड़ें'));
      setQuickLabel('btnDashQuickOrder', '🛒', this.t('dash_quick_wholesalers', 'थोक मंडी'));
    }

    // Dropdown Items
    this.updateNavbarStore();
    setTxt('menuTextReset', this.t('menu_reset_data', 'डेमो डेटा रीसेट करें'));
    setTxt('menuTextContrast', this.t('menu_contrast', 'हाई कंट्रास्ट मोड'));
    setTxt('menuTextDb', this.t('menu_db_status', 'डेटाबेस स्थिति'));
    setTxt('menuTextDbStatus', this.t('menu_db_status', 'डेटाबेस स्थिति'));
    setTxt('menuTextLogout', this.t('menu_logout', 'लॉगआउट'));

    // Home Section 1: Hero (Role-aware)
    if (isWh) {
      setTxt('heroHeading', isHi ? 'थोक व्यापार चलाएं बोलकर' : 'Manage Wholesale Orders by Voice');
      setTxt('heroSubtitle', isHi
        ? 'किराना दुकानदारों के ऑर्डर पैक करें, डिलीवरी भेजें और बकाया हिसाब संभालें।'
        : 'Pack incoming kirana orders, dispatch deliveries, and track store receivables by voice.');
      const whChips = [
        { id: 'heroChip1', label: isHi ? 'आने वाले ऑर्डर दिखाओ' : 'Show Incoming Orders', cmd: 'orders dikhao' },
        { id: 'heroChip2', label: isHi ? 'दुकानदार उधार दिखाओ' : 'Show Kirana Ledger', cmd: 'khata book dikhao' },
        { id: 'heroChip3', label: isHi ? 'गोदाम स्टॉक दिखाओ' : 'Show Warehouse Stock', cmd: 'stock dikhao' },
        { id: 'heroChip4', label: isHi ? 'बालाजी सुपर मार्ट से 2000 जमा' : 'Record ₹2000 from Balaji', cmd: 'Balaji ne 2000 jama kiye' }
      ];
      for (const ch of whChips) {
        const el = document.getElementById(ch.id);
        if (el) {
          el.textContent = ch.label;
          el.setAttribute('data-cmd', ch.cmd);
        }
      }
    } else {
      setTxt('heroHeading', this.t('hero_heading', 'बोलकर चलाएं अपनी दुकान'));
      setTxt('heroSubtitle', this.t('hero_subtitle', 'थोक सामान मंगाना हो, स्टॉक जांचना हो या ग्राहकों का उधार हिसाब—बस बोलकर पूरा करें।'));
      const krChips = [
        { id: 'heroChip1', key: 'hero_chip_1', def: 'हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो', cmd: 'Haldiram se 2 dibbe rasgulla book karo' },
        { id: 'heroChip2', key: 'hero_chip_2', def: 'खाता बुक दिखाओ', cmd: 'Khata book dikhao' },
        { id: 'heroChip3', key: 'hero_chip_3', def: 'स्टॉक दिखाओ', cmd: 'Stock dikhao' },
        { id: 'heroChip4', key: 'hero_chip_4', def: 'बीकानेरवाला से 5 पैकेट रतलामी सेव मंगाओ', cmd: 'Bikanervala se 5 packet ratlami sev mangao' }
      ];
      for (const ch of krChips) {
        const el = document.getElementById(ch.id);
        if (el) {
          el.textContent = this.t(ch.key, ch.def);
          el.setAttribute('data-cmd', ch.cmd);
        }
      }
    }
    setTxt('heroMicCaption', this.t('hero_mic_caption', 'बोलने के लिए माइक दबाएं'));
    setTxt('chipsPromptLabel', this.t('chips_prompt', 'यह बोलकर देखें:'));

    // Home Section 2: Stats (Role-aware)
    if (isWh) {
      setTxt('statWholesalersLabel', isHi ? 'मेरे कैटलॉग में सामान' : 'Catalog SKUs Offered');
      setTxt('statPendingOrdersLabel', isHi ? 'पैक / डिस्पैच बाकी ऑर्डर' : 'Pending Incoming Orders');
      setTxt('statLowStockLabel', isHi ? 'कम गोदाम लॉट' : 'Low Warehouse Lots');
      setTxt('statExpiringLabel', isHi ? 'सक्रिय किराना खरीदार' : 'Active Kirana Buyers');
    } else {
      setTxt('statLabelWholesalers', this.t('stat_wholesalers', 'नज़दीकी थोक विक्रेता'));
      setTxt('statWholesalersLabel', this.t('stat_wholesalers', 'नज़दीकी थोक विक्रेता'));
      setTxt('statLabelOrders', this.t('stat_pending_orders', 'लंबित थोक ऑर्डर'));
      setTxt('statPendingOrdersLabel', this.t('stat_pending_orders', 'लंबित थोक ऑर्डर'));
      setTxt('statLabelLowStock', this.t('stat_low_stock', 'कम स्टॉक सामान'));
      setTxt('statLowStockLabel', this.t('stat_low_stock', 'कम स्टॉक सामान'));
      setTxt('statLabelExpiring', this.t('stat_expiring', 'जल्द एक्सपायर होने वाले'));
      setTxt('statExpiringLabel', this.t('stat_expiring', 'जल्द एक्सपायर होने वाले'));
    }

    // Home Section 3: Two Column
    const khataSubEl = document.getElementById('homeKhataSub');
    if (isWh) {
      setTxt('homeKhataTitle', isHi ? 'बकाया किराना दुकानदार खाता' : 'Kirana Store Receivables');
      if (khataSubEl) {
        const curTotal = document.getElementById('homeKhataTotalDue')?.textContent || '₹0';
        khataSubEl.innerHTML = `${isHi ? 'दुकानदारों पर कुल बकाया' : 'Total Kirana receivables'}: <strong id="homeKhataTotalDue">${curTotal}</strong>`;
      }
      setTxt('homeStockTitle', isHi ? 'नए आने वाले किराना ऑर्डर' : 'Incoming Kirana Order Queue');
      setTxt('homeStockSub', isHi ? 'सीधे यहीं से पैक करें, टेंपो भेजें या डिलीवर चिह्नित करें' : 'Pack, dispatch, or mark incoming shop orders delivered');
      setTxt('homeKhataViewAll', isHi ? 'पूरा दुकानदार खाता ➔' : 'Open Kirana Ledger ➔');
      setTxt('homeStockViewAll', isHi ? 'सभी आने वाले ऑर्डर ➔' : 'Process All Orders ➔');
      setTxt('homeOrdersViewAll', isHi ? 'सभी B2B ऑर्डर ➔' : 'All Dispatch History ➔');
      const homeAddStk = document.getElementById('btnHomeQuickAddStock');
      if (homeAddStk) homeAddStk.style.display = 'none';
      setTxt('homeOrdersTitle', isHi ? 'हाल के डिस्पैच व डिलीवरी' : 'Recent Wholesale Dispatches');
      setTxt('homeOrdersSub', isHi ? 'किराना दुकानों को भेजे गए ताज़ा B2B ऑर्डर' : 'Live fulfillment status of store orders');
    } else {
      setTxt('homeKhataTitle', this.t('home_khata_title', 'आज का उधार / Khata Dues'));
      if (khataSubEl) {
        const curTotal = document.getElementById('homeKhataTotalDue')?.textContent || '₹0';
        khataSubEl.innerHTML = `${isHi ? 'कुल बकाया उधार' : 'Total outstanding credit'}: <strong id="homeKhataTotalDue">${curTotal}</strong>`;
      }
      setTxt('homeStockTitle', this.t('home_stock_title', 'स्टॉक अलर्ट'));
      setTxt('homeStockSub', this.t('home_stock_sub', 'खत्म होने वाले और एक्सपायरी के करीब सामान'));
      setTxt('homeKhataViewAll', this.t('view_full_khata', 'पूरा खाता खोलें ➔'));
      setTxt('homeStockViewAll', this.t('view_full_stock', 'पूरा स्टॉक देखें ➔'));
      setTxt('homeOrdersViewAll', this.t('view_all_orders', 'सभी ऑर्डर देखें ➔'));
      const homeAddStk = document.getElementById('btnHomeQuickAddStock');
      if (homeAddStk) homeAddStk.style.display = '';
      setTxt('homeOrdersTitle', this.t('home_orders_title', 'हालिया थोक ऑर्डर स्थिति'));
      setTxt('homeOrdersSub', this.t('home_orders_sub', 'मंडी से आने वाली डिलीवरी का लाइव स्टेटस'));
    }

    // Footer - Titles & Links & Features (EXPLICIT FIX FOR USER'S SCREENSHOT)
    setTxt('footerDesc', this.t('footer_desc', 'भारत के छोटे किराना दुकानदारों के लिए बोलकर चलने वाला स्मार्ट प्लेटफॉर्म।'));
    setTxt('footerMadeFor', this.t('footer_made_for', 'Made for kirana shopkeepers in India'));
    setTxt('footerQuickLinks', this.t('footer_quick_links', 'Quick Links'));
    setTxt('footerFeatures', this.t('footer_features', 'Key Features'));

    setTxt('footerLinkHome', this.t('footer_link_home', 'होम डैशबोर्ड'));
    setTxt('footerLinkKhata', this.t('footer_link_khata', 'खाता बुक'));
    setTxt('footerLinkStock', this.t('footer_link_stock', 'दुकान का स्टॉक'));
    setTxt('footerLinkWholesale', this.t('footer_link_wholesale', 'थोक सप्लायर'));
    setTxt('footerLinkOrders', this.t('footer_link_orders', 'ऑर्डर ट्रैकिंग'));

    setTxt('footerFeat1', this.t('footer_feat_1', '✓ आवाज़ से 1-टैप ऑर्डर बुकिंग'));
    setTxt('footerFeat2', this.t('footer_feat_2', '✓ ग्राहक उधार व व्हाट्सएप तकादा'));
    setTxt('footerFeat3', this.t('footer_feat_3', '✓ 7 दिन में एक्सपायरी चेतावनी'));
    setTxt('footerFeat4', this.t('footer_feat_4', '✓ 12 थोक मंडी व ऑनलाइन फ़ूड हब'));

    setTxt('footerCopyright', this.t('footer_copyright', '© 2026 DukaanSaathi • All Rights Reserved.'));
    setTxt('footerTagline', this.t('footer_tagline', 'DukaanSaathi: Bolkar chalayein apni dukaan'));

    // Page Headings (Role-aware)
    if (isWh) {
      setTxt('pageHeadingKhata', isHi ? 'किराना दुकानदार खाता (B2B उधार-जमा)' : 'Kirana Buyers Khata (B2B Receivables)');
      setTxt('pageSubKhata', isHi ? 'किराना स्टोर पर बकाया थोक बिल देखें, भुगतान दर्ज करें और व्हाट्सएप तकादा भेजें।' : 'Track wholesale credit owed by kirana stores, record invoice payments, and send reminders.');
      setTxt('pageHeadingStock', isHi ? 'थोक गोदाम स्टॉक (Warehouse Lots)' : 'Wholesale Warehouse Stock');
      setTxt('pageSubStock', isHi ? 'गोदाम में उपलब्ध बल्क स्टॉक और कैटलॉग मात्रा संभालें।' : 'Manage bulk dispatch inventory across supermarket categories.');
      setTxt('pageHeadingWholesale', isHi ? 'मेरा थोक कैटलॉग व बाज़ार भाव' : 'My Wholesale Catalog & Market Partners');
      setTxt('pageSubWholesale', isHi ? 'अपने ग्राहकों के लिए थोक भाव व कैटलॉग देखें और अन्य मंडियों से तुलना करें।' : 'View your active wholesale SKU catalog and benchmark rates across mandi hubs.');
      setTxt('pageHeadingOrders', isHi ? 'आने वाले किराना ऑर्डर (डिस्पैच व डिलीवरी)' : 'Incoming Kirana Store Orders & Dispatch');
      setTxt('pageSubOrders', isHi ? 'किराना दुकानों से आए ऑर्डर पैक करें, टेंपो भेजें और डिलीवरी अपडेट करें।' : 'Accept, pack, dispatch, and mark incoming kirana store orders as delivered.');
    } else {
      setTxt('khataPageTitle', this.t('khata_page_title', 'ग्राहक खाता बुक (उधार व जमा)'));
      setTxt('pageHeadingKhata', this.t('khata_page_title', 'ग्राहक खाता बुक (उधार व जमा)'));
      setTxt('khataPageSub', this.t('khata_page_sub', 'ग्राहकों का बाकी उधार हिसाब, कोल्डड्रिंक क्रेट्स और तकादा भेजें'));
      setTxt('pageSubKhata', this.t('khata_page_sub', 'ग्राहकों का बाकी उधार हिसाब, कोल्डड्रिंक क्रेट्स और तकादा भेजें'));
      setTxt('stockPageTitle', this.t('stock_page_title', 'दुकान स्टॉक और एक्सपायरी'));
      setTxt('pageHeadingStock', this.t('stock_page_title', 'दुकान स्टॉक और एक्सपायरी'));
      setTxt('stockPageSub', this.t('stock_page_sub', 'इन्वेंटरी जांचें, बैच एक्सपायरी ट्रैक करें और सीधा थोक ऑर्डर दें'));
      setTxt('pageSubStock', this.t('stock_page_sub', 'इन्वेंटरी जांचें, बैच एक्सपायरी ट्रैक करें और सीधा थोक ऑर्डर दें'));
      setTxt('wholesalersPageTitle', this.t('wholesale_page_title', 'नज़दीकी थोक विक्रेता व मंडियां'));
      setTxt('pageHeadingWholesale', this.t('wholesale_page_title', 'नज़दीकी थोक विक्रेता व मंडियां'));
      setTxt('wholesalersPageSub', this.t('wholesale_page_sub', 'सीधा चक्की, तेल डिपो, दाल व नमकीन सप्लायर से थोक भाव पर सामान मंगाएं'));
      setTxt('pageSubWholesale', this.t('wholesale_page_sub', 'सीधा चक्की, तेल डिपो, दाल व नमकीन सप्लायर से थोक भाव पर सामान मंगाएं'));
      setTxt('ordersPageTitle', this.t('orders_page_title', 'मेरे थोक ऑर्डर व डिलीवरी ट्रैकिंग'));
      setTxt('pageHeadingOrders', this.t('orders_page_title', 'मेरे थोक ऑर्डर व डिलीवरी ट्रैकिंग'));
      setTxt('ordersPageSub', this.t('orders_page_sub', 'सप्लायर से रवाना हुए आर्डर की स्थिति और आने का अनुमानित समय'));
      setTxt('pageSubOrders', this.t('orders_page_sub', 'सप्लायर से रवाना हुए आर्डर की स्थिति और आने का अनुमानित समय'));
    }
    setTxt('khataTotalDueLabel', this.t('khata_stat_total', 'कुल बकाया उधार'));
    setTxt('khataTotalAccountsLabel', this.t('khata_stat_accounts', 'सक्रिय ग्राहक खाते'));
    setTxt('khataClearedAccountsLabel', this.t('khata_stat_cleared', 'चुकाए गए खाते'));

    // Refresh Buttons & Quick Action Buttons
    setTxt('btnRefreshKhata', this.t('btn_refresh', 'रिफ्रेश करें'));
    setTxt('btnRefreshStock', this.t('btn_refresh', 'रिफ्रेश करें'));
    setTxt('btnRefreshWholesale', this.t('btn_refresh', 'रिफ्रेश करें'));
    setTxt('btnRefreshOrders', this.t('btn_refresh', 'रिफ्रेश करें'));
    setTxt('btnHomeQuickAddUdhaar', this.t('btn_quick_add', '+ जोड़ें'));
    setTxt('btnHomeQuickAddStock', this.t('btn_add_from_catalog', '+ कैटलॉग से जोड़ें'));
    setTxt('btnAddUdhaar', this.t('btn_add_udhaar', '+ उधार जोड़ें'));
    setTxt('btnNewCustomer', this.t('btn_new_customer', '+ नया ग्राहक'));
    setTxt('btnAddFromCatalog', this.t('btn_add_from_catalog', '+ कैटलॉग से जोड़ें'));
    setTxt('btnAddStockItem', this.t('btn_custom_item', '+ कस्टम सामान'));
    setTxt('btnSectionAddStockItem', this.t('btn_add_from_catalog', '+ कैटलॉग से जोड़ें'));
    setTxt('btnSmartRestock', this.t('btn_smart_restock', '⚡ स्मार्ट रीस्टॉक'));
    this._updateStockSectionHeader();

    // Category pills
    setTxt('catAll', this.t('cat_all', 'सभी (All)'));
    setTxt('catAtta', this.t('cat_flour', 'आटा व अनाज'));
    setTxt('catOil', this.t('cat_oil', 'तेल व घी'));
    setTxt('catPulses', this.t('cat_pulses', 'दालें'));
    setTxt('catSnacks', this.t('cat_snacks', 'नमकीन व बिस्कुट'));
    setTxt('catDairy', this.t('cat_dairy', 'डेयरी व पेय'));
    setTxt('catFmcg', this.t('cat_fmcg', 'साबुन व डिटर्जेंट'));

    // Voice Modal
    setTxt('voiceModalHeaderTitle', this.t('voice_modal_title', 'दुकानसाथी वॉयस असिस्टेंट'));
    setTxt('btnVoiceModalRetry', this.t('voice_tap_again', 'दोबारा बोलें'));
    this._updateNoiseFilterButtonUI();

    // Subtitle Bar
    const subText = document.getElementById('voiceSubtitleText');
    if (subText && (!this.voiceEngine || !this.voiceEngine.isSpeaking)) {
      subText.textContent = this.t('voice_greeting', '"नमस्ते! खाता बुक, बुकिंग या स्टॉक बोलिए।"');
    }

    if (this.voiceEngine) {
      this.voiceEngine.setLanguage(this.currentLang);
    }
  }

  updateLanguageUI() {
    this.applyLanguage(this.currentLang);
  }
  bindEvents() {
    // Navigation Links (Desktop & Mobile)
    document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
        this.closeMobileNav();
      });
    });

    // Profile Dropdown Toggle
    const profileBtn = document.getElementById('profileDropdownBtn');
    const profileMenu = document.getElementById('profileDropdownMenu');
    profileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      profileMenu?.classList.toggle('active');
    });

    // Hamburger Navigation Drawer (Desktop & Mobile)
    const mobileBtn = document.getElementById('mobileMenuToggleBtn');
    const mobileDrawer = document.getElementById('mobileNavDrawer');
    const closeDrawerBtn = document.getElementById('btnCloseNavDrawer');
    mobileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!mobileDrawer) return;
      const isOpen = mobileDrawer.classList.toggle('active');
      mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    closeDrawerBtn?.addEventListener('click', () => this.closeMobileNav());

    // Keyboard Escape closes drawer, profile dropdown, or active modals cleanly
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (mobileDrawer?.classList.contains('active')) {
          this.closeMobileNav();
          mobileBtn?.focus();
        }
        this.closeProfileDropdown();
      }
    });

    // Document click closes dropdowns & drawer
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.profile-dropdown-wrap')) {
        this.closeProfileDropdown();
      }
      if (!e.target.closest('.mobile-nav-drawer') && !e.target.closest('.mobile-hamburger-btn')) {
        this.closeMobileNav();
      }
    });

    // Language Toggle (Navbar & Login Screen)
    document.getElementById('langToggleBtn')?.addEventListener('click', () => this.toggleLanguage());
    document.getElementById('loginLangToggleBtn')?.addEventListener('click', () => this.toggleLanguage());

    // Profile Dropdown Menu actions
    document.getElementById('menuBtnResetData')?.addEventListener('click', () => this.resetData());
    document.getElementById('menuBtnHighContrast')?.addEventListener('click', () => this.toggleHighContrast());
    document.getElementById('menuBtnDbStatus')?.addEventListener('click', () => this.showDbInfo());
    document.getElementById('menuBtnTestMic')?.addEventListener('click', () => {
      this.closeProfileDropdown();
      this.openVoiceModal(true, { testMode: true });
    });
    document.getElementById('menuBtnLogout')?.addEventListener('click', () => this.logout());

    // Subtitle Controls
    document.getElementById('btnSubtitleStop')?.addEventListener('click', () => {
      if (this.voiceEngine) this.voiceEngine.stopSpeaking();
    });
    document.getElementById('btnSubtitleReplay')?.addEventListener('click', () => {
      if (this.voiceEngine) this.voiceEngine.replay();
    });

    // 96px Round Mic on Home Hero - synchronous start inside click handler
    document.getElementById('homeBigMicBtn')?.addEventListener('click', () => {
      this.openVoiceModal(true, { testMode: false });
    });

    // Example Command Chips on Home Hero
    document.querySelectorAll('.command-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.getAttribute('data-cmd');
        this.openVoiceModal(false, { testMode: false });
        this.voiceEngine.simulateCommand(cmd);
      });
    });

    // Voice Modal Controls
    document.getElementById('voiceModalCloseBtn')?.addEventListener('click', () => this.closeVoiceModal());
    document.getElementById('voiceModalCancelBtn')?.addEventListener('click', () => this.closeVoiceModal());
    document.getElementById('voiceModalConfirmBtn')?.addEventListener('click', () => this.executeVoiceAction());

    const triggerVoiceMicTap = () => {
      if (!this.voiceEngine) return;
      if (this.voiceEngine.state === 'stopping') return;
      if (this.voiceEngine.isListening || this.voiceEngine.state === 'starting') {
        this.voiceEngine.stopListening();
      } else {
        const langCode = this.currentLang === 'english' ? 'en-IN' : 'hi-IN';
        // Synchronous start directly inside user tap handler (before any await/timer)
        this.voiceEngine.startListening(langCode);
      }
    };

    document.getElementById('voicePulseCircle')?.addEventListener('click', triggerVoiceMicTap);
    document.getElementById('btnVoiceModalRetry')?.addEventListener('click', () => {
      if (!this.voiceEngine || this.voiceEngine.state === 'stopping') return;
      if (this.voiceEngine.isListening || this.voiceEngine.state === 'starting') {
        this.voiceEngine.stopListening();
        return;
      }
      const langCode = this.currentLang === 'english' ? 'en-IN' : 'hi-IN';
      this.voiceEngine.startListening(langCode);
    });
    document.getElementById('voiceModalInlineMicBtn')?.addEventListener('click', triggerVoiceMicTap);
    document.getElementById('btnVoiceNoiseFilter')?.addEventListener('click', () => {
      if (!this.voiceEngine) return;
      this.voiceEngine.setNoiseFilter(!this.voiceEngine.noiseFilterEnabled);
      this._updateNoiseFilterButtonUI();
      this.showToast(this.voiceEngine.noiseFilterEnabled
        ? this.t('शोर फ़िल्टर चालू (Focused Voice)', 'Noise Filter ON (Focused Voice)')
        : this.t('शोर फ़िल्टर बंद', 'Noise Filter OFF'));
    });

    document.getElementById('btnTryHindi')?.addEventListener('click', () => {
      this.applyLanguage('hindi');
      this.updateNavbarStore();
      this.loadCurrentTab();
      const status = document.getElementById('voiceModalStatus');
      if (status) status.textContent = 'भाषा हिन्दी चुनी गई। अब माइक दबाकर बोलें।';
      this._setRetryButtonLabel('tap_again');
    });

    document.getElementById('btnTryEnglish')?.addEventListener('click', () => {
      this.applyLanguage('english');
      this.updateNavbarStore();
      this.loadCurrentTab();
      const status = document.getElementById('voiceModalStatus');
      if (status) status.textContent = 'Switched to English. Tap mic to speak.';
      this._setRetryButtonLabel('tap_again');
    });

    document.getElementById('formVoiceModalText')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('voiceModalTextInput');
      const val = input ? input.value.trim() : '';
      if (val) {
        input.value = '';
        this.voiceEngine.simulateCommand(val);
      }
    });

    // Modal Suggestion Chips (delegated so dynamic follow-up chips also work)
    document.getElementById('voiceSuggestionsList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.suggestion-chip-btn');
      if (!btn) return;
      const cmd = btn.getAttribute('data-cmd');
      if (cmd) {
        const box = document.getElementById('voiceSuggestionsBox');
        if (box) box.style.display = 'none';
        this.voiceEngine.simulateCommand(cmd);
      }
    });

    // Generic Modal Close
    document.querySelectorAll('.generic-modal-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.generic-modal');
        if (modal) modal.classList.remove('active');
      });
    });

    // Stock Filter Buttons
    document.querySelectorAll('.filter-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-tab-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.inventoryFilter = e.currentTarget.getAttribute('data-filter') || 'all';
        this.inventoryVisibleCount = this.inventoryPageSize;
        this.loadInventory();
      });
    });

    // Stock Search Input
    document.getElementById('inventorySearchInput')?.addEventListener('input', (e) => {
      this.inventorySearchQuery = e.target.value.trim();
      this.inventoryVisibleCount = this.inventoryPageSize;
      this.loadInventory();
    });

    // Stock Subcategory, Brand, Sort dropdowns
    document.getElementById('stockSubcategorySelect')?.addEventListener('change', (e) => {
      this.inventorySubcategory = e.target.value || 'all';
      this.inventoryVisibleCount = this.inventoryPageSize;
      this.loadInventory();
    });
    document.getElementById('stockBrandSelect')?.addEventListener('change', (e) => {
      this.inventoryBrand = e.target.value || 'all';
      this.inventoryVisibleCount = this.inventoryPageSize;
      this.loadInventory();
    });
    document.getElementById('stockSortSelect')?.addEventListener('change', (e) => {
      this.inventorySort = e.target.value || 'urgency';
      this.inventoryVisibleCount = this.inventoryPageSize;
      this.loadInventory();
    });
    document.getElementById('btnStockLoadMore')?.addEventListener('click', () => {
      this.inventoryVisibleCount += this.inventoryPageSize;
      this._renderInventoryChunk();
    });

    // Wholesalers Category Chips
    document.querySelectorAll('.cat-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.selectedCategory = e.currentTarget.getAttribute('data-category') || 'all';
        this.loadWholesalers();
      });
    });

    // Wholesalers Search Input
    document.getElementById('wholesalerSearchInput')?.addEventListener('input', (e) => {
      this.wholesalersSearchQuery = e.target.value.trim();
      this.loadWholesalers();
    });

    // Login Tabs & Register Toggle
    document.getElementById('loginTabKirana')?.addEventListener('click', () => {
      document.getElementById('loginTabKirana').classList.add('active');
      document.getElementById('loginTabWholesaler').classList.remove('active');
      document.getElementById('kiranaLoginForm').style.display = 'block';
      document.getElementById('wholesalerLoginForm').style.display = 'none';
      this._showAuthError('loginErrorMsg', '');
    });
    document.getElementById('loginTabWholesaler')?.addEventListener('click', () => {
      document.getElementById('loginTabKirana').classList.remove('active');
      document.getElementById('loginTabWholesaler').classList.add('active');
      document.getElementById('kiranaLoginForm').style.display = 'none';
      document.getElementById('wholesalerLoginForm').style.display = 'block';
      this._showAuthError('loginErrorMsg', '');
    });
    document.getElementById('btnShowRegister')?.addEventListener('click', () => this._toggleAuthView('register'));
    document.getElementById('btnShowLogin')?.addEventListener('click', () => this._toggleAuthView('login'));

    // Enforce numeric-only typing up to maxlength for phone and PIN inputs
    ['kiranaPhoneInput', 'wholesalerPhoneInput', 'regPhone', 'kiranaPinInput', 'wholesalerPinInput', 'regPin', 'regConfirmPin', 'custPhoneInput'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        const max = parseInt(e.target.getAttribute('maxlength') || '10', 10);
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, max);
      });
    });

    // Lower Dashboard Quick Actions
    document.getElementById('btnDashQuickMic')?.addEventListener('click', () => this.openVoiceModal(true, { testMode: false }));
    document.getElementById('btnDashQuickUdhaar')?.addEventListener('click', () => this.openCustomerModal('udhaar'));
    document.getElementById('btnDashQuickStock')?.addEventListener('click', () => this.openStockItemModal());
    document.getElementById('btnDashQuickOrder')?.addEventListener('click', () => {
      this.switchTab(this.currentRole === 'wholesaler' ? 'orders' : 'wholesalers');
    });

    // Phase 4: Khata & Stock CRUD Triggers
    document.getElementById('btnHomeQuickAddUdhaar')?.addEventListener('click', () => this.openCustomerModal('udhaar'));
    document.getElementById('btnAddUdhaar')?.addEventListener('click', () => this.openCustomerModal('udhaar'));
    document.getElementById('btnNewCustomer')?.addEventListener('click', () => this.openCustomerModal('new'));

    document.getElementById('btnHomeQuickAddStock')?.addEventListener('click', () => this.openCatalogPickerModal());
    document.getElementById('btnAddFromCatalog')?.addEventListener('click', () => this.openCatalogPickerModal());
    document.getElementById('btnAddStockItem')?.addEventListener('click', () => this.openStockItemModal());
    document.getElementById('btnSectionAddStockItem')?.addEventListener('click', () => this.openCatalogPickerModal());
    document.getElementById('btnSmartRestock')?.addEventListener('click', () => this.openSmartRestockModal());
    document.getElementById('btnConfirmSmartRestock')?.addEventListener('click', () => this.confirmSmartRestockOrders());

    document.getElementById('catalogPickerSearch')?.addEventListener('input', (e) => {
      this._catalogPickerSearch = e.target.value.trim();
      this._catalogPickerVisible = 40;
      this._renderCatalogPickerList();
    });
    document.getElementById('catalogPickerCategorySelect')?.addEventListener('change', (e) => {
      this._catalogPickerCategory = e.target.value || 'all';
      this._catalogPickerVisible = 40;
      this._renderCatalogPickerList();
    });
    document.getElementById('btnCatalogPickerLoadMore')?.addEventListener('click', () => {
      this._catalogPickerVisible += 40;
      this._renderCatalogPickerList();
    });

    document.getElementById('custSelectExisting')?.addEventListener('change', (e) => {
      const isNew = e.target.value === '__new__';
      const nameGrp = document.getElementById('custNameGroup');
      const phoneGrp = document.getElementById('custPhoneGroup');
      const nameInp = document.getElementById('custNameInput');
      if (nameGrp) nameGrp.style.display = isNew ? 'block' : 'none';
      if (phoneGrp) phoneGrp.style.display = isNew ? 'block' : 'none';
      if (nameInp) nameInp.required = isNew;
    });

    document.getElementById('formCustomerModal')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCustomerModalSubmit();
    });

    document.getElementById('formStockItemModal')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleStockItemModalSubmit();
    });

    document.getElementById('formRestockModal')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRestockModalSubmit();
    });
  }

  closeProfileDropdown() {
    document.getElementById('profileDropdownMenu')?.classList.remove('active');
  }

  closeMobileNav() {
    document.getElementById('mobileNavDrawer')?.classList.remove('active');
    document.getElementById('mobileMenuToggleBtn')?.setAttribute('aria-expanded', 'false');
  }

  switchTab(tabId) {
    this.currentTab = tabId;

    // Update active navbar links
    document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-tab') === tabId);
    });

    // Update panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active-panel', panel.id === `tab_${tabId}`);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.loadCurrentTab();
  }

  async loadCurrentTab() {
    if (this.currentTab === 'dashboard') await this.loadDashboardData();
    else if (this.currentTab === 'passbook') await this.loadPassbook();
    else if (this.currentTab === 'inventory') await this.loadInventory();
    else if (this.currentTab === 'wholesalers') await this.loadWholesalers();
    else if (this.currentTab === 'orders') await this.loadKiranaOrders();
  }

  // ================= HOME / DASHBOARD METRICS & FEEDS =================
  async loadDashboardData() {
    try {
      const [inventory, passbook, orders, wholesalers] = await Promise.all([
        API.getInventory(),
        API.getPassbook(),
        API.getOrders(),
        API.getWholesalers()
      ]);

      const isHi = this.currentLang === 'hindi';
      const isWh = this.currentRole === 'wholesaler';
      const myWId = isWh ? API.getWholesalerIdForUser(this.currentUser) : null;
      const myWObj = isWh ? (wholesalers.wholesalers || []).find(w => w.id === myWId) : null;

      // 1. Stats Row Counts (Role-aware)
      const statWEl = document.getElementById('statWholesalersCount');
      const activeOrders = (orders.orders || []).filter(o => o.status !== 'delivered' && o.status !== 'rejected');
      const statOEl = document.getElementById('statPendingOrdersCount');
      const statLsEl = document.getElementById('statLowStockCount');
      const statExpEl = document.getElementById('statExpiringCount');

      if (isWh) {
        if (statWEl) statWEl.textContent = (myWObj?.product_count || 550).toLocaleString('en-IN');
        if (statOEl) statOEl.textContent = activeOrders.length || 0;
        if (statLsEl) statLsEl.textContent = inventory.low_stock_count || 0;
        if (statExpEl) statExpEl.textContent = (passbook.customers || []).filter(c => Number(c.udhaar_balance || 0) > 0).length;
      } else {
        const wCount = (wholesalers.wholesalers || []).length || 12;
        if (statWEl) statWEl.textContent = wCount;
        if (statOEl) statOEl.textContent = activeOrders.length || 0;
        if (statLsEl) statLsEl.textContent = inventory.low_stock_count || 0;
        if (statExpEl) statExpEl.textContent = inventory.expiring_soon_count || 0;
      }

      // 2. Left Column: Home Khata Dues Feed
      const customers = passbook.customers || [];
      const totalUdhaar = customers.reduce((sum, c) => sum + (c.udhaar_balance || 0), 0);
      const totalDueEl = document.getElementById('homeKhataTotalDue');
      if (totalDueEl) totalDueEl.textContent = this.formatCurrency(totalUdhaar);

      const khataFeed = document.getElementById('homeKhataFeedList');
      if (khataFeed) {
        const topDues = customers.filter(c => Number(c.udhaar_balance || 0) > 0).slice(0, 5);
        if (!topDues.length) {
          khataFeed.innerHTML = `<div style="padding:16px; color:var(--text-secondary);">${this.t('सभी ग्राहकों का हिसाब चुकता है!', 'All customer accounts are clear!')}</div>`;
        } else {
          khataFeed.innerHTML = topDues.map(c => {
            const name = isHi ? (c.customer_name_hindi || c.customer_name) : c.customer_name;
            const due = c.due_date ? this.formatDate(c.due_date, false) : '15/12/2026';
            return `
              <div class="home-feed-item">
                <div class="home-feed-info">
                  <strong>${name}</strong>
                  <span>📞 ${c.phone} • ${this.t('नियत', 'Due')}: ${due}</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                  <span class="home-feed-value text-danger">${this.formatCurrency(c.udhaar_balance)}</span>
                  <button class="btn btn-whatsapp btn-sm btn-feed-wa" 
                    data-name="${name}" 
                    data-phone="${c.phone}" 
                    data-amt="${c.udhaar_balance}" 
                    data-due="${due}">
                    ${this.t('btn_send_whatsapp', 'WhatsApp')}
                  </button>
                </div>
              </div>
            `;
          }).join('');

          khataFeed.querySelectorAll('.btn-feed-wa').forEach(b => {
            b.addEventListener('click', (e) => {
              const name = e.currentTarget.getAttribute('data-name');
              const phone = e.currentTarget.getAttribute('data-phone');
              const amt = e.currentTarget.getAttribute('data-amt');
              const due = e.currentTarget.getAttribute('data-due');
              this.sendWhatsAppReminderDirect(name, phone, amt, due);
            });
          });
        }
      }

      // 3. Right Column: Incoming Orders Queue (Wholesaler) OR Stock Alerts Feed (Kirana)
      const stockFeed = document.getElementById('homeStockFeedList');
      if (stockFeed && isWh) {
        const viewAllBtn = document.getElementById('homeStockViewAll');
        if (viewAllBtn) viewAllBtn.onclick = () => this.switchTab('orders');
        const queue = (orders.orders || []).filter(o => o.status !== 'delivered' && o.status !== 'rejected').slice(0, 5);
        if (!queue.length) {
          stockFeed.innerHTML = `<div style="padding:16px; color:var(--text-secondary);">${isHi ? 'कोई पेंडिंग किराना ऑर्डर नहीं है!' : 'All incoming kirana orders have been fulfilled!'}</div>`;
        } else {
          stockFeed.innerHTML = queue.map(o => {
            const kStore = isHi ? (o.kirana_name_hindi || o.kirana_name) : o.kirana_name;
            const firstItem = (o.items || [])[0];
            const summary = firstItem
              ? `${firstItem.quantity}x ${isHi ? (firstItem.name_hindi || firstItem.name_hinglish) : firstItem.name_hinglish}${o.items.length > 1 ? ` +${o.items.length - 1}` : ''}`
              : '';
            let nextActionBtn = '';
            if (o.status === 'placed' || o.status === 'accepted') {
              nextActionBtn = `<button type="button" class="btn btn-primary btn-sm btn-wh-step" data-id="${o.id}" data-next="packed">${isHi ? '📦 पैक करें' : '📦 Pack'}</button>`;
            } else if (o.status === 'packed') {
              nextActionBtn = `<button type="button" class="btn btn-accent btn-sm btn-wh-step" data-id="${o.id}" data-next="out_for_delivery">${isHi ? '🚚 भेजें' : '🚚 Dispatch'}</button>`;
            } else if (o.status === 'out_for_delivery') {
              nextActionBtn = `<button type="button" class="btn btn-primary btn-sm btn-wh-step" data-id="${o.id}" data-next="delivered">${isHi ? '✅ डिलीवर' : '✅ Deliver'}</button>`;
            }
            return `
              <div class="home-feed-item">
                <div class="home-feed-info">
                  <strong>#${o.id} • ${kStore}</strong>
                  <span>${summary} • <strong>${this.formatCurrency(o.total_amount)}</strong></span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="badge-tag badge-info">${this.getStatusBadgeLabel(o.status)}</span>
                  ${nextActionBtn}
                </div>
              </div>
            `;
          }).join('');
          stockFeed.querySelectorAll('.btn-wh-step').forEach(btn => {
            btn.addEventListener('click', () => this._advanceWholesalerOrderStatus(
              btn.getAttribute('data-id'),
              btn.getAttribute('data-next')
            ));
          });
        }
      } else if (stockFeed) {
        const viewAllBtn = document.getElementById('homeStockViewAll');
        if (viewAllBtn) viewAllBtn.onclick = () => this.switchTab('inventory');
        const now = new Date();
        const enriched = (inventory.items || []).map(i => {
          let exp7 = !!i.is_expiring_soon;
          if (!exp7 && i.expiry_date) {
            const diff = Math.ceil((new Date(i.expiry_date) - now) / 86400000);
            if (diff <= 7) exp7 = true;
          }
          const rank = i.is_expired ? 0 : (exp7 ? 1 : (i.is_out_of_stock ? 2 : (i.is_low_stock ? 3 : 4)));
          return { ...i, _exp7: exp7, _urg: rank };
        });
        const urgentItems = enriched
          .filter(i => i.is_low_stock || i._exp7 || i.is_out_of_stock)
          .sort((a, b) => a._urg - b._urg)
          .slice(0, 5);
        if (!urgentItems.length) {
          stockFeed.innerHTML = `<div style="padding:16px; color:var(--text-secondary);">${this.t('दुकान का सारा स्टॉक पर्याप्त है।', 'All inventory stock is sufficient.')}</div>`;
        } else {
          stockFeed.innerHTML = urgentItems.map(i => {
            const name = isHi ? i.name_hindi : i.name_hinglish;
            const unit = isHi ? i.unit_hindi : i.unit_hinglish;
            const expDisp = i.expiry_date ? this.formatDate(i.expiry_date, false) : '';
            const badgeClass = i._exp7 ? 'badge-danger' : 'badge-warning';
            const badgeText = i._exp7
              ? `${this.t('जल्द एक्सपायरी', 'Expiring Soon')}${expDisp ? ` (${expDisp})` : ''}`
              : this.t('कम स्टॉक', 'Low Stock');

            return `
              <div class="home-feed-item">
                <div class="home-feed-info">
                  <strong>${name}</strong>
                  <span>${i.supplier_wholesaler} • ${this.t('बचा', 'Remaining')}: ${i.current_stock} ${unit}</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="badge-tag ${badgeClass}">${badgeText}</span>
                  <button class="btn btn-primary btn-sm btn-feed-reorder" 
                    data-supplier="${i.supplier_wholesaler}" 
                    data-name="${name}">
                    ${this.t('btn_reorder_stock', 'Order')}
                  </button>
                </div>
              </div>
            `;
          }).join('');

          stockFeed.querySelectorAll('.btn-feed-reorder').forEach(b => {
            b.addEventListener('click', async (e) => {
              const supplier = e.currentTarget.getAttribute('data-supplier');
              const name = e.currentTarget.getAttribute('data-name');
              await this._openWholesalerForSupplierOrPrompt(supplier, name);
            });
          });
        }
      }

      // 4. Recent Orders Feed with Horizontal Timeline
      const ordersFeed = document.getElementById('homeRecentOrdersList');
      if (ordersFeed) {
        const orderList = (orders.orders || []).slice(0, 2);
        ordersFeed.innerHTML = orderList.map(o => this.renderOrderCardHtml(o)).join('');
        if (isWh) this._bindWholesalerOrderActions(ordersFeed);
      }

    } catch (e) {
      console.warn("Could not load dashboard data:", e);
    }
  }

  // ================= VOICE MODAL & COMMANDS =================
  _updateNoiseFilterButtonUI() {
    const btn = document.getElementById('btnVoiceNoiseFilter');
    if (!btn || !this.voiceEngine) return;
    const isOn = !!this.voiceEngine.noiseFilterEnabled;
    btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    btn.textContent = isOn
      ? this.t('voice_noise_on', '🔇 शोर फ़िल्टर: चालू')
      : this.t('voice_noise_off', '🔊 शोर फ़िल्टर: बंद');
    btn.style.background = isOn ? '#0F3D5E' : '';
    btn.style.color = isOn ? '#FFFFFF' : '';
  }

  _setRetryButtonLabel(mode = 'tap_again') {
    const btn = document.getElementById('btnVoiceModalRetry');
    if (!btn) return;
    if (mode === 'answer') {
      btn.textContent = this.t('voice_tap_to_answer', 'जवाब देने के लिए दबाएं');
    } else {
      btn.textContent = this.t('voice_tap_to_speak_again', 'दोबारा बोलने के लिए दबाएं');
    }
  }

  _updateMicControlsDisabledState(state) {
    const isBusy = state === 'starting' || state === 'listening' || state === 'stopping';
    const isStopping = state === 'stopping';
    const inlineBtn = document.getElementById('voiceModalInlineMicBtn');
    const retryBtn = document.getElementById('btnVoiceModalRetry');
    const pulseBtn = document.getElementById('voicePulseCircle');

    if (inlineBtn) {
      inlineBtn.disabled = isStopping;
      inlineBtn.textContent = isStopping ? '⏳' : (isBusy ? '⏹️' : '🎙️');
    }
    if (retryBtn) {
      retryBtn.disabled = isStopping;
      if (isStopping) {
        retryBtn.textContent = this.t('voice_mic_stopping', 'माइक रुक रहा है...');
      }
    }
    if (pulseBtn) {
      pulseBtn.disabled = isStopping;
    }
  }

  openVoiceModal(startMic = false, options = {}) {
    const modal = document.getElementById('voiceModalOverlay');
    if (!modal) return;
    this.isMicTestMode = !!options.testMode;
    this.pendingFollowUpContext = null;
    modal.classList.add('active');

    this.resetVoiceModalUI();

    // Check in-app browser & Speech API capability
    const noticeBox = document.getElementById('voiceInAppNotice');
    const noticeTxt = document.getElementById('voiceInAppText');
    const chromeLink = document.getElementById('btnOpenInChrome');
    const inApp = this.voiceEngine ? this.voiceEngine.detectInAppBrowser() : null;
    const isSupported = this.voiceEngine ? this.voiceEngine.isSupported() : false;

    if (noticeBox && noticeTxt) {
      if (inApp) {
        noticeTxt.textContent = this.t(
          `${inApp} के अंदर माइक्रोफ़ोन ब्लॉक हो सकता है। बेहतर आवाज़ के लिए पेज को Chrome में खोलें या नीचे टाइप करें।`,
          `Voice may be blocked inside ${inApp}. Open this page in Chrome for microphone access, or type below.`
        );
        if (chromeLink) {
          chromeLink.href = this.voiceEngine.getOpenInChromeUrl();
          chromeLink.style.display = 'inline-flex';
        }
        noticeBox.style.display = 'block';
      } else if (!isSupported) {
        noticeTxt.textContent = this.t(
          'इस ब्राउज़र में स्पीच API उपलब्ध नहीं है। कृपया Chrome का उपयोग करें या नीचे लिखकर भेजें।',
          'Voice recognition is unavailable in this browser. Please use Chrome or type your command below.'
        );
        if (chromeLink) chromeLink.style.display = 'none';
        noticeBox.style.display = 'block';
      } else {
        noticeBox.style.display = 'none';
      }
    }

    const testBox = document.getElementById('voiceTestEventsBox');
    const headerTitle = document.getElementById('voiceModalHeaderTitle');
    if (this.isMicTestMode) {
      if (headerTitle) headerTitle.textContent = this.t('माइक टेस्ट मोड (सिर्फ जांच)', 'Microphone Test (Diagnostics Only)');
      if (testBox) {
        testBox.innerHTML = `<div>${this.t('रॉ इवेंट्स और ट्रांसक्रिप्ट यहाँ दिखेंगे (कोई दुकान कमांड नहीं चलेगा)...', 'Raw recognition events & transcript will appear here (no shop commands executed)...')}</div>`;
        testBox.style.display = 'block';
      }
    } else {
      if (headerTitle) headerTitle.textContent = this.t('voice_modal_title', 'दुकानसाथी वॉयस असिस्टेंट');
      if (testBox) testBox.style.display = 'none';
    }

    // Start synchronously before any async work or timers!
    if (startMic && this.voiceEngine) {
      const langCode = this.currentLang === 'english' ? 'en-IN' : 'hi-IN';
      this.voiceEngine.startListening(langCode);
    }
  }

  closeVoiceModal() {
    const modal = document.getElementById('voiceModalOverlay');
    if (modal) modal.classList.remove('active');
    
    const homeMicBtn = document.getElementById('homeBigMicBtn');
    if (homeMicBtn) homeMicBtn.classList.remove('listening');

    if (this.voiceEngine) {
      this.voiceEngine.stopListening();
      this.voiceEngine.stopSpeaking();
    }
    this.activeVoicePayload = null;
    this.pendingFollowUpContext = null;
    this.isMicTestMode = false;
  }

  resetVoiceModalUI() {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');
    const suggestionsBox = document.getElementById('voiceSuggestionsBox');

    if (statusText) statusText.textContent = this.t('बोलने के लिए माइक दबाएं या नीचे टाइप करें', 'Tap mic to speak or type below');
    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    if (transcriptBox) {
      transcriptBox.textContent = this.t(
        'बोलिए: "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो" या "खाता बुक दिखाओ"...',
        'Speak: "Haldiram se 2 dibbe rasgulla book karo" or "Khata book dikhao"...'
      );
    }
    if (actionCard) actionCard.style.display = 'none';
    if (spokenReplyBox) spokenReplyBox.style.display = 'none';
    if (confirmBtn) confirmBtn.style.display = 'none';
    if (suggestionsBox) suggestionsBox.style.display = 'none';
    this._setRetryButtonLabel('tap_again');
    this._updateMicControlsDisabledState('idle');
    this._restoreDefaultSuggestions();
  }

  _restoreDefaultSuggestions() {
    const titleEl = document.getElementById('voiceSuggestionsTitle');
    const listEl = document.getElementById('voiceSuggestionsList');
    if (titleEl) titleEl.textContent = this.t('chips_prompt', 'यह बोलकर देखें:');
    if (!listEl) return;
    const isHi = this.currentLang === 'hindi';
    const items = isHi
      ? [
          { cmd: 'Haldiram se 2 dibbe rasgulla book karo', label: 'हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो' },
          { cmd: 'Khata book dikhao', label: 'खाता बुक दिखाओ' },
          { cmd: 'Stock dikhao', label: 'स्टॉक दिखाओ' }
        ]
      : [
          { cmd: 'Order 2 tins of rasgulla from Haldiram', label: 'Order 2 tins of rasgulla from Haldiram' },
          { cmd: 'Show Khata Book', label: 'Show Khata Book' },
          { cmd: 'Show Shop Stock', label: 'Show Shop Stock' }
        ];
    listEl.innerHTML = items.map(s => `<button type="button" class="suggestion-chip-btn" data-cmd="${s.cmd}">${s.label}</button>`).join('');
  }

  handleVoiceState(state, message) {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');

    if (statusText && message) statusText.textContent = message;

    if (pulseCircle) {
      pulseCircle.className = state === 'listening' ? 'pulse-circle listening' : 'pulse-circle';
    }

    const homeMic = document.getElementById('homeBigMicBtn');
    if (homeMic) {
      homeMic.classList.toggle('listening', state === 'listening');
    }

    this._updateMicControlsDisabledState(state);
  }

  handleVoiceTranscript(text, isFinal) {
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    if (transcriptBox) {
      transcriptBox.textContent = text || '...';
      transcriptBox.style.color = isFinal ? '#F9FAFB' : '#D1D5DB';
    }
    if (isFinal && text) {
      const inputBox = document.getElementById('voiceModalTextInput');
      if (inputBox) {
        // Allow user to edit or replace the transcript before submitting
        inputBox.value = text;
      }
    }
  }

  async handleVoiceCommand(topTranscript, alternatives = []) {
    if (this.isMicTestMode) {
      const statusText = document.getElementById('voiceModalStatus');
      const isHi = this.currentLang === 'hindi';
      if (statusText) {
        statusText.textContent = isHi
          ? `टेस्ट सफल — सुना: "${topTranscript}"`
          : `Test complete — Heard: "${topTranscript}"`;
      }
      this._setRetryButtonLabel('tap_again');
      return;
    }

    try {
      this.handleVoiceState('processing', this.t('जांच रहे हैं...', 'Checking command...'));
      const langCode = this.currentLang === 'english' ? 'english' : 'hindi';

      // Duplicate recognition event guard (ignore identical transcript within 2000ms)
      const normKey = String(topTranscript || '').trim().toLowerCase();
      const nowTs = Date.now();
      if (this._lastVoiceDispatch && this._lastVoiceDispatch.text === normKey && (nowTs - this._lastVoiceDispatch.ts) < 2000) {
        return;
      }
      this._lastVoiceDispatch = { text: normKey, ts: nowTs };

      // Allow voice confirmation ("haan", "yes", "confirm", "pakka") for a pending draft order
      if (this.activeVoicePayload && this.activeVoicePayload.intent === 'draft_order') {
        const cleanAck = String(topTranscript || '').trim().toLowerCase();
        if (/^(haan|han|yes|ok|okay|confirm|pakka|pakka karo|theek hai|thik hai|book karo|हाँ|हां|जी|पक्का|ठीक है|कर दो)$/.test(cleanAck)) {
          await this.executeVoiceAction();
          return;
        }
      }

      const alts = (alternatives && alternatives.length)
        ? alternatives
        : [{ transcript: topTranscript, confidence: 1.0 }];

      let bestParsed = null;
      let matchedTranscript = topTranscript;

      // Pass alternatives in confidence order; use the first that matches a supported intent
      for (const alt of alts) {
        const candidate = await API.processVoice(alt.transcript, langCode, this.pendingFollowUpContext);
        if (!bestParsed) bestParsed = candidate;
        if (candidate && candidate.intent && candidate.intent !== 'not_understood' && candidate.intent !== 'unknown') {
          bestParsed = candidate;
          matchedTranscript = alt.transcript;
          break;
        }
      }

      if (bestParsed) {
        await this.displayVoiceResult(bestParsed, matchedTranscript);
      }
    } catch (err) {
      this.handleVoiceError(this.t('सर्वर से संपर्क नहीं हो सका।', 'Could not process command.'));
    }
  }

  async displayVoiceResult(parsed, originalTranscript = '') {
    const pulseCircle = document.getElementById('voicePulseCircle');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const spokenReplyText = document.getElementById('voiceSpokenReplyText');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');
    const statusText = document.getElementById('voiceModalStatus');
    const suggestionsBox = document.getElementById('voiceSuggestionsBox');
    const suggestionsList = document.getElementById('voiceSuggestionsList');
    const suggestionsTitle = document.getElementById('voiceSuggestionsTitle');

    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    if (actionCard) actionCard.style.display = 'none';
    if (confirmBtn) confirmBtn.style.display = 'none';
    if (suggestionsBox) suggestionsBox.style.display = 'none';

    const isHi = this.currentLang === 'hindi';
    const reply = isHi
      ? (parsed.reply_hindi || parsed.reply_hinglish || 'फिर से बोलिए।')
      : (parsed.reply_english || parsed.reply_hinglish || 'Please say that again.');

    if (spokenReplyBox && spokenReplyText) {
      spokenReplyText.textContent = reply;
      spokenReplyBox.style.display = 'flex';
    }

    // Unrecognized intent: NEVER claim "Understood!"
    if (!parsed.intent || parsed.intent === 'not_understood' || parsed.intent === 'unknown') {
      // Keep any pending follow-up context intact so user can answer on retry without losing context
      if (statusText) statusText.textContent = isHi ? 'फिर से बोलिए' : 'Please say that again';
      if (!this.pendingFollowUpContext) {
        this._restoreDefaultSuggestions();
      }
      if (suggestionsBox) suggestionsBox.style.display = 'block';
      this._setRetryButtonLabel(this.pendingFollowUpContext ? 'answer' : 'tap_again');
      this.voiceEngine.speak(reply, isHi ? 'hindi' : 'english');
      return;
    }

    // Missing required information (follow-up question)
    if (parsed.intent === 'missing_info') {
      this.pendingFollowUpContext = parsed.follow_up_context || null;
      if (statusText) statusText.textContent = reply;
      if (parsed.suggestions && parsed.suggestions.length && suggestionsBox && suggestionsList) {
        if (suggestionsTitle) {
          suggestionsTitle.textContent = isHi ? 'इनमें से चुनें या बोलें:' : 'Choose one or tap to answer:';
        }
        suggestionsList.innerHTML = parsed.suggestions
          .slice(0, 3)
          .map(s => `<button type="button" class="suggestion-chip-btn" data-cmd="${s.cmd}">${s.text}</button>`)
          .join('');
        suggestionsBox.style.display = 'block';
      }
      this._setRetryButtonLabel('answer');
      this.voiceEngine.speak(reply, isHi ? 'hindi' : 'english');
      return;
    }

    // Supported intent matched!
    this.pendingFollowUpContext = null;
    if (statusText) statusText.textContent = this.t('निर्देश समझ लिया गया!', 'Understood!');
    this._setRetryButtonLabel('tap_again');
    this.voiceEngine.speak(reply, isHi ? 'hindi' : 'english');

    // Clear input box only when command was understood and didn't need edits
    const inputBox = document.getElementById('voiceModalTextInput');
    if (inputBox && parsed.requires_confirmation !== true) {
      inputBox.value = '';
    }

    // Demo Call intent from voice (Phase 3 #9)
    if (parsed.action === 'demo_call' && parsed.parameters?.wholesaler_id) {
      this.openDemoCallModal(parsed.parameters.wholesaler_id);
      return;
    }

    // WhatsApp reminder preview from voice
    if (parsed.action === 'preview_whatsapp_reminder' && parsed.parameters?.customer_id) {
      this.sendWhatsAppReminderDirect(
        parsed.parameters.customer_name,
        '',
        parsed.parameters.udhaar_balance,
        parsed.parameters.due_date || ''
      );
      return;
    }

    // Auto-execute Khata & Stock voice commands immediately (no manual page visit or confirm click needed)
    if (parsed.auto_execute) {
      this.activeVoicePayload = null;
      await this.executeVoicePayload(parsed, true);
      if (parsed.follow_up_context) {
        this.pendingFollowUpContext = parsed.follow_up_context;
        this._setRetryButtonLabel('answer');
      }
      return;
    }

    // Confirmation required (Wholesaler purchase order, Stock add, or Sale deduction)
    if (parsed.requires_confirmation) {
      this.activeVoicePayload = parsed;
      if (actionCard) {
        actionCard.style.display = 'block';
        const summary = isHi
          ? (parsed.interpreted_summary_hindi || parsed.interpreted_summary_hinglish)
          : (parsed.interpreted_summary_english || parsed.interpreted_summary_hinglish || 'Confirm Action');
        document.getElementById('actionCardTitle').textContent = summary;
        const headingSpan = document.getElementById('voiceCardHeadingSpan');

        let detailsHtml = '';
        const p = parsed.parameters || {};
        if (parsed.intent === 'draft_order') {
          if (headingSpan) headingSpan.textContent = this.t('order_details_label', 'Order Details');
          const altHtml = Array.isArray(p.alternatives) && p.alternatives.length > 1
            ? `<div style="margin-top:8px; font-size:0.8rem; color:var(--text-secondary);">
                 ${this.t('अन्य सप्लायर चुनें:', 'Other wholesalers:')}<br>
                 <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
                   ${p.alternatives.map(alt => `
                     <button type="button" class="suggestion-chip-btn btn-switch-alt-wholesaler" data-wid="${alt.wholesaler_id}" data-wname="${alt.wholesaler_name}">
                       ${isHi ? alt.wholesaler_name_hindi : alt.wholesaler_name} (₹${alt.price_per_unit})
                     </button>
                   `).join('')}
                 </div>
               </div>`
            : '';
          detailsHtml = `
            <div class="action-details-row">
              <span>${this.t('थोक सप्लायर', 'Wholesaler')}:</span>
              <strong>${isHi ? (p.wholesaler_name_hindi || p.wholesaler_name) : p.wholesaler_name}${p.cheapest_picked ? ` (${this.t('सबसे सस्ता', 'Cheapest')})` : ''}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('सामान', 'Product')}:</span>
              <strong>${isHi ? (p.product_name_hindi || p.product_name) : p.product_name}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('मात्रा', 'Quantity')}:</span>
              <strong>${p.quantity} ${isHi ? (p.unit_hindi || p.unit) : p.unit}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('कुल अनुमानित राशि', 'Estimated Total')}:</span>
              <strong style="color:#10B981; font-size:1.15rem;">${this.formatCurrency(p.total_amount)}</strong>
            </div>
            ${altHtml}
          `;
          confirmBtn.textContent = this.t('हाँ, पक्का करो', 'Confirm Order');
        } else if (parsed.intent === 'record_sale') {
          if (headingSpan) headingSpan.textContent = this.t('बिक्री पुष्टि', 'Confirm Sale');
          detailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Product')}:</span><strong>${isHi ? (p.name_hi || p.name) : p.name}</strong></div>
            <div class="action-details-row"><span>${this.t('बिक्री मात्रा', 'Sold Qty')}:</span><strong style="color:#D97706;">−${p.quantity} ${isHi ? (p.unit_hi || p.unit) : p.unit}</strong></div>
            <div class="action-details-row"><span>${this.t('मौजूदा -> नया स्टॉक', 'Stock Now -> After')}:</span><strong>${p.previous_quantity} → ${p.new_quantity}</strong></div>
          `;
          confirmBtn.textContent = this.t('हाँ, बिक्री घटाएं', 'Confirm Sale');
        } else if (parsed.intent === 'add_stock') {
          if (headingSpan) headingSpan.textContent = this.t('स्टॉक पुष्टि', 'Confirm Stock Add');
          detailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Product')}:</span><strong>${isHi ? (p.name_hi || p.name) : p.name}</strong></div>
            <div class="action-details-row"><span>${this.t('जोड़ने की मात्रा', 'Add Qty')}:</span><strong style="color:#10B981;">+${p.quantity} ${isHi ? (p.unit_hi || p.unit) : p.unit}</strong></div>
            ${p.expiry_date ? `<div class="action-details-row"><span>${this.t('एक्सपायरी तारीख', 'Expiry')}:</span><strong>${this.formatDate(p.expiry_date, false)}</strong></div>` : ''}
          `;
          confirmBtn.textContent = this.t('हाँ, स्टॉक में जोड़ें', 'Confirm Add Stock');
        }
        const detailsEl = document.getElementById('actionCardDetails');
        detailsEl.innerHTML = detailsHtml;
        detailsEl.querySelectorAll('.btn-switch-alt-wholesaler').forEach(btn => {
          btn.addEventListener('click', () => {
            const wName = btn.getAttribute('data-wname');
            if (wName && p.product_name) {
              this.voiceEngine.simulateCommand(`${wName} se ${p.quantity} ${p.product_name} book karo`);
            }
          });
        });
      }
      if (confirmBtn) confirmBtn.style.display = 'inline-flex';
    } else {
      // Direct navigation or query - NEVER close voice modal automatically
      const p = parsed.parameters || {};
      if (parsed.filter) {
        if (parsed.target_tab === 'inventory') {
          this.inventoryFilter = parsed.filter;
          this.inventoryCategory = p.category || 'all';
          document.querySelectorAll('.filter-tab-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-filter') === parsed.filter);
          });
        }
      }
      if (parsed.target_tab) {
        this.switchTab(parsed.target_tab);
        const toastMsg = isHi
          ? (parsed.interpreted_summary_hindi || 'नेविगेशन सफल')
          : (parsed.interpreted_summary_english || parsed.interpreted_summary_hinglish || 'Done');
        this.showToast(toastMsg);
      }

      // Render informative summary/alerts right inside the voice popup on phone & desktop
      if (actionCard && confirmBtn) {
        if (Array.isArray(p.alert_items)) {
          document.getElementById('actionCardTitle').textContent = isHi
            ? (parsed.interpreted_summary_hindi || 'स्टॉक व एक्सपायरी अलर्ट')
            : (parsed.interpreted_summary_english || 'Stock & Expiry Alerts');
          document.getElementById('actionCardDetails').innerHTML = p.alert_items.length
            ? p.alert_items.map(item => {
                const iName = isHi ? (item.name_hi || item.name) : item.name;
                const iUnit = isHi ? (item.unit_hi || item.unit || '') : (item.unit || '');
                const tag = item.is_expiring_soon
                  ? `🔴 ${this.formatDate(item.expiry_date, false)}`
                  : `🟠 ${item.current_stock} ${iUnit}`;
                return `<div class="action-details-row"><span>${iName}</span><strong>${tag}</strong></div>`;
              }).join('')
            : `<div class="action-details-row"><span>${this.t('कोई अलर्ट नहीं — सारा स्टॉक ठीक है।', 'No alerts — all stock healthy.')}</span></div>`;
          confirmBtn.style.display = 'none';
          actionCard.style.display = 'block';
        } else if (parsed.intent === 'check_stock' && p.product_name) {
          document.getElementById('actionCardTitle').textContent = isHi ? (parsed.interpreted_summary_hindi || '') : (parsed.interpreted_summary_english || '');
          document.getElementById('actionCardDetails').innerHTML = `
            <div class="action-details-row"><span>${this.t('उपलब्ध स्टॉक', 'Available')}:</span><strong>${p.current_stock} ${isHi ? (p.unit_hi || p.unit || '') : (p.unit || '')}</strong></div>
            ${p.expiry_date ? `<div class="action-details-row"><span>${this.t('एक्सपायरी तारीख', 'Expiry')}:</span><strong>${this.formatDate(p.expiry_date, false)}</strong></div>` : ''}
          `;
          confirmBtn.style.display = 'none';
          actionCard.style.display = 'block';
        } else if ((parsed.intent === 'check_udhaar' || parsed.intent === 'check_total_udhaar') && (p.udhaar_balance !== undefined || p.total_udhaar !== undefined)) {
          document.getElementById('actionCardTitle').textContent = isHi ? (parsed.interpreted_summary_hindi || '') : (parsed.interpreted_summary_english || '');
          document.getElementById('actionCardDetails').innerHTML = parsed.intent === 'check_udhaar'
            ? `<div class="action-details-row"><span>${p.customer_name}</span><strong>${this.formatCurrency(p.udhaar_balance)}</strong></div>`
            : `<div class="action-details-row"><span>${this.t('कुल बकाया', 'Total Pending')}:</span><strong>${this.formatCurrency(p.total_udhaar)}</strong></div>`;
          confirmBtn.style.display = 'none';
          actionCard.style.display = 'block';
        }
      }
    }
  }

  async executeVoiceAction() {
    if (!this.activeVoicePayload) return;
    await this.executeVoicePayload(this.activeVoicePayload, false);
  }

  async executeVoicePayload(payload, fromAutoExecute = false) {
    if (!payload) return;
    const { intent, action_payload, parameters } = payload;
    const isHi = this.currentLang === 'hindi';

    try {
      let confirmSpeech = '';
      let summaryDetailsHtml = '';

      if (intent === 'draft_order') {
        const res = await API.createOrder({ ...action_payload, bypass_moq: true, created_via: 'voice' });
        if (res.success) {
          const prodName = isHi ? (parameters.product_name_hindi || parameters.product_name || 'सामान') : (parameters.product_name || 'product');
          const qty = parameters.quantity || 1;
          const unit = isHi ? (parameters.unit_hindi || parameters.unit || 'पैकेट') : (parameters.unit || 'units');
          const wName = isHi ? (parameters.wholesaler_name_hindi || parameters.wholesaler_name || 'सप्लायर') : (parameters.wholesaler_name || 'supplier');
          confirmSpeech = isHi
            ? `${prodName} के ${qty} ${unit} ${wName} को बुक हो गए।`
            : `Booked ${qty} ${unit} of ${prodName} from ${wName}.`;
          this._startOrderSimulatedProgress(res.order.id);
          this.showToast(this.t(`ऑर्डर #${res.order.id} दर्ज हुआ!`, `Order #${res.order.id} placed!`));
          await this.loadInventory();
          await this.loadDashboardData();
          this.switchTab('orders');
        } else {
          this.showToast(res.error || 'Order placing failed');
          return;
        }
      } else if (intent === 'record_payment') {
        const res = await API.recordPayment(action_payload.customer_id, action_payload.amount, action_payload.note);
        if (res.success) {
          const newBal = res.customer?.udhaar_balance ?? parameters.remaining_balance ?? 0;
          confirmSpeech = isHi
            ? `${parameters.customer_name_hindi || parameters.customer_name} के ₹${action_payload.amount} जमा हो गए। शेष उधार ${this.formatCurrency(newBal)}।`
            : `Recorded ₹${action_payload.amount} payment from ${parameters.customer_name}. Remaining ${this.formatCurrency(newBal)}.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('ग्राहक', 'Customer')}:</span> <strong>${isHi ? (parameters.customer_name_hindi || parameters.customer_name) : parameters.customer_name}</strong></div>
            <div class="action-details-row"><span>${this.t('जमा राशि', 'Paid')}:</span> <strong>${this.formatCurrency(action_payload.amount)}</strong></div>
            <div class="action-details-row"><span>${this.t('शेष बकाया', 'Balance')}:</span> <strong>${this.formatCurrency(newBal)}</strong></div>
          `;
          this.showToast(confirmSpeech);
        }
      } else if (intent === 'mark_paid') {
        const res = await API.markCustomerPaid(action_payload.customer_id);
        if (res.success) {
          confirmSpeech = isHi
            ? `${parameters.customer_name_hindi || parameters.customer_name} का खाता चुकता कर दिया गया।`
            : `Marked ${parameters.customer_name}'s Khata as ₹0 paid.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('ग्राहक', 'Customer')}:</span> <strong>${isHi ? (parameters.customer_name_hindi || parameters.customer_name) : parameters.customer_name}</strong></div>
            <div class="action-details-row"><span>${this.t('स्थिति', 'Status')}:</span> <strong style="color:#10B981;">✓ ${this.t('चुकता (₹0)', 'Cleared (₹0)')}</strong></div>
          `;
          this.showToast(confirmSpeech);
        }
      } else if (intent === 'remove_customer') {
        const res = await API.deleteCustomer(action_payload.customer_id);
        if (res.success) {
          confirmSpeech = isHi
            ? `${parameters.customer_name_hindi || parameters.customer_name} को खाता बुक से हटा दिया गया।`
            : `Removed ${parameters.customer_name} from Khata Book.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('हटाया गया ग्राहक', 'Removed Customer')}:</span> <strong>${isHi ? (parameters.customer_name_hindi || parameters.customer_name) : parameters.customer_name}</strong></div>
          `;
          this.showToast(confirmSpeech);
        }
      } else if (intent === 'add_udhaar') {
        let custRes = null;
        if (!action_payload.customer_id) {
          custRes = await API.addCustomer({
            name: action_payload.customer_name,
            phone: '9000000099',
            amount: action_payload.amount,
            items: action_payload.items || ''
          });
        } else {
          custRes = await API.addUdhaar(action_payload.customer_id, action_payload.amount, action_payload.items || '');
        }
        const updatedBal = custRes?.customer?.udhaar_balance ?? parameters.new_balance ?? action_payload.amount;
        const dueDisplay = custRes?.customer?.due_date ? this.formatDate(custRes.customer.due_date, false) : '';
        confirmSpeech = action_payload.amount > 0
          ? (isHi
              ? `${action_payload.customer_name} के खाते में ₹${action_payload.amount} उधार जुड़ गया। कुल बकाया ${this.formatCurrency(updatedBal)}।`
              : `Added ₹${action_payload.amount} udhaar for ${action_payload.customer_name}. Total balance ${this.formatCurrency(updatedBal)}.`)
          : (isHi
              ? `${action_payload.customer_name} के खाते में ${action_payload.items || 'सामान'} जुड़ गया। अब राशि बोलें या माइक बंद करें।`
              : `Saved ${action_payload.items || 'items'} for ${action_payload.customer_name}. Tap to add amount if needed.`);
        summaryDetailsHtml = `
          <div class="action-details-row"><span>${this.t('ग्राहक', 'Customer')}:</span> <strong>${action_payload.customer_name}${parameters.is_new_customer ? (isHi ? ' (नया)' : ' (New)') : ''}</strong></div>
          ${action_payload.items ? `<div class="action-details-row"><span>${this.t('सामान', 'Items')}:</span> <strong>${action_payload.items}</strong></div>` : ''}
          <div class="action-details-row"><span>${this.t('जोड़ा गया उधार', 'Added Udhaar')}:</span> <strong>${action_payload.amount > 0 ? '+' + this.formatCurrency(action_payload.amount) : this.t('राशि बाकी (रुपये बोलें)', 'Amount pending')}</strong></div>
          <div class="action-details-row"><span>${this.t('कुल बकाया', 'New Balance')}:</span> <strong>${this.formatCurrency(updatedBal)}</strong></div>
          ${dueDisplay ? `<div class="action-details-row"><span>${this.t('नियत तारीख (Pending)', 'Due Date (Pending)')}:</span> <strong>${dueDisplay}</strong></div>` : ''}
        `;
        this.showToast(confirmSpeech);
      } else if (intent === 'add_stock') {
        let stockRes = null;
        if (action_payload.existing_item_id) {
          stockRes = await API.restockInventoryItem(action_payload.existing_item_id, action_payload.quantity);
          if (action_payload.expiry_date) {
            stockRes = await API.updateInventoryItem(action_payload.existing_item_id, { expiryDate: action_payload.expiry_date });
          }
        } else if (action_payload.productId) {
          stockRes = await API.addCatalogItemToStock(action_payload.productId, {
            qty: action_payload.quantity,
            expiryDate: action_payload.expiry_date || ''
          });
        } else {
          stockRes = await API.addInventoryItem({
            name: action_payload.name,
            nameHi: action_payload.name_hi || action_payload.name,
            quantity: action_payload.quantity,
            unit: action_payload.unit,
            unitHi: action_payload.unit_hi || action_payload.unit,
            price: 50,
            lowStockLimit: 5,
            expiryDate: action_payload.expiry_date || ''
          });
        }
        const newTotalQty = stockRes?.item?.current_stock ?? action_payload.quantity;
        confirmSpeech = isHi
          ? `${action_payload.name_hi || action_payload.name} के ${action_payload.quantity} ${action_payload.unit_hi || action_payload.unit} स्टॉक में जुड़ गए। कुल ${newTotalQty}।`
          : `Added ${action_payload.quantity} ${action_payload.unit} of ${action_payload.name} to stock. Total ${newTotalQty}.`;
        summaryDetailsHtml = `
          <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${isHi ? (action_payload.name_hi || action_payload.name) : action_payload.name}</strong></div>
          <div class="action-details-row"><span>${this.t('जोड़ा गया', 'Added')}:</span> <strong>+${action_payload.quantity} ${isHi ? (action_payload.unit_hi || action_payload.unit) : action_payload.unit}</strong></div>
          <div class="action-details-row"><span>${this.t('नया कुल स्टॉक', 'New Stock')}:</span> <strong>${newTotalQty} ${isHi ? (action_payload.unit_hi || action_payload.unit) : action_payload.unit}</strong></div>
          ${action_payload.expiry_date ? `<div class="action-details-row"><span>${this.t('एक्सपायरी तारीख', 'Expiry Date')}:</span> <strong>${this.formatDate(action_payload.expiry_date, false)}</strong></div>` : ''}
        `;
        await this.loadInventory();
        await this.loadDashboardData();
        this.showToast(confirmSpeech);
      } else if (intent === 'record_sale') {
        const res = await API.recordSale(action_payload.item_id, action_payload.quantity);
        if (res.success) {
          this._lastVoiceSaleSnapshot = {
            itemId: action_payload.item_id,
            previousQty: res.previousQty,
            name: isHi ? (parameters.name_hi || parameters.name) : parameters.name
          };
          const leftQty = res.nextQty;
          confirmSpeech = isHi
            ? `${parameters.name_hi || parameters.name} के ${res.deductedQty} ${parameters.unit_hi || parameters.unit} बिक्री में घटाए। बचे: ${leftQty}।`
            : `Recorded sale of ${res.deductedQty} ${parameters.unit} of ${parameters.name}. ${leftQty} left.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${isHi ? (parameters.name_hi || parameters.name) : parameters.name}</strong></div>
            <div class="action-details-row"><span>${this.t('बिक्री घटाई गई', 'Deducted')}:</span> <strong>−${res.deductedQty} ${isHi ? (parameters.unit_hi || parameters.unit) : parameters.unit}</strong></div>
            <div class="action-details-row"><span>${this.t('बचा स्टॉक', 'Remaining Stock')}:</span> <strong>${leftQty}</strong></div>
            <div style="margin-top:8px;">
              <button type="button" id="btnUndoVoiceSale" class="btn btn-secondary btn-sm">↩️ ${this.t('बिक्री वापस करें (Undo)', 'Undo Sale')}</button>
            </div>
          `;
          await this.loadInventory();
          await this.loadDashboardData();
          this.showToast(confirmSpeech);
        } else {
          this.showToast(res.error || 'Sale recording failed');
          return;
        }
      } else if (intent === 'mark_expiring') {
        let expRes = null;
        if (action_payload.existing_item_id) {
          const updates = { expiryDate: action_payload.expiry_date };
          if (action_payload.quantity_specified) updates.quantity = action_payload.quantity;
          expRes = await API.updateInventoryItem(action_payload.existing_item_id, updates);
        } else {
          expRes = await API.addInventoryItem({
            name: action_payload.name,
            nameHi: action_payload.name_hi || action_payload.name,
            quantity: action_payload.quantity || 1,
            unit: action_payload.unit || 'packets',
            unitHi: action_payload.unit_hi || action_payload.unit || 'पैकेट',
            price: 10,
            lowStockLimit: 5,
            expiryDate: action_payload.expiry_date
          });
        }
        const savedItem = expRes?.item;
        const expDisp = this.formatDate(savedItem?.expiry_date || action_payload.expiry_date, false);
        const itemLabel = isHi ? (action_payload.name_hi || action_payload.name) : action_payload.name;
        const qtyDisp = savedItem?.current_stock ?? action_payload.quantity ?? 1;
        const unitDisp = isHi ? (action_payload.unit_hi || action_payload.unit) : action_payload.unit;

        confirmSpeech = isHi
          ? `${itemLabel} को 'जल्द एक्सपायरी' (${expDisp}) में जोड़ दिया गया है।`
          : `Added ${itemLabel} to Expiring Soon (expires ${expDisp}).`;
        summaryDetailsHtml = `
          <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${itemLabel}</strong></div>
          <div class="action-details-row"><span>${this.t('मात्रा', 'Stock')}:</span> <strong>${qtyDisp} ${unitDisp}</strong></div>
          <div class="action-details-row"><span>${this.t('एक्सपायरी तारीख', 'Expiry Date')}:</span> <strong style="color:#EF4444;">🔴 ${expDisp}</strong></div>
        `;
        this.inventoryFilter = 'expiring';
        document.querySelectorAll('.filter-tab-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-filter') === 'expiring');
        });
        this.showToast(confirmSpeech);
      } else if (intent === 'update_expiry') {
        const res = await API.updateInventoryItem(action_payload.item_id, { expiryDate: action_payload.expiry_date });
        if (res.success) {
          const expDisp = this.formatDate(action_payload.expiry_date, false);
          confirmSpeech = isHi
            ? `${parameters.name_hi || parameters.name} की एक्सपायरी तारीख ${expDisp} सेट कर दी गई।`
            : `Updated expiry date for ${parameters.name} to ${expDisp}.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${isHi ? (parameters.name_hi || parameters.name) : parameters.name}</strong></div>
            <div class="action-details-row"><span>${this.t('नई एक्सपायरी तारीख', 'New Expiry')}:</span> <strong>${expDisp}</strong></div>
          `;
          this.showToast(confirmSpeech);
        }
      } else if (intent === 'clear_expiry_alert') {
        const res = await API.updateInventoryItem(action_payload.item_id, { expiryDate: '' });
        if (res.success) {
          confirmSpeech = isHi
            ? `${parameters.name_hi || parameters.name} का एक्सपायरी रिमाइंडर हटा दिया गया।`
            : `Cleared expiry alert for ${parameters.name}.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${isHi ? (parameters.name_hi || parameters.name) : parameters.name}</strong></div>
            <div class="action-details-row"><span>${this.t('स्थिति', 'Status')}:</span> <strong style="color:#16A34A;">✓ ${this.t('एक्सपायरी अलर्ट हटाया गया', 'Alert Cleared')}</strong></div>
          `;
          this.showToast(confirmSpeech);
        }
      } else if (intent === 'remove_stock') {
        if (action_payload.mode === 'delete') {
          await API.deleteInventoryItem(action_payload.item_id);
          confirmSpeech = isHi
            ? `${parameters.name_hi || parameters.name} को स्टॉक से हटा दिया गया।`
            : `Deleted ${parameters.name} from stock.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('हटाया गया सामान', 'Removed Item')}:</span> <strong>${isHi ? (parameters.name_hi || parameters.name) : parameters.name}</strong></div>
          `;
        } else {
          const res = await API.updateInventoryItem(action_payload.item_id, { quantity: action_payload.new_quantity });
          const leftQty = res?.item?.current_stock ?? action_payload.new_quantity;
          confirmSpeech = isHi
            ? `${parameters.name_hi || parameters.name} से ${action_payload.quantity} ${parameters.unit_hi || parameters.unit} कम हो गए। अब ${leftQty} बचे हैं।`
            : `Reduced ${action_payload.quantity} ${parameters.unit} of ${parameters.name}. ${leftQty} left.`;
          summaryDetailsHtml = `
            <div class="action-details-row"><span>${this.t('सामान', 'Item')}:</span> <strong>${isHi ? (parameters.name_hi || parameters.name) : parameters.name}</strong></div>
            <div class="action-details-row"><span>${this.t('कम किया गया', 'Removed')}:</span> <strong>-${action_payload.quantity} ${isHi ? (parameters.unit_hi || parameters.unit) : parameters.unit}</strong></div>
            <div class="action-details-row"><span>${this.t('बचा स्टॉक', 'Remaining Stock')}:</span> <strong>${leftQty} ${isHi ? (parameters.unit_hi || parameters.unit) : parameters.unit}</strong></div>
          `;
        }
        this.showToast(confirmSpeech);
      }

      if (confirmSpeech) {
        const spokenBox = document.getElementById('voiceSpokenReplyBox');
        const spokenText = document.getElementById('voiceSpokenReplyText');
        const actionCard = document.getElementById('voiceActionCard');
        const confirmBtn = document.getElementById('voiceModalConfirmBtn');
        const cardTitle = document.getElementById('actionCardTitle');
        const cardDetails = document.getElementById('actionCardDetails');

        if (summaryDetailsHtml && actionCard && cardTitle && cardDetails) {
          const headingSpan = document.getElementById('voiceCardHeadingSpan');
          if (headingSpan) {
            headingSpan.textContent = (intent === 'add_udhaar' || intent === 'record_payment' || intent === 'mark_paid' || intent === 'remove_customer')
              ? this.t('खाता अपडेट', 'Khata Update')
              : this.t('स्टॉक व एक्सपायरी', 'Stock & Expiry');
          }
          cardTitle.textContent = isHi
            ? (payload.interpreted_summary_hindi || payload.interpreted_summary_hinglish)
            : (payload.interpreted_summary_english || payload.interpreted_summary_hinglish || 'Done');
          cardDetails.innerHTML = summaryDetailsHtml;
          actionCard.style.display = 'block';
          document.getElementById('btnUndoVoiceSale')?.addEventListener('click', async () => {
            if (!this._lastVoiceSaleSnapshot) return;
            const snap = this._lastVoiceSaleSnapshot;
            const restoreRes = await API.restoreSale(snap.itemId, snap.previousQty);
            if (restoreRes.success) {
              this._lastVoiceSaleSnapshot = null;
              await this.loadInventory();
              await this.loadDashboardData();
              const msg = isHi
                ? `↩️ बिक्री वापस हुई! ${snap.name} का स्टॉक फिर ${snap.previousQty} हो गया।`
                : `↩️ Undid sale! ${snap.name} restored to ${snap.previousQty}.`;
              if (spokenText) spokenText.textContent = msg;
              cardDetails.innerHTML = `<div class="action-details-row"><span>${msg}</span></div>`;
              this.showToast(msg);
            }
          });
        } else if (actionCard) {
          actionCard.style.display = 'none';
        }
        if (confirmBtn) confirmBtn.style.display = 'none';
        if (spokenBox && spokenText) {
          spokenText.textContent = confirmSpeech;
          spokenBox.style.display = 'flex';
        }
        if (!fromAutoExecute) {
          this.voiceEngine.speak(confirmSpeech, isHi ? 'hindi' : 'english');
        }
      }

      this.activeVoicePayload = null;
      await this.loadDashboardData();
      if (this.currentTab === 'passbook') await this.loadPassbook();
      if (this.currentTab === 'inventory') await this.loadInventory();
      if (this.currentTab === 'orders') await this.loadKiranaOrders();
    } catch (e) {
      this.showToast('Error executing action: ' + e.message);
    }
  }

  handleVoiceError(errMsg, errCode = '') {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');
    const suggestionsBox = document.getElementById('voiceSuggestionsBox');
    if (statusText) statusText.textContent = errMsg;
    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    this._updateMicControlsDisabledState('idle');
    this._setRetryButtonLabel('tap_again');
    if (errCode === 'no-speech' || errCode === 'network' || errCode === 'aborted' || errCode === 'unsupported') {
      if (suggestionsBox) suggestionsBox.style.display = 'block';
    }
    this.showToast(errMsg);
  }

  // ================= 1. KHATA BOOK (DESKTOP TABLE & ACTIONS) =================
  async loadPassbook() {
    const tbody = document.getElementById('khataTableBody');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:28px;">${this.t('खाता लोड हो रहा है...', 'Loading Khata Book...')}</td></tr>`;

    try {
      const data = await API.getPassbook();
      const customers = data.customers || [];
      const isHi = this.currentLang === 'hindi';

      // Summary Stats
      const totalUdhaar = customers.reduce((sum, c) => sum + (c.udhaar_balance || 0), 0);
      const totalEl = document.getElementById('khataStatTotalAmt');
      if (totalEl) totalEl.textContent = this.formatCurrency(totalUdhaar);

      const custEl = document.getElementById('khataStatCustCount');
      if (custEl) custEl.textContent = customers.length;

      const clearedCount = customers.filter(c => c.udhaar_balance === 0).length;
      const clearedEl = document.getElementById('khataStatClearedCount');
      if (clearedEl) clearedEl.textContent = clearedCount;

      if (!customers.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:28px;">${this.t('कोई ग्राहक खाता नहीं मिला।', 'No customer records.')}</td></tr>`;
        return;
      }

      tbody.innerHTML = customers.map(c => {
        const name = isHi ? (c.customer_name_hindi || c.customer_name) : c.customer_name;
        const isCleared = (c.udhaar_balance || 0) === 0;
        const dueDate = c.due_date ? this.formatDate(c.due_date, false) : '15/12/2026';
        const borrowedList = c.borrowed_items && c.borrowed_items.length 
          ? c.borrowed_items.map(bi => `<span class="badge-tag badge-info" style="margin:2px;">${isHi ? (bi.item_hi || bi.item_hindi || bi.item) : (bi.item_en || bi.item_hinglish || bi.item)}</span>`).join('')
          : `<span style="color:var(--text-secondary);">${this.t('कोई खाली सामान बकाया नहीं', 'None')}</span>`;

        return `
          <tr id="customer_${c.id}">
            <td data-label="${this.t('th_customer_name', 'Customer')}">
              <strong>${name}</strong>
              <div style="font-size:0.82rem; color:var(--text-secondary);">${c.address || ''}</div>
            </td>
            <td data-label="${this.t('th_phone', 'Phone')}">📞 ${c.phone}</td>
            <td data-label="${this.t('th_amount', 'Balance')}">
              <span class="${isCleared ? 'text-success' : 'text-danger'}" style="font-weight:800; font-size:1.1rem;">
                ${this.formatCurrency(c.udhaar_balance)}
              </span>
              <div style="font-size:0.78rem;">${isCleared ? this.t('✓ चुकता', 'Cleared') : this.t('उधार बाकी', 'Pending')}</div>
            </td>
            <td data-label="${this.t('th_due_date', 'Due Date')}">📅 ${dueDate}</td>
            <td data-label="${this.t('th_items', 'Items')}">${borrowedList}</td>
            <td>
              <div class="khata-actions-grid">
                ${!isCleared ? `
                <div class="khata-actions-row">
                  <button class="btn btn-whatsapp btn-sm btn-table-wa" 
                    title="${this.t('btn_wa_reminder', 'WhatsApp Reminder')}"
                    data-name="${name}" 
                    data-phone="${c.phone}" 
                    data-amount="${c.udhaar_balance}" 
                    data-due="${dueDate}">
                    💬 ${this.t('btn_table_wa', 'WhatsApp')}
                  </button>
                  <button class="btn btn-secondary btn-sm btn-table-pay" 
                    title="${this.t('btn_record_payment', 'Record Payment')}"
                    data-id="${c.id}" 
                    data-name="${name}">
                    💵 ${this.t('btn_table_pay', 'Pay')}
                  </button>
                  <button class="btn btn-primary btn-sm btn-table-paid"
                    data-id="${c.id}"
                    data-name="${name}">
                    ✓ ${this.t('btn_mark_paid', 'Paid')}
                  </button>
                </div>` : ''}
                <div class="khata-actions-row">
                  <button class="btn btn-secondary btn-sm btn-table-edit" data-id="${c.id}">
                    ✏️ ${this.t('btn_edit', 'Edit')}
                  </button>
                  <button class="btn btn-danger btn-sm btn-table-delete" data-id="${c.id}">
                    🗑️ ${this.t('btn_delete', 'Delete')}
                  </button>
                </div>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.btn-table-wa').forEach(b => {
        b.addEventListener('click', (e) => {
          const name = e.currentTarget.getAttribute('data-name');
          const phone = e.currentTarget.getAttribute('data-phone');
          const amount = e.currentTarget.getAttribute('data-amount');
          const due = e.currentTarget.getAttribute('data-due');
          this.sendWhatsAppReminderDirect(name, phone, amount, due);
        });
      });

      tbody.querySelectorAll('.btn-table-pay').forEach(b => {
        b.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          const name = e.currentTarget.getAttribute('data-name');
          this.showPaymentModal(id, name);
        });
      });

      tbody.querySelectorAll('.btn-table-paid').forEach(b => {
        b.addEventListener('click', async (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          const res = await API.markCustomerPaid(id);
          if (res.success) {
            this.showToast(this.t('toast_marked_paid', 'Marked as paid!'));
            await this.loadPassbook();
            await this.loadDashboardData();
          }
        });
      });

      tbody.querySelectorAll('.btn-table-edit').forEach(b => {
        b.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          const customer = customers.find(x => String(x.id) === String(id));
          if (customer) this.openCustomerModal('edit', customer);
        });
      });

      tbody.querySelectorAll('.btn-table-delete').forEach(b => {
        b.addEventListener('click', async (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          if (!confirm(this.t('confirm_delete_cust', 'Delete this customer from Khata Book?'))) return;
          const res = await API.deleteCustomer(id);
          if (res.success) {
            this.showToast(this.t('toast_cust_deleted', 'Customer deleted.'));
            await this.loadPassbook();
            await this.loadDashboardData();
          }
        });
      });

    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger); padding:28px;">Error: ${e.message}</td></tr>`;
    }
  }

  sendWhatsAppReminderDirect(cName, phone, amount, due) {
    const numericAmt = Number(amount || 0);
    if (numericAmt <= 0) {
      this.showToast(this.t(
        `${cName} का हिसाब ₹0 (चुकता) है — व्हाट्सएप तकादा भेजने की ज़रूरत नहीं है।`,
        `${cName} has ₹0 balance (already cleared) — no WhatsApp reminder needed.`
      ));
      return;
    }
    const isHi = this.currentLang === 'hindi';
    const formattedAmt = this.formatCurrency(amount);
    const shopName = this.currentUser
      ? (isHi ? (this.currentUser.shopNameHi || this.currentUser.shopName) : this.currentUser.shopName)
      : (isHi ? 'जय दुर्गा किराना स्टोर' : 'Jai Durga Kirana Store');

    const message = isHi
      ? `नमस्ते ${cName} जी, ${shopName} से आपका ${formattedAmt} का उधार बाकी है। कृपया ${due} तक भुगतान कर दें। धन्यवाद।`
      : `Namaste ${cName} ji, reminder from ${shopName}: balance ${formattedAmt} is due by ${due}. Please clear the payment. Thank you.`;

    // Never pass stored customer phone numbers to WhatsApp URL; let user pick the contact in WhatsApp
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    
    const modal = document.getElementById('whatsappModal');
    if (modal) {
      document.getElementById('waCustomerName').textContent = cName;
      document.getElementById('waCustomerPhone').textContent = phone || '+91 90000 00000';
      document.getElementById('waMessagePreview').textContent = message;
      document.getElementById('btnSendWhatsAppSimulated').onclick = () => {
        modal.classList.remove('active');
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        this.showToast(this.t('व्हाट्सएप संदेश खोला गया!', 'Opening WhatsApp...'));
      };
      modal.classList.add('active');
    } else {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  }

  showPaymentModal(customerId, customerName) {
    const modal = document.getElementById('paymentModal');
    if (!modal) return;
    document.getElementById('payCustomerName').textContent = customerName;
    document.getElementById('payCustomerId').value = customerId;
    document.getElementById('payAmountInput').value = '500';
    modal.classList.add('active');

    document.getElementById('formRecordPayment').onsubmit = async (e) => {
      e.preventDefault();
      const amt = parseFloat(document.getElementById('payAmountInput').value);
      if (!amt || amt <= 0) return;
      const res = await API.recordPayment(customerId, amt, 'Cash Payment at Counter');
      if (res.success) {
        modal.classList.remove('active');
        const isHi = this.currentLang === 'hindi';
        const confirmSpeech = isHi 
          ? `रुपये ${amt} का भुगतान जमा हो गया।`
          : `Payment of ${this.formatCurrency(amt)} recorded successfully.`;
        this.voiceEngine.speak(confirmSpeech, isHi ? 'hindi' : 'english');
        this.showToast(this.t('toast_payment_success', isHi ? `भुगतान ${this.formatCurrency(amt)} दर्ज हुआ!` : 'Payment recorded successfully.'));
        await this.loadPassbook();
        await this.loadDashboardData();
      }
    };
  }

  async openCustomerModal(mode = 'new', customer = null) {
    const modal = document.getElementById('customerModal');
    if (!modal) return;
    const isHi = this.currentLang === 'hindi';

    document.getElementById('custModalMode').value = mode;
    document.getElementById('custEditId').value = customer ? customer.id : '';
    const errEl = document.getElementById('custModalError');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const titleEl = document.getElementById('customerModalTitle');
    const selectGrp = document.getElementById('custSelectGroup');
    const selectEl = document.getElementById('custSelectExisting');
    const nameGrp = document.getElementById('custNameGroup');
    const phoneGrp = document.getElementById('custPhoneGroup');
    const nameInp = document.getElementById('custNameInput');
    const phoneInp = document.getElementById('custPhoneInput');
    const amtInp = document.getElementById('custAmountInput');
    const itemsInp = document.getElementById('custItemsInput');
    const dueInp = document.getElementById('custDueInput');

    const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    if (mode === 'edit' && customer) {
      if (titleEl) titleEl.textContent = this.t('cust_modal_edit_title', 'Edit Customer');
      if (selectGrp) selectGrp.style.display = 'none';
      if (nameGrp) nameGrp.style.display = 'block';
      if (phoneGrp) phoneGrp.style.display = 'block';
      if (nameInp) { nameInp.value = customer.customer_name || ''; nameInp.required = true; }
      if (phoneInp) phoneInp.value = String(customer.phone || '').replace(/\D/g, '').slice(-10);
      if (amtInp) amtInp.value = customer.udhaar_balance || 0;
      if (itemsInp) itemsInp.value = (customer.borrowed_items || []).map(b => b.item || b.item_en).filter(Boolean).join(', ');
      if (dueInp) dueInp.value = (customer.due_date || defaultDue).split('T')[0];
    } else if (mode === 'udhaar') {
      if (titleEl) titleEl.textContent = this.t('cust_modal_udhaar_title', 'Add Udhaar');
      const pb = await API.getPassbook();
      const list = pb.customers || [];
      if (selectEl) {
        selectEl.innerHTML = list.map(c => {
          const cname = isHi ? (c.customer_name_hindi || c.customer_name) : c.customer_name;
          return `<option value="${c.id}">${cname} (${this.formatCurrency(c.udhaar_balance)})</option>`;
        }).join('') + `<option value="__new__">${this.t('cust_opt_new', '-- Add New Customer --')}</option>`;
        if (list.length > 0) {
          selectEl.value = list[0].id;
          if (nameGrp) nameGrp.style.display = 'none';
          if (phoneGrp) phoneGrp.style.display = 'none';
          if (nameInp) nameInp.required = false;
        } else {
          selectEl.value = '__new__';
          if (nameGrp) nameGrp.style.display = 'block';
          if (phoneGrp) phoneGrp.style.display = 'block';
          if (nameInp) nameInp.required = true;
        }
      }
      if (selectGrp) selectGrp.style.display = 'block';
      if (nameInp) nameInp.value = '';
      if (phoneInp) phoneInp.value = '9000000010';
      if (amtInp) amtInp.value = '100';
      if (itemsInp) itemsInp.value = '';
      if (dueInp) dueInp.value = defaultDue;
    } else {
      if (titleEl) titleEl.textContent = this.t('cust_modal_add_title', 'New Customer');
      if (selectGrp) selectGrp.style.display = 'none';
      if (nameGrp) nameGrp.style.display = 'block';
      if (phoneGrp) phoneGrp.style.display = 'block';
      if (nameInp) { nameInp.value = ''; nameInp.required = true; }
      if (phoneInp) phoneInp.value = '9000000010';
      if (amtInp) amtInp.value = '0';
      if (itemsInp) itemsInp.value = '';
      if (dueInp) dueInp.value = defaultDue;
    }

    modal.classList.add('active');
  }

  async handleCustomerModalSubmit() {
    const mode = document.getElementById('custModalMode')?.value || 'new';
    const editId = document.getElementById('custEditId')?.value || '';
    const selectedId = document.getElementById('custSelectExisting')?.value || '__new__';
    const name = document.getElementById('custNameInput')?.value.trim() || '';
    const phoneDigits = (document.getElementById('custPhoneInput')?.value || '').replace(/\D/g, '').slice(-10) || '9000000010';
    const amount = parseFloat(document.getElementById('custAmountInput')?.value || '0') || 0;
    const items = document.getElementById('custItemsInput')?.value.trim() || '';
    const dueDate = document.getElementById('custDueInput')?.value || '';
    const errEl = document.getElementById('custModalError');

    const showErr = (msg) => {
      if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
    };

    if (mode === 'edit' && editId) {
      if (!name) { showErr(this.t('reg_err_owner', 'Name is required.')); return; }
      await API.updateCustomer(editId, { name, phone: phoneDigits, amount, items, dueDate });
    } else if (mode === 'udhaar' && selectedId !== '__new__') {
      if (amount <= 0) { showErr(this.t('उधार राशि 0 से अधिक होनी चाहिए।', 'Udhaar amount must be greater than 0.')); return; }
      await API.addUdhaar(selectedId, amount, items, dueDate);
    } else {
      if (!name) { showErr(this.t('कृपया ग्राहक का नाम दर्ज करें।', 'Please enter customer name.')); return; }
      await API.addCustomer({ name, phone: phoneDigits, amount, items, dueDate });
    }

    document.getElementById('customerModal')?.classList.remove('active');
    this.showToast(this.t('toast_cust_saved', 'Customer saved!'));
    await this.loadPassbook();
    await this.loadDashboardData();
  }

  // ================= 2. STOCK & EXPIRY (SUPERMARKET CATALOG + CHUNKED RENDER) =================
  _fuzzyCatalogMatch(searchStr, query) {
    if (!query) return true;
    const hay = String(searchStr || '').toLowerCase();
    const q = String(query || '').toLowerCase().trim();
    if (!q) return true;
    if (hay.includes(q)) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every(t => hay.includes(t))) return true;
    // Lightweight consonantal / typo tolerance for phonetic Hinglish queries (e.g. "chavl" -> "chawal")
    const stripVowels = (s) => s.replace(/[aeiou]/g, '');
    const qNoV = stripVowels(q);
    if (qNoV.length >= 3) {
      const words = hay.split(/[\s,()/-]+/);
      for (const w of words) {
        if (w.length < 3) continue;
        if (stripVowels(w).includes(qNoV)) return true;
        if (Math.abs(w.length - q.length) <= 1 && w.slice(0, 2) === q.slice(0, 2)) {
          let diff = 0;
          const m = Math.min(w.length, q.length);
          for (let i = 0; i < m; i++) if (w[i] !== q[i]) diff++;
          diff += Math.abs(w.length - q.length);
          if (diff <= 1) return true;
        }
      }
    }
    return false;
  }

  _updateStockSectionHeader() {
    const titleEl = document.getElementById('stockSectionTitle');
    if (!titleEl) return;
    if (this.inventoryFilter === 'low') {
      titleEl.textContent = this.t('stock_sec_low', 'Low Stock');
    } else if (this.inventoryFilter === 'expiring') {
      titleEl.textContent = this.t('stock_sec_exp', 'Expiring Soon');
    } else if (this.inventoryFilter === 'out') {
      titleEl.textContent = this.t('stock_sec_out', 'Out of Stock');
    } else if (this.inventoryFilter === 'not_stocked') {
      titleEl.textContent = this.t('stock_sec_not_stocked', 'Master Catalog (Not Stocked Yet)');
    } else {
      titleEl.textContent = this.t('stock_sec_all', 'All Items');
    }
  }

  _renderStockCategoryChips() {
    const wrap = document.getElementById('stockCategoryChips');
    if (!wrap) return;
    const isHi = this.currentLang === 'hindi';
    const cats = (typeof window !== 'undefined' && Array.isArray(window.CATALOG_CATEGORIES))
      ? window.CATALOG_CATEGORIES
      : [];
    const activeCat = this.inventoryCategory || 'all';
    const chips = [
      `<button type="button" class="stock-cat-chip ${activeCat === 'all' ? 'active' : ''}" data-cat="all">${isHi ? '🛒 सभी श्रेणियाँ' : '🛒 All Categories'}</button>`
    ];
    for (const c of cats) {
      chips.push(
        `<button type="button" class="stock-cat-chip ${activeCat === c.key ? 'active' : ''}" data-cat="${c.key}">${c.icon || '📦'} ${isHi ? c.hi : c.key}</button>`
      );
    }
    wrap.innerHTML = chips.join('');
    wrap.querySelectorAll('.stock-cat-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        this.inventoryCategory = btn.getAttribute('data-cat') || 'all';
        this.inventorySubcategory = 'all';
        this.inventoryBrand = 'all';
        this.inventoryVisibleCount = this.inventoryPageSize;
        this.loadInventory();
      });
    });
  }

  _populateStockDropdowns(pool) {
    const subSel = document.getElementById('stockSubcategorySelect');
    const brandSel = document.getElementById('stockBrandSelect');
    const isHi = this.currentLang === 'hindi';
    if (subSel) {
      const subs = [...new Set(pool.map(x => x.subcategory).filter(Boolean))].sort();
      const prev = this.inventorySubcategory || 'all';
      subSel.innerHTML = `<option value="all">${isHi ? 'सभी उप-श्रेणियाँ' : 'All Subcategories'}</option>` +
        subs.map(s => `<option value="${s}">${s}</option>`).join('');
      subSel.value = subs.includes(prev) ? prev : 'all';
      this.inventorySubcategory = subSel.value;
    }
    if (brandSel) {
      const brands = [...new Set(pool.map(x => x.brand).filter(Boolean))].sort();
      const prevB = this.inventoryBrand || 'all';
      brandSel.innerHTML = `<option value="all">${isHi ? 'सभी ब्रांड' : 'All Brands'}</option>` +
        brands.map(b => `<option value="${b}">${b}</option>`).join('');
      brandSel.value = brands.includes(prevB) ? prevB : 'all';
      this.inventoryBrand = brandSel.value;
    }
  }

  async loadInventory() {
    const container = document.getElementById('stockCardsGrid');
    if (!container) return;

    this._updateStockSectionHeader();
    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px;">${this.t('स्टॉक लोड हो रहा है...', 'Loading Stock...')}</div>`;

    try {
      await API.ensureCatalogLoaded();
      const data = await API.getInventory();
      const stockedAll = data.items || [];
      const isHi = this.currentLang === 'hindi';

      this._renderStockCategoryChips();

      let basePool = [];
      if (this.inventoryFilter === 'not_stocked') {
        const stockedPids = new Set(stockedAll.map(i => i.productId).filter(Boolean));
        const master = (typeof window !== 'undefined' && Array.isArray(window.MASTER_CATALOG)) ? window.MASTER_CATALOG : [];
        basePool = master.filter(m => !stockedPids.has(m.id)).map(m => ({
          id: m.id,
          productId: m.id,
          name_hinglish: m.name,
          name_hindi: m.name_hi,
          brand: m.brand,
          size: m.size,
          icon: m.icon,
          category: m.category,
          category_hi: m.category_hi,
          subcategory: m.subcategory,
          unit_hinglish: m.unit,
          unit_hindi: window.DUKAAN_SEED?.unitToHindiLabel ? window.DUKAAN_SEED.unitToHindiLabel(m.unit) : m.unit,
          selling_price: m.mrp,
          mrp: m.mrp,
          current_stock: 0,
          low_stock_threshold: m.reorderLevel,
          urgency_rank: 5,
          _notStocked: true,
          _search: m._search
        }));
      } else {
        const now = new Date();
        stockedAll.forEach(item => {
          let isExpiring7Days = !!item.is_expiring_soon;
          if (!isExpiring7Days && item.expiry_date) {
            try {
              const diffDays = Math.ceil((new Date(item.expiry_date) - now) / 86400000);
              if (diffDays <= 7) isExpiring7Days = true;
            } catch (e) {}
          }
          item.is_expiring_7_days = isExpiring7Days;
          if (item.is_expired) item.urgency_rank = 0;
          else if (item.is_expiring_7_days) item.urgency_rank = 1;
          else if (item.is_out_of_stock || item.current_stock <= 0) item.urgency_rank = 2;
          else if (item.is_low_stock) item.urgency_rank = 3;
          else item.urgency_rank = 4;
        });

        basePool = stockedAll;
        if (this.inventoryFilter === 'low') {
          basePool = basePool.filter(i => i.is_low_stock && !i.is_out_of_stock);
        } else if (this.inventoryFilter === 'expiring') {
          basePool = basePool.filter(i => i.is_expiring_7_days);
        } else if (this.inventoryFilter === 'out') {
          basePool = basePool.filter(i => i.is_out_of_stock || i.current_stock <= 0);
        }
      }

      // Category filter before populating Subcategory & Brand dropdowns
      if (this.inventoryCategory && this.inventoryCategory !== 'all') {
        basePool = basePool.filter(i => i.category === this.inventoryCategory);
      }

      this._populateStockDropdowns(basePool);

      let items = basePool;
      if (this.inventorySubcategory && this.inventorySubcategory !== 'all') {
        items = items.filter(i => i.subcategory === this.inventorySubcategory);
      }
      if (this.inventoryBrand && this.inventoryBrand !== 'all') {
        items = items.filter(i => i.brand === this.inventoryBrand);
      }
      if (this.inventorySearchQuery) {
        items = items.filter(i => this._fuzzyCatalogMatch(i._search || `${i.name_hindi} ${i.name_hinglish}`, this.inventorySearchQuery));
      }

      // Sort
      const sortMode = this.inventorySort || 'urgency';
      if (sortMode === 'az') {
        items.sort((a, b) => (isHi ? a.name_hindi : a.name_hinglish).localeCompare(isHi ? b.name_hindi : b.name_hinglish));
      } else if (sortMode === 'price_asc') {
        items.sort((a, b) => Number(a.selling_price || 0) - Number(b.selling_price || 0));
      } else if (sortMode === 'qty_asc') {
        items.sort((a, b) => Number(a.current_stock || 0) - Number(b.current_stock || 0));
      } else {
        items.sort((a, b) => a.urgency_rank - b.urgency_rank);
      }

      this._inventoryFilteredList = items;

      const countBadge = document.getElementById('stockLiveCountBadge');
      if (countBadge) {
        countBadge.textContent = isHi
          ? `${items.length.toLocaleString('en-IN')} आइटम`
          : `${items.length.toLocaleString('en-IN')} items`;
      }

      this._renderInventoryChunk(true);
    } catch (e) {
      container.innerHTML = `<div style="grid-column:1/-1; color:var(--danger); text-align:center; padding:32px;">Error: ${e.message}</div>`;
    }
  }

  _buildStockCardHtml(i) {
    const isHi = this.currentLang === 'hindi';
    const name = isHi ? (i.name_hindi || i.name_hinglish) : i.name_hinglish;
    const unit = isHi ? (i.unit_hindi || i.unit_hinglish) : i.unit_hinglish;
    const catLabel = isHi ? (i.category_hi || i.category) : i.category;

    if (i._notStocked) {
      return `
        <div class="stock-grid-card urgency-4">
          <div>
            <div class="card-header-row">
              <div>
                <h3 class="card-title-lg">${i.icon || '📦'} ${name}</h3>
                <div class="card-sub-info">${catLabel} • ${i.brand || ''} ${i.size ? '• ' + i.size : ''}</div>
              </div>
              <span class="badge-tag badge-neutral">${this.t('badge_not_stocked', 'Not stocked')}</span>
            </div>
            <div class="card-data-box">
              <div class="data-col">
                <span class="data-label">${this.t('lbl_demo_mrp', 'Demo MRP')}</span>
                <span class="data-val">${this.formatCurrency(i.mrp)}</span>
              </div>
              <div class="data-col">
                <span class="data-label">${this.t('lbl_unit', 'Pack / Unit')}</span>
                <span class="data-val">${i.size || ''} (${unit})</span>
              </div>
            </div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
            <button type="button" class="btn btn-primary btn-sm btn-cat-add-stock" style="flex:1;" data-pid="${i.productId}">
              + ${this.t('btn_add_to_stock', 'Add to Stock')}
            </button>
            <button type="button" class="btn btn-secondary btn-sm btn-stock-reorder" data-pid="${i.productId}" data-name="${name}" data-supplier="">
              🛒 ${this.t('btn_order', 'Order')}
            </button>
          </div>
        </div>
      `;
    }

    const expiryFormatted = this.formatDate(i.expiry_date, false);
    let badgeHtml = '';
    if (i.is_expired) {
      badgeHtml = `<span class="badge-tag badge-danger">${this.t('एक्सपायर हो चुका', 'Expired')} (${expiryFormatted})</span>`;
    } else if (i.is_expiring_7_days) {
      badgeHtml = `<span class="badge-tag badge-danger">${this.t('7 दिन में एक्सपायर', 'Expires in 7 Days')} (${expiryFormatted})</span>`;
    } else if (i.current_stock <= 0) {
      badgeHtml = `<span class="badge-tag badge-danger">${this.t('स्टॉक खत्म', 'Out of stock')} (0)</span>`;
    } else if (i.is_low_stock) {
      badgeHtml = `<span class="badge-tag badge-warning">${this.t('कम स्टॉक', 'Low Stock')} (${i.current_stock}/${i.low_stock_threshold})</span>`;
    } else {
      badgeHtml = `<span class="badge-tag badge-ok">${this.t('स्टॉक पर्याप्त', 'Stock OK')}</span>`;
    }

    const pendingNote = i.pending_order_qty > 0
      ? `<span class="badge-tag badge-info" style="margin-left:4px;">🚚 +${i.pending_order_qty} ${this.t('रास्ते में', 'on the way')}</span>`
      : '';

    return `
      <div class="stock-grid-card urgency-${Math.min(3, Math.max(1, i.urgency_rank || 3))}" data-card-id="${i.id}">
        <div>
          <div class="card-header-row">
            <div>
              <h3 class="card-title-lg">${i.icon || '📦'} ${name}</h3>
              <div class="card-sub-info">${catLabel}${i.brand ? ' • ' + i.brand : ''} • 🏢 ${i.supplier_wholesaler}</div>
            </div>
            <div>${badgeHtml}${pendingNote}</div>
          </div>

          <div class="card-data-box">
            <div class="data-col">
              <span class="data-label">${this.t('उपलब्ध स्टॉक', 'Available')}</span>
              <div class="stock-qty-stepper">
                <button type="button" class="btn-qty-step btn-stock-dec" data-id="${i.id}" aria-label="Decrease quantity">−</button>
                <span class="data-val stock-qty-val">${i.current_stock} ${unit}</span>
                <button type="button" class="btn-qty-step btn-stock-inc" data-id="${i.id}" aria-label="Increase quantity">+</button>
              </div>
            </div>
            <div class="data-col">
              <span class="data-label">${this.t('खरीद / एमआरपी', 'Cost / MRP')}</span>
              <span class="data-val">${this.formatCurrency(i.cost_price)} / ${this.formatCurrency(i.selling_price)}</span>
            </div>
            <div class="data-col" style="grid-column: 1/-1;">
              <span class="data-label">${this.t('एक्सपायरी तारीख', 'Expiry Date')}</span>
              <span class="data-val ${i.is_expiring_7_days ? 'text-danger' : ''}">${expiryFormatted}</span>
            </div>
          </div>
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
          <button class="btn btn-primary btn-sm btn-stock-restock" style="flex:1;" data-id="${i.id}" data-name="${name}">
            ${this.t('btn_restock', 'Restock (+Qty)')}
          </button>
          <button class="btn btn-secondary btn-sm btn-stock-edit" data-id="${i.id}">
            ✏️ ${this.t('btn_edit', 'Edit')}
          </button>
          <button class="btn btn-danger btn-sm btn-stock-delete" data-id="${i.id}">
            🗑️
          </button>
          <button class="btn btn-secondary btn-sm btn-block btn-stock-reorder"
            data-pid="${i.productId || ''}"
            data-name="${name}"
            data-supplier="${i.supplier_wholesaler}">
            🛒 ${this.t('btn_reorder_stock', 'Order Wholesale')}
          </button>
        </div>
      </div>
    `;
  }

  _bindStockCardEvents(scopeEl, items) {
    scopeEl.querySelectorAll('.btn-cat-add-stock').forEach(b => {
      b.addEventListener('click', async (e) => {
        const pid = e.currentTarget.getAttribute('data-pid');
        const res = await API.addCatalogItemToStock(pid);
        if (res.success) {
          this.showToast(this.t('toast_stock_saved', 'Added to shop stock!'));
          await this.loadInventory();
          await this.loadDashboardData();
        }
      });
    });

    scopeEl.querySelectorAll('.btn-stock-inc, .btn-stock-dec').forEach(b => {
      b.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const delta = e.currentTarget.classList.contains('btn-stock-inc') ? 1 : -1;
        const item = items.find(x => String(x.id) === String(id));
        if (!item) return;
        const next = Math.max(0, Number(item.current_stock || 0) + delta);
        await API.updateInventoryStock(id, next);
        await this.loadInventory();
        await this.loadDashboardData();
      });
    });

    scopeEl.querySelectorAll('.btn-stock-restock').forEach(b => {
      b.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const name = e.currentTarget.getAttribute('data-name');
        this.openRestockModal(id, name);
      });
    });

    scopeEl.querySelectorAll('.btn-stock-edit').forEach(b => {
      b.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const item = items.find(x => String(x.id) === String(id));
        if (item) this.openStockItemModal(item);
      });
    });

    scopeEl.querySelectorAll('.btn-stock-delete').forEach(b => {
      b.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (!confirm(this.t('confirm_delete_stock', 'Delete this item from stock?'))) return;
        const res = await API.deleteInventoryItem(id);
        if (res.success) {
          this.showToast(this.t('toast_stock_deleted', 'Stock item deleted.'));
          await this.loadInventory();
          await this.loadDashboardData();
        }
      });
    });

    scopeEl.querySelectorAll('.btn-stock-reorder').forEach(b => {
      b.addEventListener('click', async (e) => {
        const supplier = e.currentTarget.getAttribute('data-supplier');
        const name = e.currentTarget.getAttribute('data-name');
        await this._openWholesalerForSupplierOrPrompt(supplier, name);
      });
    });
  }

  _renderInventoryChunk(reset = false) {
    const container = document.getElementById('stockCardsGrid');
    const loadMoreWrap = document.getElementById('stockLoadMoreWrap');
    const loadMoreBtn = document.getElementById('btnStockLoadMore');
    if (!container) return;

    const items = this._inventoryFilteredList || [];
    if (!items.length) {
      container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px; color:var(--text-secondary);">${this.t('कोई सामान नहीं मिला।', 'No items found.')}</div>`;
      if (loadMoreWrap) loadMoreWrap.style.display = 'none';
      return;
    }

    const visibleLimit = Math.min(items.length, this.inventoryVisibleCount || this.inventoryPageSize);
    if (reset) {
      const slice = items.slice(0, visibleLimit);
      container.innerHTML = slice.map(i => this._buildStockCardHtml(i)).join('');
      this._bindStockCardEvents(container, slice);
    } else {
      const alreadyRendered = container.children.length;
      const slice = items.slice(alreadyRendered, visibleLimit);
      if (slice.length) {
        const frag = document.createElement('div');
        frag.innerHTML = slice.map(i => this._buildStockCardHtml(i)).join('');
        const nodes = Array.from(frag.children);
        nodes.forEach(n => container.appendChild(n));
        this._bindStockCardEvents(container, items.slice(0, visibleLimit));
      }
    }

    const remaining = items.length - visibleLimit;
    if (loadMoreWrap && loadMoreBtn) {
      if (remaining > 0) {
        loadMoreWrap.style.display = 'block';
        const batch = Math.min(this.inventoryPageSize, remaining);
        loadMoreBtn.textContent = this.currentLang === 'hindi'
          ? `और दिखाएं (+${batch}, ${remaining} बाकी)`
          : `Load more (+${batch}, ${remaining} remaining)`;
      } else {
        loadMoreWrap.style.display = 'none';
      }
    }
  }

  // ================= CATALOG PICKER & SMART RESTOCK MODALS =================
  async openCatalogPickerModal() {
    const modal = document.getElementById('catalogPickerModal');
    if (!modal) return;
    await API.ensureCatalogLoaded();
    const sel = document.getElementById('catalogPickerCategorySelect');
    const isHi = this.currentLang === 'hindi';
    if (sel) {
      const cats = window.CATALOG_CATEGORIES || [];
      sel.innerHTML = `<option value="all">${isHi ? 'सभी श्रेणियाँ' : 'All Categories'}</option>` +
        cats.map(c => `<option value="${c.key}">${c.icon || '📦'} ${isHi ? c.hi : c.key}</option>`).join('');
      sel.value = this._catalogPickerCategory || 'all';
    }
    this._catalogPickerVisible = 40;
    this._renderCatalogPickerList();
    modal.classList.add('active');
  }

  async _renderCatalogPickerList() {
    const body = document.getElementById('catalogPickerBody');
    const moreWrap = document.getElementById('catalogPickerLoadMoreWrap');
    const moreBtn = document.getElementById('btnCatalogPickerLoadMore');
    if (!body) return;

    const inv = await API.getInventory();
    const stockedSet = new Set((inv.items || []).map(x => x.productId).filter(Boolean));
    const isHi = this.currentLang === 'hindi';

    let pool = window.MASTER_CATALOG || [];
    if (this._catalogPickerCategory && this._catalogPickerCategory !== 'all') {
      pool = pool.filter(m => m.category === this._catalogPickerCategory);
    }
    if (this._catalogPickerSearch) {
      pool = pool.filter(m => this._fuzzyCatalogMatch(m._search, this._catalogPickerSearch));
    }

    const slice = pool.slice(0, this._catalogPickerVisible);
    if (!slice.length) {
      body.innerHTML = `<div style="text-align:center; padding:24px; color:var(--text-secondary);">${this.t('कोई सामान नहीं मिला।', 'No catalog items match your search.')}</div>`;
      if (moreWrap) moreWrap.style.display = 'none';
      return;
    }

    body.innerHTML = slice.map(m => {
      const title = isHi ? m.name_hi : m.name;
      const inStock = stockedSet.has(m.id);
      return `
        <div class="catalog-picker-row">
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:0.95rem;">${m.icon || '📦'} ${title}</div>
            <div style="font-size:0.8rem; color:var(--text-secondary);">${isHi ? m.category_hi : m.category} • MRP ${this.formatCurrency(m.mrp)} • ${m.unit}</div>
          </div>
          <button type="button" class="btn ${inStock ? 'btn-secondary' : 'btn-primary'} btn-sm btn-picker-add" data-pid="${m.id}">
            ${inStock ? this.t('btn_add_more_stock', '+10 Stock') : this.t('btn_add_to_stock', '+ Add')}
          </button>
        </div>
      `;
    }).join('');

    body.querySelectorAll('.btn-picker-add').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const b = e.currentTarget;
        const pid = b.getAttribute('data-pid');
        const res = await API.addCatalogItemToStock(pid);
        if (res.success) {
          b.textContent = isHi ? '✓ जोड़ा गया' : '✓ Added';
          b.classList.remove('btn-primary');
          b.classList.add('btn-secondary');
          await this.loadInventory();
          await this.loadDashboardData();
        }
      });
    });

    if (moreWrap && moreBtn) {
      const rem = pool.length - slice.length;
      if (rem > 0) {
        moreWrap.style.display = 'block';
        moreBtn.textContent = isHi ? `और लोड करें (${rem} बाकी)` : `Load more (${rem} remaining)`;
      } else {
        moreWrap.style.display = 'none';
      }
    }
  }

  async openSmartRestockModal() {
    const modal = document.getElementById('smartRestockModal');
    const body = document.getElementById('smartRestockBody');
    const totalEl = document.getElementById('smartRestockTotal');
    if (!modal || !body) return;

    body.innerHTML = `<div style="text-align:center; padding:24px;">${this.t('रीस्टॉक प्लान बन रहा है...', 'Preparing Smart Restock Plan...')}</div>`;
    modal.classList.add('active');

    const plan = await API.buildSmartRestockPlan();
    this._smartRestockPlan = plan;
    const isHi = this.currentLang === 'hindi';

    if (!plan.groups || !plan.groups.length) {
      body.innerHTML = `<div style="text-align:center; padding:24px; color:var(--text-secondary);">${this.t('कोई कम या खत्म स्टॉक नहीं मिला! सारा सामान पर्याप्त है।', 'All stocked items look healthy — nothing needs urgent restocking right now.')}</div>`;
      if (totalEl) totalEl.textContent = '₹0';
      return;
    }

    body.innerHTML = plan.groups.map((g, gIdx) => `
      <div class="smart-restock-group">
        <div class="smart-restock-group-hdr">
          <strong>🏢 ${isHi ? g.wholesaler_name_hindi : g.wholesaler_name}</strong>
          <span>${g.items.length} ${isHi ? 'सामान' : 'items'} • ${this.formatCurrency(g.subtotal)}</span>
        </div>
        ${g.items.map((it, iIdx) => `
          <div class="smart-restock-row">
            <div style="flex:1; min-width:0;">
              <div style="font-weight:700; font-size:0.9rem;">${isHi ? it.name_hindi : it.name_hinglish}</div>
              <div style="font-size:0.78rem; color:var(--text-secondary);">
                ${isHi ? 'मौजूदा' : 'Now'}: ${it.current_stock} / ${it.reorder_level} • ${this.formatCurrency(it.unit_price)} ${isHi ? 'प्रति' : 'per'} ${isHi ? it.unit_hindi : it.unit_hinglish}
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <input type="number" class="form-control smart-qty-inp" min="0" step="1" value="${it.quantity}" data-g="${gIdx}" data-i="${iIdx}" style="width:74px; text-align:center; padding:4px 6px;">
              <strong style="min-width:68px; text-align:right;">${this.formatCurrency(it.total_price)}</strong>
            </div>
          </div>
        `).join('')}
      </div>
    `).join('');

    const recalcTotal = () => {
      let tot = 0;
      for (const grp of this._smartRestockPlan.groups) {
        grp.subtotal = 0;
        for (const it of grp.items) {
          it.total_price = it.quantity * it.unit_price;
          grp.subtotal += it.total_price;
          tot += it.total_price;
        }
      }
      if (totalEl) totalEl.textContent = this.formatCurrency(tot);
    };

    body.querySelectorAll('.smart-qty-inp').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const gIdx = parseInt(e.target.getAttribute('data-g'), 10);
        const iIdx = parseInt(e.target.getAttribute('data-i'), 10);
        const val = Math.max(0, parseInt(e.target.value || '0', 10) || 0);
        const item = this._smartRestockPlan.groups[gIdx]?.items[iIdx];
        if (item) {
          item.quantity = val;
          item.total_price = val * item.unit_price;
          const strong = e.target.parentElement.querySelector('strong');
          if (strong) strong.textContent = this.formatCurrency(item.total_price);
          recalcTotal();
        }
      });
    });

    recalcTotal();
  }

  async confirmSmartRestockOrders() {
    if (!this._smartRestockPlan || !this._smartRestockPlan.groups?.length) return;
    const cleanedGroups = this._smartRestockPlan.groups
      .map(g => ({ ...g, items: g.items.filter(it => it.quantity > 0) }))
      .filter(g => g.items.length > 0);
    if (!cleanedGroups.length) return;

    const res = await API.executeSmartRestockPlan(cleanedGroups);
    if (res.success && res.orders.length) {
      document.getElementById('smartRestockModal')?.classList.remove('active');
      for (const ord of res.orders) {
        this._startOrderSimulatedProgress(ord.id);
      }
      this.showToast(this.currentLang === 'hindi'
        ? `⚡ ${res.orders.length} थोक ऑर्डर बुक हो गए! 20 सेकंड में डिलीवरी होकर स्टॉक अपडेट होगा।`
        : `⚡ Placed ${res.orders.length} wholesaler orders! Delivery will auto-update stock.`
      );
      await this.loadInventory();
      await this.loadDashboardData();
      this.switchTab('orders');
    }
  }

  openStockItemModal(item = null) {
    const modal = document.getElementById('stockItemModal');
    if (!modal) return;
    const isEdit = !!item;
    document.getElementById('stockEditId').value = isEdit ? item.id : '';
    document.getElementById('stockItemModalTitle').textContent = isEdit
      ? this.t('stock_modal_edit_title', 'Edit Stock Item')
      : this.t('stock_modal_add_title', 'Add Stock Item');

    const defaultExp = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
    document.getElementById('stockNameInput').value = isEdit ? (item.name_hinglish || item.name_hindi || '') : '';
    document.getElementById('stockQtyInput').value = isEdit ? (item.current_stock ?? 0) : 10;
    document.getElementById('stockUnitInput').value = isEdit ? (item.unit_hinglish || item.unit_hindi || 'packet') : 'packet';
    document.getElementById('stockPriceInput').value = isEdit ? (item.selling_price ?? item.cost_price ?? 50) : 50;
    document.getElementById('stockLowLimitInput').value = isEdit ? (item.low_stock_threshold ?? 5) : 5;
    document.getElementById('stockExpiryInput').value = isEdit && item.expiry_date ? String(item.expiry_date).split('T')[0] : defaultExp;
    document.getElementById('stockSupplierInput').value = isEdit ? (item.supplier_wholesaler || '') : 'General Store';

    modal.classList.add('active');
  }

  async handleStockItemModalSubmit() {
    const editId = document.getElementById('stockEditId')?.value || '';
    const name = document.getElementById('stockNameInput')?.value.trim() || '';
    if (!name) return;

    const quantity = parseFloat(document.getElementById('stockQtyInput')?.value || '0') || 0;
    const unit = document.getElementById('stockUnitInput')?.value.trim() || 'packet';
    const price = parseFloat(document.getElementById('stockPriceInput')?.value || '0') || 0;
    const lowStockLimit = parseFloat(document.getElementById('stockLowLimitInput')?.value || '5') || 5;
    const expiryDate = document.getElementById('stockExpiryInput')?.value || '';
    const supplier = document.getElementById('stockSupplierInput')?.value.trim() || 'General Store';

    if (editId) {
      await API.updateInventoryItem(editId, {
        name,
        quantity,
        unit,
        price,
        lowStockLimit,
        expiryDate,
        supplier
      });
    } else {
      await API.addInventoryItem({
        name,
        quantity,
        unit,
        price,
        lowStockLimit,
        expiryDate,
        supplier
      });
    }

    document.getElementById('stockItemModal')?.classList.remove('active');
    this.showToast(this.t('toast_stock_saved', 'Stock item saved!'));
    await this.loadInventory();
    await this.loadDashboardData();
  }

  openRestockModal(itemId, itemName) {
    const modal = document.getElementById('restockModal');
    if (!modal) return;
    document.getElementById('restockItemId').value = itemId;
    document.getElementById('restockItemNameDisplay').textContent = itemName;
    document.getElementById('restockAddQtyInput').value = 10;
    modal.classList.add('active');
  }

  async handleRestockModalSubmit() {
    const itemId = document.getElementById('restockItemId')?.value;
    const addQty = parseFloat(document.getElementById('restockAddQtyInput')?.value || '0');
    if (!itemId || addQty <= 0) return;
    const res = await API.restockInventoryItem(itemId, addQty);
    if (res.success) {
      document.getElementById('restockModal')?.classList.remove('active');
      this.showToast(this.t('toast_stock_restocked', 'Stock updated!'));
      await this.loadInventory();
      await this.loadDashboardData();
    }
  }

  async _openWholesalerForSupplierOrPrompt(supplierName, itemName = '') {
    try {
      const res = await API.getWholesalers();
      const list = res.wholesalers || [];
      const q = String(supplierName || '').toLowerCase().trim();
      const matched = q ? list.find(w => {
        const hay = `${w.id} ${w.name} ${w.name_hinglish} ${w.name_hindi}`.toLowerCase();
        return hay.includes(q) || q.includes(String(w.name_hinglish || w.name || '').toLowerCase());
      }) : null;

      if (matched) {
        await this.showWholesalerCatalogModal(matched.id, itemName);
      } else {
        this.switchTab('wholesalers');
        this.showToast(this.t('कृपया थोक सप्लायर चुनें।', 'Please select a wholesaler to order from.'));
      }
    } catch (e) {
      this.switchTab('wholesalers');
    }
  }

  // ================= 3. WHOLESALERS (CARD GRID) =================
  async loadWholesalers() {
    const container = document.getElementById('wholesalersCardsGrid');
    if (!container) return;

    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px;">${this.t('सप्लायर लोड हो रहे हैं...', 'Loading Suppliers...')}</div>`;

    try {
      const data = await API.getWholesalers(this.wholesalersSearchQuery, 'all');
      let wholesalers = data.wholesalers || [];
      const isHi = this.currentLang === 'hindi';
      const isWh = this.currentRole === 'wholesaler';
      const myWId = isWh ? API.getWholesalerIdForUser(this.currentUser) : null;

      if (this.selectedCategory && this.selectedCategory !== 'all') {
        const cat = this.selectedCategory.toLowerCase();
        wholesalers = wholesalers.filter(w => {
          const cats = (w.categories || []).map(c => c.toLowerCase());
          const name = (w.name + ' ' + (w.name_hindi || '')).toLowerCase();
          return cats.some(c => c.includes(cat)) || name.includes(cat);
        });
      }

      if (isWh && myWId) {
        wholesalers = [...wholesalers].sort((a, b) => (a.id === myWId ? -1 : b.id === myWId ? 1 : 0));
      }

      if (!wholesalers.length) {
        container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px; color:var(--text-secondary);">${this.t('कोई सप्लायर नहीं मिला।', 'No suppliers found.')}</div>`;
        return;
      }

      container.innerHTML = wholesalers.map(w => {
        const name = isHi ? w.name_hindi : w.name_hinglish;
        const loc = isHi ? w.location_hindi : w.location_hinglish;
        const delivery = isHi ? w.delivery_estimate_hindi : w.delivery_estimate_hinglish;
        const desc = isHi ? w.description_hindi : w.description_hinglish;
        const isExpress = w.supplier_type === 'express_delivery';
        const isOwnWh = isWh && w.id === myWId;
        const badge = isOwnWh
          ? (isHi ? '⭐ मेरा सक्रिय कैटलॉग' : '⭐ My Active Catalog')
          : (isExpress ? (w.delivery_type_badge || '⚡ एक्सप्रेस 40 मिनट') : `★ ${w.rating} (${w.badge || 'Verified Mandi'})`);
        const phone = w.phone || '+91 90000 00101';

        let sampleCmd = `${w.name} से 2 डिब्बे रसगुल्ला बुक करो`;
        if (w.id === 'supplier_bikanervala') sampleCmd = "Bikanervala se 5 packet ratlami sev mangao";
        else if (w.id === 'supplier_haldiram') sampleCmd = "Haldiram se 2 dibbe rasgulla book karo";
        else if (w.id === 'wholesaler_sharma') sampleCmd = "Sharma Traders se 5 bag atta book karo";

        const actionRowHtml = isOwnWh
          ? `
              <button class="btn btn-primary btn-w-catalog" data-id="${w.id}" style="flex:1;">
                📋 ${isHi ? 'मेरा B2B कैटलॉग देखें' : 'View My B2B Catalog'}
              </button>
            `
          : `
              <button class="btn btn-primary btn-w-order" data-cmd="${sampleCmd}" style="flex:1;">
                🛒 ${isWh ? (isHi ? 'कैटलॉग तुलना करें' : 'Compare Catalog') : this.t('ऑर्डर बुक करें', 'Order')}
              </button>
              <button type="button" class="btn btn-call btn-w-call" data-id="${w.id}" data-phone="${phone}">
                📞 ${this.t('कॉल करें', 'Call')}
              </button>
              <button class="btn btn-secondary btn-w-catalog" data-id="${w.id}">
                📋 ${this.t('कैटलॉग', 'Catalog')}
              </button>
            `;

        return `
          <div class="wholesaler-website-card ${isOwnWh ? 'own-wholesaler-card' : ''}" data-id="${w.id}" ${isOwnWh ? 'style="border:2px solid var(--primary);"' : ''}>
            <div>
              <div class="card-header-row">
                <div>
                  <h3 class="card-title-lg">${name}</h3>
                  <div class="card-sub-info">📍 ${loc} • <strong>${w.distance_km} ${this.t('km_distance', 'km away')}</strong></div>
                </div>
                <span class="badge-tag ${isOwnWh ? 'badge-success' : (isExpress ? 'badge-warning' : 'badge-info')}">${badge}</span>
              </div>

              <div class="wholesaler-metrics-row">
                <div class="data-col">
                  <span class="data-label">${this.t('दूरी', 'Distance')}</span>
                  <span class="data-val">${w.distance_km} km</span>
                </div>
                <div class="data-col">
                  <span class="data-label">${this.t('न्यूनतम ऑर्डर', 'Min Order')}</span>
                  <span class="data-val">${this.formatCurrency(w.min_order_value)}</span>
                </div>
                <div class="data-col">
                  <span class="data-label">${this.t('कैटलॉग सामान', 'Catalog SKUs')}</span>
                  <span class="data-val">${w.product_count ? w.product_count.toLocaleString('en-IN') + '+' : delivery}</span>
                </div>
              </div>

              <p class="wholesaler-desc">${desc}</p>
            </div>

            <div class="card-action-buttons">
              ${actionRowHtml}
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.btn-w-order').forEach(b => {
        b.addEventListener('click', (e) => {
          const card = e.currentTarget.closest('.wholesaler-website-card');
          const wId = e.currentTarget.getAttribute('data-id') || card?.getAttribute('data-id');
          if (wId) this.showWholesalerCatalogModal(wId);
        });
      });

      container.querySelectorAll('.btn-w-call').forEach(b => {
        b.addEventListener('click', (e) => {
          const wId = e.currentTarget.getAttribute('data-id');
          if (wId) this.openDemoCallModal(wId);
        });
      });

      container.querySelectorAll('.btn-w-catalog').forEach(b => {
        b.addEventListener('click', (e) => {
          const wId = e.currentTarget.getAttribute('data-id');
          if (wId) this.showWholesalerCatalogModal(wId);
        });
      });

    } catch (e) {
      container.innerHTML = `<div style="grid-column:1/-1; color:var(--danger); text-align:center; padding:32px;">Error: ${e.message}</div>`;
    }
  }

  async openDemoCallModal(wholesalerId) {
    try {
      const data = await API.getWholesalerDetail(wholesalerId);
      const w = data?.wholesaler;
      if (!w) {
        this.showToast(this.t('थोक सप्लायर नहीं मिला।', 'Wholesaler not found.'));
        return;
      }
      const isHi = this.currentLang === 'hindi';
      const nameEl = document.getElementById('callModalWholesalerName');
      const phoneEl = document.getElementById('callModalPhoneDisplay');
      const statusEl = document.getElementById('callModalStatusText');
      if (nameEl) nameEl.textContent = isHi ? (w.name_hindi || w.name) : w.name;
      if (phoneEl) phoneEl.textContent = w.phone || '+91 90000 00101';
      if (statusEl) statusEl.textContent = this.t('call_status_demo', 'Simulated Demo Call active — no real phone call is placed.');
      document.getElementById('callModal')?.classList.add('active');
    } catch (e) {
      this.showToast('Demo call unavailable: ' + e.message);
    }
  }

  _startOrderSimulatedProgress(orderId) {
    if (!orderId) return;
    if (!this._orderProgressTimers) this._orderProgressTimers = {};
    if (this._orderProgressTimers[orderId]) {
      this._orderProgressTimers[orderId].forEach(t => clearTimeout(t));
    }

    const steps = [
      { delay: 5000, status: 'packed', noteEn: 'Packed at wholesaler hub', noteHi: 'थोक गोदाम में पैक हो गया' },
      { delay: 12000, status: 'out_for_delivery', noteEn: 'Dispatched & out for delivery', noteHi: 'डिलीवरी के लिए रवाना' },
      { delay: 20000, status: 'delivered', noteEn: 'Delivered to your shop', noteHi: 'दुकान पर डिलीवर हुआ' }
    ];

    this._orderProgressTimers[orderId] = steps.map(s => setTimeout(async () => {
      try {
        await API.updateOrderStatus(orderId, s.status, s.noteEn, s.noteHi);
        if (s.status === 'delivered') {
          await this.loadInventory();
          this.showToast(this.currentLang === 'hindi'
            ? `ऑर्डर #${orderId} डिलीवर हो गया! दुकान के स्टॉक में सामान जुड़ गया।`
            : `Order #${orderId} delivered! Stock quantities updated automatically.`
          );
        }
        if (this.currentTab === 'orders') await this.loadKiranaOrders();
        if (this.currentTab === 'dashboard') await this.loadDashboardData();
      } catch (e) {}
    }, s.delay));
  }

  async showWholesalerCatalogModal(wholesalerId, highlightItemName = '') {
    try {
      const data = await API.getWholesalerDetail(wholesalerId);
      const w = data?.wholesaler;
      if (!w) {
        this.showToast(this.t('थोक सप्लायर नहीं मिला।', 'Wholesaler not found.'));
        return;
      }
      this.activeWholesalerId = w.id;
      const products = data.products || [];
      const isHi = this.currentLang === 'hindi';

      document.getElementById('catalogModalTitle').textContent = `${isHi ? (w.name_hindi || w.name) : w.name} - ${this.t('कैटलॉग', 'Catalogue')}`;
      const metaEl = document.getElementById('catalogModalMeta');
      if (metaEl) {
        metaEl.textContent = `📍 ${isHi ? (w.location_hindi || w.location) : (w.location_hinglish || w.location)} • ${products.length.toLocaleString('en-IN')} SKUs • ${this.t('न्यूनतम ऑर्डर', 'Min Order')}: ${this.formatCurrency(w.min_order_value || 0)}`;
      }

      const body = document.getElementById('catalogModalBody');
      const searchInput = document.getElementById('wCatalogSearchInput');
      const catSelect = document.getElementById('wCatalogCategorySelect');
      const qtyMap = {};
      const prodById = Object.create(null);
      products.forEach(p => {
        qtyMap[p.id] = 0;
        prodById[p.id] = p;
      });

      const hl = String(highlightItemName || '').toLowerCase().trim();
      if (searchInput) searchInput.value = '';
      if (catSelect) {
        const cats = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
        catSelect.innerHTML = `<option value="all">${isHi ? 'सभी श्रेणियाँ' : 'All Categories'} (${products.length})</option>` +
          cats.map(c => `<option value="${c}">${c}</option>`).join('');
        catSelect.value = 'all';
      }

      let visibleLimit = 40;

      const updateFooterState = () => {
        let total = 0;
        let moqError = '';
        let countSelected = 0;
        for (const pid of Object.keys(qtyMap)) {
          const qty = qtyMap[pid] || 0;
          if (qty > 0) {
            const p = prodById[pid];
            if (!p) continue;
            countSelected++;
            total += qty * (p.price_per_unit || 0);
            const minQty = p.min_order_qty || 1;
            if (qty < minQty && !moqError) {
              const pName = isHi ? p.name_hindi : p.name_hinglish;
              moqError = this.t(
                `${pName} की न्यूनतम मात्रा ${minQty} है।`,
                `Minimum quantity for ${pName} is ${minQty}.`
              );
            }
          }
        }

        const totalEl = document.getElementById('catalogModalTotal');
        const valEl = document.getElementById('catalogModalValidation');
        if (totalEl) totalEl.textContent = this.formatCurrency(total);

        const minOrder = w.min_order_value || 0;
        let errText = moqError;
        if (!errText && countSelected > 0 && total < minOrder) {
          errText = this.t(
            `न्यूनतम ऑर्डर राशि ${this.formatCurrency(minOrder)} है।`,
            `Minimum order for ${w.name} is ${this.formatCurrency(minOrder)}.`
          );
        }

        if (valEl) {
          if (errText) {
            valEl.textContent = errText;
            valEl.style.display = 'block';
          } else {
            valEl.textContent = '';
            valEl.style.display = 'none';
          }
        }
        return { total, countSelected, errText };
      };

      const renderCatalogRows = () => {
        const q = (searchInput?.value || '').trim();
        const catVal = catSelect?.value || 'all';
        let filtered = products;
        if (catVal !== 'all') {
          filtered = filtered.filter(p => p.category === catVal);
        }
        if (q) {
          filtered = filtered.filter(p => this._fuzzyCatalogMatch(p._search || `${p.name_hinglish} ${p.name_hindi}`, q));
        } else if (hl) {
          // Bubble highlighted item(s) to the top when opening from a low-stock Reorder button
          filtered = [...filtered].sort((a, b) => {
            const aHit = (a._search || `${a.name_hinglish} ${a.name_hindi}`).toLowerCase().includes(hl) ? 0 : 1;
            const bHit = (b._search || `${b.name_hinglish} ${b.name_hindi}`).toLowerCase().includes(hl) ? 0 : 1;
            return aHit - bHit;
          });
        }

        const slice = filtered.slice(0, visibleLimit);
        const remaining = filtered.length - slice.length;
        const rowsHtml = slice.map(p => {
          const pName = isHi ? p.name_hindi : p.name_hinglish;
          const pUnit = isHi ? p.unit_hindi : p.unit_hinglish;
          const curQty = qtyMap[p.id] || 0;
          const isHighlighted = hl && `${p.name_hinglish} ${p.name_hindi}`.toLowerCase().includes(hl);
          return `
            <div class="catalog-product-row" data-pid="${p.id}" style="${isHighlighted ? 'border-color: var(--accent); background: #FFF7ED;' : ''}">
              <div>
                <strong style="font-size:0.96rem; color:var(--text-primary); display:block;">${p.icon || '📦'} ${pName}</strong>
                <div style="font-weight:700; color:var(--success); font-size:0.88rem;">
                  ${this.formatCurrency(p.price_per_unit)} / ${pUnit}
                  <span style="text-decoration:line-through; color:var(--text-secondary); font-size:0.78rem; margin-left:6px;">MRP ${this.formatCurrency(p.mrp)}</span>
                </div>
                <div style="font-size:0.78rem; color:var(--text-secondary);">
                  ${isHi ? (p.category_hi || p.category) : p.category} • ${this.t('न्यूनतम', 'Min')}: ${p.min_order_qty || 1} ${pUnit}
                </div>
              </div>
              <div class="catalog-qty-controls">
                <button type="button" class="btn btn-secondary btn-sm btn-cat-dec" data-pid="${p.id}" aria-label="Decrease">−</button>
                <input type="number" min="0" step="1" value="${curQty}" class="catalog-qty-input" data-pid="${p.id}" aria-label="Quantity">
                <button type="button" class="btn btn-primary btn-sm btn-cat-inc" data-pid="${p.id}" aria-label="Increase">+</button>
              </div>
            </div>
          `;
        }).join('');

        const moreHtml = remaining > 0
          ? `<div style="text-align:center; padding:12px 0;"><button type="button" id="btnWCatalogLoadMore" class="btn btn-secondary btn-sm">${isHi ? `और दिखाएं (${remaining} बाकी)` : `Load more (${remaining} remaining)`}</button></div>`
          : '';

        body.innerHTML = slice.length
          ? (rowsHtml + moreHtml)
          : `<div style="text-align:center; padding:24px; color:var(--text-secondary);">${this.t('कोई सामान नहीं मिला।', 'No matching products in catalog.')}</div>`;

        const syncInput = (pid, nextQty) => {
          qtyMap[pid] = Math.max(0, parseInt(nextQty, 10) || 0);
          const inp = body.querySelector(`.catalog-qty-input[data-pid="${pid}"]`);
          if (inp) inp.value = qtyMap[pid];
          updateFooterState();
        };

        body.querySelectorAll('.btn-cat-inc').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const pid = e.currentTarget.getAttribute('data-pid');
            const prod = prodById[pid];
            const cur = qtyMap[pid] || 0;
            const stepNext = cur === 0 ? (prod?.min_order_qty || 1) : cur + 1;
            syncInput(pid, stepNext);
          });
        });

        body.querySelectorAll('.btn-cat-dec').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const pid = e.currentTarget.getAttribute('data-pid');
            const prod = prodById[pid];
            const cur = qtyMap[pid] || 0;
            const moq = prod?.min_order_qty || 1;
            const next = cur <= moq ? 0 : cur - 1;
            syncInput(pid, next);
          });
        });

        body.querySelectorAll('.catalog-qty-input').forEach(inp => {
          inp.addEventListener('input', (e) => {
            const pid = e.currentTarget.getAttribute('data-pid');
            qtyMap[pid] = Math.max(0, parseInt(e.target.value, 10) || 0);
            updateFooterState();
          });
        });

        document.getElementById('btnWCatalogLoadMore')?.addEventListener('click', () => {
          visibleLimit += 40;
          renderCatalogRows();
        });
      };

      if (searchInput) {
        searchInput.oninput = () => { visibleLimit = 40; renderCatalogRows(); };
      }
      if (catSelect) {
        catSelect.onchange = () => { visibleLimit = 40; renderCatalogRows(); };
      }

      renderCatalogRows();

      const placeBtn = document.getElementById('btnPlaceCatalogOrder');
      if (placeBtn) {
        placeBtn.onclick = async () => {
          const state = updateFooterState();
          const valEl = document.getElementById('catalogModalValidation');
          if (state.countSelected === 0) {
            if (valEl) {
              valEl.textContent = this.t('cat_select_items_err', 'Please select at least 1 item.');
              valEl.style.display = 'block';
            }
            return;
          }
          if (state.errText) return;

          const items = Object.keys(qtyMap)
            .filter(pid => (qtyMap[pid] || 0) > 0)
            .map(pid => ({ product_id: pid, quantity: qtyMap[pid] }));

          const res = await API.createOrder({
            wholesaler_id: w.id,
            items,
            enforce_min_order_value: true,
            bypass_moq: false,
            created_via: 'catalog'
          });

          if (!res.success) {
            if (valEl) {
              valEl.textContent = res.error || this.t('cat_min_order_err', 'Order could not be placed.');
              valEl.style.display = 'block';
            }
            return;
          }

          document.getElementById('catalogModal')?.classList.remove('active');
          this._startOrderSimulatedProgress(res.order.id);
          await this.loadInventory();
          await this.loadDashboardData();
          const wLabel = isHi ? (w.name_hindi || w.name) : w.name;
          const toastMsg = this.t(
            `${wLabel} को ऑर्डर #${res.order.id} (${this.formatCurrency(res.order.total_amount)}) दर्ज हो गया!`,
            `Order #${res.order.id} placed with ${wLabel} (${this.formatCurrency(res.order.total_amount)})!`
          );
          this.showToast(toastMsg);
          const speakMsg = isHi
            ? `${wLabel} को ऑर्डर दर्ज हो गया है।`
            : `Order placed with ${wLabel}.`;
          this.voiceEngine.speak(speakMsg, isHi ? 'hindi' : 'english');
          this.switchTab('orders');
          await this.loadDashboardData();
        };
      }

      updateFooterState();
      document.getElementById('catalogModal')?.classList.add('active');
    } catch (e) {
      this.showToast('Error loading catalog: ' + e.message);
    }
  }

  // ================= 4. ORDERS & TRACKING (HORIZONTAL TIMELINE) =================
  async _advanceWholesalerOrderStatus(orderId, nextStatus) {
    if (!orderId || !nextStatus) return;
    const isHi = this.currentLang === 'hindi';
    const notes = {
      packed: {
        en: 'Packed at wholesaler warehouse — ready for tempo dispatch',
        hi: 'गोदाम में पैक हो गया — टेंपो डिस्पैच के लिए तैयार'
      },
      out_for_delivery: {
        en: 'Dispatched via delivery tempo to kirana shop',
        hi: 'डिलीवरी टेंपो से किराना दुकान के लिए रवाना'
      },
      delivered: {
        en: 'Delivered to kirana store & stock synced automatically',
        hi: 'किराना दुकान पर डिलीवर हो चुका है व स्टॉक अपडेट हुआ'
      },
      rejected: {
        en: 'Rejected / cancelled by wholesaler',
        hi: 'थोक विक्रेता द्वारा रद्द किया गया'
      }
    };
    const n = notes[nextStatus] || { en: 'Status updated', hi: 'स्थिति अपडेट हुई' };
    try {
      const res = await API.updateOrderStatus(orderId, nextStatus, n.en, n.hi);
      if (res && res.success) {
        const toastMsg = {
          packed: isHi ? `ऑर्डर #${orderId} पैक चिह्नित किया गया!` : `Order #${orderId} marked Packed!`,
          out_for_delivery: isHi ? `ऑर्डर #${orderId} डिस्पैच हो गया!` : `Order #${orderId} Dispatched!`,
          delivered: isHi ? `ऑर्डर #${orderId} डिलीवर हो गया!` : `Order #${orderId} Delivered!`,
          rejected: isHi ? `ऑर्डर #${orderId} रद्द किया गया।` : `Order #${orderId} Rejected.`
        };
        this.showToast(toastMsg[nextStatus] || `Order #${orderId} updated`);
        if (this.currentTab === 'dashboard') await this.loadDashboardData();
        if (this.currentTab === 'orders') await this.loadKiranaOrders();
      }
    } catch (e) {
      this.showToast('Failed to update order: ' + e.message);
    }
  }

  _bindWholesalerOrderActions(container) {
    if (!container) return;
    container.querySelectorAll('.btn-wh-order-step').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const next = btn.getAttribute('data-next');
        this._advanceWholesalerOrderStatus(id, next);
      });
    });
  }

  async loadKiranaOrders() {
    const container = document.getElementById('ordersCardsList');
    if (!container) return;

    const isWh = this.currentRole === 'wholesaler';
    const isHi = this.currentLang === 'hindi';
    container.innerHTML = `<div style="text-align:center; padding:32px;">${this.t('ऑर्डर लोड हो रहे हैं...', 'Loading Orders...')}</div>`;

    try {
      const data = await API.getOrders();
      const orders = data.orders || [];

      if (!orders.length) {
        container.innerHTML = `
          <div class="website-card" style="text-align:center; padding:48px;">
            <h3>${isWh
              ? (isHi ? 'अभी कोई किराना ऑर्डर प्राप्त नहीं हुआ है' : 'No incoming kirana orders yet')
              : this.t('अभी तक कोई ऑर्डर नहीं है', 'No orders placed yet')}</h3>
            <p style="margin: 8px 0 16px; color:var(--text-secondary);">${isWh
              ? (isHi ? 'जब कोई किराना दुकान ऑर्डर करेगी, तो वह पैकिंग और डिस्पैच के लिए यहाँ दिखेगा।' : 'When a kirana shop places an order with your agency, it will appear here for packing and dispatch.')
              : this.t('बोलकर पहला ऑर्डर करें: "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो"', 'Place your first order by voice: "Haldiram se 2 dibbe rasgulla book karo"')}</p>
            <button class="btn btn-primary" onclick="app.openVoiceModal(true)">
              ${isHi ? '🎙️ बोलकर चलाएं' : '🎙️ Voice Assistant'}
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = orders.map(o => this.renderOrderCardHtml(o)).join('');
      if (isWh) this._bindWholesalerOrderActions(container);

    } catch (e) {
      container.innerHTML = `<div style="color:var(--danger); text-align:center; padding:32px;">Error: ${e.message}</div>`;
    }
  }

  renderOrderCardHtml(o) {
    const isHi = this.currentLang === 'hindi';
    const isIncoming = this.currentRole === 'wholesaler' || o.order_direction === 'incoming';
    const wName = isHi ? (o.wholesaler_name_hindi || o.wholesaler_name) : o.wholesaler_name;
    const kStore = isHi ? (o.kirana_name_hindi || o.kirana_name || 'Kirana Store') : (o.kirana_name || o.kirana_name_hindi || 'Kirana Store');
    const estDelivery = isHi ? (o.estimated_delivery_hindi || o.estimated_delivery || 'Today 6:00 PM') : (o.estimated_delivery || o.estimated_delivery_hindi || 'Today 6:00 PM');
    const dateFormatted = this.formatDate(o.created_at, true);

    const timelineSteps = isIncoming
      ? [
          { key: 'placed', label: isHi ? 'ऑर्डर मिला' : 'Order Received' },
          { key: 'packed', label: isHi ? 'पैक हुआ' : 'Packed' },
          { key: 'out_for_delivery', label: isHi ? 'डिस्पैच हुआ' : 'Dispatched' },
          { key: 'delivered', label: isHi ? 'डिलीवर हुआ' : 'Delivered' }
        ]
      : [
          { key: 'placed', label: isHi ? 'ऑर्डर हुआ' : 'Placed' },
          { key: 'packed', label: isHi ? 'पैक हुआ' : 'Packed' },
          { key: 'out_for_delivery', label: isHi ? 'रास्ते में' : 'Out for Delivery' },
          { key: 'delivered', label: isHi ? 'डिलीवर हुआ' : 'Delivered' }
        ];

    const statusRanks = { 'placed': 1, 'accepted': 1, 'packed': 2, 'out_for_delivery': 3, 'delivered': 4 };
    const currentRank = o.status === 'rejected' ? 0 : (statusRanks[o.status] || 1);

    const timelineHtml = timelineSteps.map((step, idx) => {
      const stepRank = idx + 1;
      const isDone = currentRank >= stepRank;
      const isCurrent = currentRank === stepRank;
      return `
        <div class="timeline-checkpoint ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}">
          <div class="checkpoint-circle">${isDone ? '✓' : idx + 1}</div>
          <div class="checkpoint-label">${step.label}</div>
        </div>
      `;
    }).join('');

    // Safe note fallback
    let latestUpdateText = '';
    if (o.status_history && o.status_history.length > 0) {
      const lastEntry = o.status_history[o.status_history.length - 1];
      latestUpdateText = isHi 
        ? (lastEntry.note_hindi || lastEntry.note || lastEntry.note_hinglish)
        : (lastEntry.note_hinglish || lastEntry.note || lastEntry.note_hindi);
    }
    
    if (!latestUpdateText || latestUpdateText === 'undefined') {
      if (o.status === 'out_for_delivery') latestUpdateText = isHi ? 'रास्ते में है (डिलीवरी पार्टनर निकल चुका है)' : 'Out for delivery';
      else if (o.status === 'delivered') latestUpdateText = isHi ? 'दुकान पर डिलीवर हो चुका है' : 'Delivered to kirana store';
      else if (o.status === 'packed') latestUpdateText = isHi ? 'सामान पैक हो गया है' : 'Order packed at warehouse';
      else if (o.status === 'rejected') latestUpdateText = isHi ? 'थोक विक्रेता द्वारा रद्द' : 'Rejected by wholesaler';
      else latestUpdateText = isHi ? 'ऑर्डर दर्ज हो चुका है' : 'Order confirmed';
    }

    const itemsHtml = (o.items || []).map(i => {
      const iName = isHi ? (i.name_hindi || i.name_hinglish) : i.name_hinglish;
      const iUnit = isHi ? (i.unit_hindi || i.unit_hinglish) : i.unit_hinglish;
      return `
        <div style="display:flex; justify-content:space-between; padding:4px 0; font-size:0.96rem;">
          <span>${i.quantity} x ${iName} (${iUnit})</span>
          <strong>${this.formatCurrency(i.total_price)}</strong>
        </div>
      `;
    }).join('');

    const partyLineHtml = isIncoming
      ? `
        <div style="font-size:1.05rem; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span>🏪 ${isHi ? 'किराना खरीदार दुकान' : 'From Kirana Store'}: <strong>${kStore}</strong>${o.kirana_phone ? ` <small style="color:var(--text-secondary);">(${o.kirana_phone})</small>` : ''}</span>
          <span class="badge-tag badge-warning">${isHi ? '📥 आने वाला B2B ऑर्डर' : '📥 Incoming B2B Order'}</span>
        </div>
      `
      : `
        <div style="font-size:1.05rem; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span>🏪 ${this.t('थोक सप्लायर', 'Wholesaler')}: <strong>${wName}</strong></span>
          <span class="badge-tag badge-info">${isHi ? '📤 खरीद ऑर्डर' : '📤 Purchase Order'}</span>
        </div>
      `;

    let whActionsHtml = '';
    if (isIncoming && o.status !== 'delivered' && o.status !== 'rejected') {
      const buttons = [];
      if (o.status === 'placed' || o.status === 'accepted') {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm btn-wh-order-step" data-id="${o.id}" data-next="packed">${isHi ? '📦 पैक चिह्नित करें' : '📦 Mark Packed'}</button>`);
        buttons.push(`<button type="button" class="btn btn-danger btn-sm btn-wh-order-step" data-id="${o.id}" data-next="rejected">${isHi ? '✕ रद्द करें' : '✕ Reject'}</button>`);
      } else if (o.status === 'packed') {
        buttons.push(`<button type="button" class="btn btn-accent btn-sm btn-wh-order-step" data-id="${o.id}" data-next="out_for_delivery">${isHi ? '🚚 टेंपो से भेजें' : '🚚 Dispatch Now'}</button>`);
      } else if (o.status === 'out_for_delivery') {
        buttons.push(`<button type="button" class="btn btn-primary btn-sm btn-wh-order-step" data-id="${o.id}" data-next="delivered">${isHi ? '✅ डिलीवर चिह्नित करें' : '✅ Mark Delivered'}</button>`);
      }
      if (buttons.length) {
        whActionsHtml = `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; padding-top:12px; border-top:1px dashed var(--border-card);">${buttons.join('')}</div>`;
      }
    }

    return `
      <div class="order-website-card" id="order_${o.id}">
        <div class="card-header-row">
          <div>
            <h3 class="card-title-lg">#${o.id}</h3>
            <div class="card-sub-info">📅 ${dateFormatted} • ${o.created_via === 'voice' ? '🎙️ Voice Order' : 'App'}</div>
          </div>
          <span class="badge-tag ${o.status === 'delivered' ? 'badge-success' : (o.status === 'rejected' ? 'badge-danger' : 'badge-info')}">${this.getStatusBadgeLabel(o.status)}</span>
        </div>

        ${partyLineHtml}

        <div style="background:var(--bg-page); border:1px solid var(--border-card); border-radius:var(--radius-md); padding:12px; margin-bottom:14px;">
          ${itemsHtml}
        </div>

        <!-- Horizontal Timeline -->
        <div class="horizontal-timeline-track">
          ${timelineHtml}
        </div>

        <!-- Latest Status Update Note -->
        <div class="order-latest-note-strip">
          <strong>${this.t('ताज़ा स्थिति', 'Latest Update')}:</strong> ${latestUpdateText}
        </div>

        <div class="order-footer-details">
          <div style="color:var(--text-secondary); font-size:0.94rem;">
            🚚 ${this.t('अनुमानित डिलीवरी', 'Est. Delivery')}: <strong>${estDelivery}</strong>
          </div>
          <div class="order-grand-total">
            ${this.t('कुल राशि', 'Total')}: ${this.formatCurrency(o.total_amount)}
          </div>
        </div>
        ${whActionsHtml}
      </div>
    `;
  }

  getStatusBadgeLabel(status) {
    const isHi = this.currentLang === 'hindi';
    const map = {
      'placed': isHi ? 'ऑर्डर दर्ज' : 'Placed',
      'accepted': isHi ? 'स्वीकृत' : 'Accepted',
      'packed': isHi ? 'पैक हुआ' : 'Packed',
      'out_for_delivery': isHi ? '🚚 रास्ते में है' : '🚚 Out for Delivery',
      'delivered': isHi ? '✓ डिलीवर हुआ' : '✓ Delivered',
      'rejected': isHi ? 'रद्द' : 'Rejected'
    };
    return map[status] || status;
  }

  async resetData() {
    this.closeProfileDropdown();
    const conf = confirm(this.t('क्या आप डेमो डेटा को दोबारा रीसेट करना चाहते हैं?', 'Do you want to reset all demo data?'));
    if (!conf) return;

    try {
      const res = await API.resetData();
      if (res.success) {
        this.showToast(this.t('डेमो डेटा रीसेट हो गया!', 'Demo data reset successfully!'));
        await this.loadCurrentTab();
      }
    } catch (e) {
      alert("Reset error: " + e.message);
    }
  }

  showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'app-toast';
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('visible');
    }, 50);

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
}

// Global App Instance
let app = null;
document.addEventListener('DOMContentLoaded', () => {
  app = new DukaanSaathiApp();
  window.app = app;
});
