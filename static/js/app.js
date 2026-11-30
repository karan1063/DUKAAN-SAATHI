/**
 * DukaanSaathi - Main Application Controller
 * High-Contrast, Voice-First, Mobile-First Application
 * Supports Kirana Dukandaar & Wholesalers with full bilingual (Hindi/English) switching.
 */

class DukaanSaathiApp {
  constructor() {
    this.isLoggedIn = sessionStorage.getItem('dukaan_logged_in') === 'true';
    this.currentRole = sessionStorage.getItem('dukaan_role') || 'kirana'; // 'kirana' | 'wholesaler'
    this.currentLang = sessionStorage.getItem('dukaan_lang') || 'hindi'; // Default to pure Hindi (Devanagari)
    this.isHighContrast = localStorage.getItem('dukaan_high_contrast') === 'true';
    this.currentTab = 'dashboard';
    this.activeWholesalerId = 'wholesaler_sharma';
    
    this.voiceEngine = null;
    this.activeVoicePayload = null;
    this.dbStatus = null;
    this.selectedCategory = 'all';
    this.wholesalersSearchQuery = '';
    
    this.init();
  }

  async init() {
    this.initVoice();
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
  t(hiText, enText) {
    return this.currentLang === 'english' ? (enText || hiText) : hiText;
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
      hours = hours ? hours : 12; // '0' should be '12'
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
    this.closeMenuDrawer();
    this.showToast(this.isHighContrast 
      ? this.t('हाई कंट्रास्ट मोड चालू हुआ', 'High Contrast Mode Enabled')
      : this.t('सामान्य मोड चालू हुआ', 'Normal Mode Enabled')
    );
  }

  applyLoginState() {
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');

    if (this.isLoggedIn) {
      document.body.classList.add('logged-in');
      if (loginScreen) loginScreen.style.display = 'none';
      if (appContainer) appContainer.style.display = 'block';
      this.updateTopBar();
    } else {
      document.body.classList.remove('logged-in');
      if (loginScreen) loginScreen.style.display = 'flex';
      if (appContainer) appContainer.style.display = 'none';
    }
  }

  updateTopBar() {
    const isHi = this.currentLang === 'hindi';
    const storeNameEl = document.getElementById('topBarStoreName');
    const storeSubEl = document.getElementById('topBarStoreSub');

    if (storeNameEl) {
      storeNameEl.textContent = isHi ? 'जय दुर्गा किराना' : 'Jai Durga Kirana';
    }
    if (storeSubEl) {
      storeSubEl.textContent = isHi ? 'कड़कड़डूमा, दिल्ली • खुली है' : 'Karkardooma, Delhi • Open';
    }
  }

  login(role) {
    this.isLoggedIn = true;
    this.currentRole = role;
    sessionStorage.setItem('dukaan_logged_in', 'true');
    sessionStorage.setItem('dukaan_role', role);

    this.applyLoginState();
    this.switchTab('dashboard');

    const welcomeMsg = this.t('जय दुर्गा किराना स्टोर में आपका स्वागत है!', 'Welcome to Jai Durga Kirana Store!');
    this.showToast(welcomeMsg);
  }

  logout() {
    this.isLoggedIn = false;
    sessionStorage.removeItem('dukaan_logged_in');
    
    if (this.voiceEngine) {
      this.voiceEngine.stopListening();
      this.voiceEngine.stopSpeaking();
    }
    
    this.closeMenuDrawer();
    this.applyLoginState();
    this.showToast(this.t('आप सफलतापूर्वक लॉगआउट हो गए।', 'You have logged out successfully.'));
  }

  initVoice() {
    this.voiceEngine = new VoiceEngine({
      language: this.currentLang,
      onStateChange: (state, msg) => this.handleVoiceState(state, msg),
      onTranscript: (text, isFinal) => this.handleVoiceTranscript(text, isFinal),
      onCommandRecognized: (text) => this.handleVoiceCommand(text),
      onError: (errMsg) => this.handleVoiceError(errMsg),
      onSubtitle: (text) => this.updateSubtitle(text)
    });
  }

  updateSubtitle(text) {
    const bar = document.getElementById('voiceSubtitleBar');
    const txt = document.getElementById('voiceSubtitleText');
    if (bar && txt) {
      txt.textContent = `"${text}"`;
      bar.style.display = 'flex';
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
    if (name) name.textContent = this.dbStatus.db_name || 'dukaan_saathi';
    if (msg) msg.textContent = this.dbStatus.message || 'Ready for all kirana store interactions.';
  }

  showDbInfo() {
    this.closeMenuDrawer();
    document.getElementById('dbInfoModal')?.classList.add('active');
  }

  toggleLanguage() {
    this.currentLang = this.currentLang === 'hindi' ? 'english' : 'hindi';
    sessionStorage.setItem('dukaan_lang', this.currentLang);
    this.updateLanguageUI();
    this.updateTopBar();
    this.loadCurrentTab();
  }

  updateLanguageUI() {
    const isHi = this.currentLang === 'hindi';
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = isHi ? '🌐 English' : '🌐 हिन्दी';
    }

    // Bottom Navigation Labels
    document.getElementById('navLabelHome').textContent = isHi ? 'होम' : 'Home';
    document.getElementById('navLabelKhata').textContent = isHi ? 'खाता' : 'Khata';
    document.getElementById('navLabelStock').textContent = isHi ? 'स्टॉक' : 'Stock';
    document.getElementById('navLabelWholesale').textContent = isHi ? 'थोक' : 'Wholesale';
    document.getElementById('navLabelOrders').textContent = isHi ? 'ऑर्डर' : 'Orders';

    // Home Screen Titles
    document.getElementById('homeMicPromptText').textContent = isHi 
      ? 'माइक दबाकर बोलें या नीचे कार्ड चुनें:' 
      : 'Tap mic to speak or select a card below:';
    document.getElementById('homeMicTitle').textContent = isHi 
      ? 'बोलकर आदेश दें (Tap to Speak)' 
      : 'Order by Voice (Tap to Speak)';
    document.getElementById('homeMicSub').textContent = isHi 
      ? '"हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो" या "खाता बुक दिखाओ"' 
      : '"Haldiram se 2 dibbe rasgulla book karo" or "Khata book dikhao"';

    document.getElementById('titleCardKhata').textContent = isHi ? 'खाता बुक' : 'Khata Book';
    document.getElementById('descCardKhata').textContent = isHi ? 'ग्राहकों का उधार, खाली क्रेट/बोतलें व व्हाट्सएप तकादा' : 'Customer udhaar, empty crates & WhatsApp reminders';
    
    document.getElementById('titleCardStock').textContent = isHi ? 'दुकान का सामान (स्टॉक)' : 'Shop Stock & Expiry';
    document.getElementById('descCardStock').textContent = isHi ? 'कम सामान अलर्ट और अगले 7 दिन में एक्सपायरी सूची' : 'Low stock alerts and 7-day expiry tracker';

    document.getElementById('titleCardWholesale').textContent = isHi ? 'थोक सप्लायर व हब' : 'Wholesalers & Hubs';
    document.getElementById('descCardWholesale').textContent = isHi ? 'हल्दीराम, बीकानेरवाला, शर्मा ट्रेडर्स से 40+ सामान व एक्सप्रेस डिलीवरी' : 'Haldiram, Bikanervala, Sharma Traders wholesale orders';

    document.getElementById('titleCardOrders').textContent = isHi ? 'मेरे ऑर्डर (ट्रैकिंग)' : 'My Orders & Tracking';
    document.getElementById('descCardOrders').textContent = isHi ? 'थोक सप्लायर को भेजे गए ऑर्डर्स की लाइव डिलीवरी स्थिति' : 'Live tracking for orders placed to wholesalers';

    // Page titles
    document.getElementById('pageTitleKhata').textContent = isHi ? '📖 खाता बुक (उधार-जमा हिसाब)' : '📖 Khata Book (Customer Balance)';
    document.getElementById('pageSubKhata').textContent = isHi ? 'ग्राहकों का बकाया उधार देखें, पैसे जमा करें और व्हाट्सएप तकादा भेजें।' : 'Track customer credit, mark as paid, and send WhatsApp payment reminders.';

    document.getElementById('pageTitleStock').textContent = isHi ? '📦 दुकान का स्टॉक व एक्सपायरी' : '📦 Shop Inventory & Expiry';
    document.getElementById('pageSubStock').textContent = isHi ? 'ज़रूरत के अनुसार क्रमबद्ध (लाल = 7 दिन में एक्सपायर, नारंगी = कम स्टॉक, हरा = ठीक)' : 'Sorted by urgency (Red = expires in 7 days, Orange = low stock, Green = OK)';

    document.getElementById('pageTitleWholesale').textContent = isHi ? '🏪 12 थोक सप्लायर व ऑनलाइन हब' : '🏪 12 Wholesalers & Online Delivery Hubs';
    document.getElementById('pageSubWholesale').textContent = isHi ? 'आस-पास के होलसेल व्यापारी, मिलें व 40 मिनट एक्सप्रेस फ़ूड डिलीवरी हब्स' : 'Nearby wholesale mandis, flour mills and express delivery hubs';

    document.getElementById('pageTitleOrders').textContent = isHi ? '🚚 मेरे ऑर्डर व डिलीवरी स्थिति' : '🚚 My Wholesale Orders & Live Tracking';
    document.getElementById('pageSubOrders').textContent = isHi ? 'थोक सप्लायर को दिए ऑर्डर की लाइव स्थिति व टाइमलाइन' : 'Live status timeline of orders placed to wholesalers';

    // Menu texts
    document.getElementById('menuTextHighContrast').textContent = isHi ? 'हाई कंट्रास्ट मोड (High Contrast)' : 'High Contrast Mode';
    document.getElementById('menuTextResetData').textContent = isHi ? 'डेमो डेटा रीसेट करें (Reset Data)' : 'Reset Demo Data';
    document.getElementById('menuTextDbStatus').textContent = isHi ? 'डेटाबेस स्थिति (DB Status)' : 'Database Status';
    document.getElementById('menuTextLogout').textContent = isHi ? 'लॉगआउट (Logout)' : 'Logout';
  }

  bindEvents() {
    // Menu Drawer
    document.getElementById('menuToggleBtn')?.addEventListener('click', () => this.openMenuDrawer());
    document.getElementById('menuCloseBtn')?.addEventListener('click', () => this.closeMenuDrawer());
    document.getElementById('menuBackdrop')?.addEventListener('click', () => this.closeMenuDrawer());

    document.getElementById('menuBtnHighContrast')?.addEventListener('click', () => this.toggleHighContrast());
    document.getElementById('menuBtnResetData')?.addEventListener('click', () => this.resetData());
    document.getElementById('menuBtnDbStatus')?.addEventListener('click', () => this.showDbInfo());
    document.getElementById('menuBtnLogout')?.addEventListener('click', () => this.logout());

    // Language Toggle
    document.getElementById('langToggleBtn')?.addEventListener('click', () => this.toggleLanguage());

    // Bottom Navigation Bar
    document.querySelectorAll('.bottom-nav-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Subtitle Controls
    document.getElementById('btnSubtitleStop')?.addEventListener('click', () => {
      if (this.voiceEngine) this.voiceEngine.stopSpeaking();
    });
    document.getElementById('btnSubtitleReplay')?.addEventListener('click', () => {
      if (this.voiceEngine) this.voiceEngine.replay();
    });

    // Big Mic Button on Home
    document.getElementById('homeBigMicBtn')?.addEventListener('click', () => {
      this.openVoiceModal(true);
    });

    // Fast Command Chips on Home
    document.querySelectorAll('.home-cmd-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.getAttribute('data-cmd');
        this.openVoiceModal(false);
        this.voiceEngine.simulateCommand(cmd);
      });
    });

    // Voice Modal Controls
    document.getElementById('voiceModalCloseBtn')?.addEventListener('click', () => this.closeVoiceModal());
    document.getElementById('voiceModalCancelBtn')?.addEventListener('click', () => this.closeVoiceModal());
    document.getElementById('voiceModalConfirmBtn')?.addEventListener('click', () => this.executeVoiceAction());

    document.getElementById('voicePulseCircle')?.addEventListener('click', () => {
      if (this.voiceEngine.isListening) {
        this.voiceEngine.stopListening();
        this.handleVoiceState('idle', this.t('माइक बंद है। दोबारा बोलने के लिए क्लिक करें।', 'Mic is off. Tap to speak again.'));
      } else {
        this.handleVoiceState('listening', this.t('आपकी आवाज़ सुन रहे हैं... बोलिए!', 'Listening... Speak now!'));
        this.voiceEngine.startListening('hi-IN');
      }
    });

    document.getElementById('btnVoiceModalRetry')?.addEventListener('click', () => {
      this.handleVoiceState('listening', this.t('आपकी आवाज़ सुन रहे हैं... बोलिए!', 'Listening... Speak now!'));
      this.voiceEngine.startListening('hi-IN');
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

    // Modal Suggestion Chips (when command not understood)
    document.querySelectorAll('.suggestion-chip-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.getAttribute('data-cmd');
        if (cmd) {
          document.getElementById('voiceSuggestionsBox').style.display = 'none';
          this.voiceEngine.simulateCommand(cmd);
        }
      });
    });

    // Generic Modal Close
    document.querySelectorAll('.generic-modal-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.generic-modal');
        if (modal) modal.classList.remove('active');
      });
    });

    // Wholesalers Category Chips
    document.querySelectorAll('.category-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.selectedCategory = e.currentTarget.getAttribute('data-category') || 'all';
        this.loadWholesalers();
      });
    });

    // Wholesalers Search
    const searchInput = document.getElementById('wholesalerSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.wholesalersSearchQuery = e.target.value.trim();
        this.loadWholesalers();
      });
    }

    // Role tabs on Login Screen
    document.getElementById('loginTabKirana')?.addEventListener('click', () => {
      document.getElementById('loginTabKirana').classList.add('active');
      document.getElementById('loginTabWholesaler').classList.remove('active');
      document.getElementById('kiranaLoginForm').style.display = 'block';
      document.getElementById('wholesalerLoginForm').style.display = 'none';
    });
    document.getElementById('loginTabWholesaler')?.addEventListener('click', () => {
      document.getElementById('loginTabKirana').classList.remove('active');
      document.getElementById('loginTabWholesaler').classList.add('active');
      document.getElementById('kiranaLoginForm').style.display = 'none';
      document.getElementById('wholesalerLoginForm').style.display = 'block';
    });
  }

  openMenuDrawer() {
    document.getElementById('appMenuDrawer')?.classList.add('active');
    document.getElementById('menuBackdrop')?.classList.add('active');
  }

  closeMenuDrawer() {
    document.getElementById('appMenuDrawer')?.classList.remove('active');
    document.getElementById('menuBackdrop')?.classList.remove('active');
  }

  switchTab(tabId) {
    this.currentTab = tabId;

    document.querySelectorAll('.bottom-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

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

  // ================= HOME / DASHBOARD METRICS =================
  async loadDashboardData() {
    try {
      const [inventory, passbook, orders, wholesalers] = await Promise.all([
        API.getInventory(),
        API.getPassbook(),
        API.getOrders(),
        API.getWholesalers()
      ]);

      const totalUdhaar = (passbook.customers || []).reduce((sum, c) => sum + (c.udhaar_balance || 0), 0);
      const khataBadge = document.getElementById('homeKhataCountBadge');
      if (khataBadge) khataBadge.textContent = this.formatCurrency(totalUdhaar);

      const lowStockCount = inventory.low_stock_count || 0;
      const stockBadge = document.getElementById('homeStockCountBadge');
      if (stockBadge) {
        stockBadge.textContent = this.currentLang === 'hindi' 
          ? `${lowStockCount} कम स्टॉक` 
          : `${lowStockCount} Low Stock`;
      }

      const wCount = (wholesalers.wholesalers || []).length || 12;
      const wBadge = document.getElementById('homeWholesaleCountBadge');
      if (wBadge) {
        wBadge.textContent = this.currentLang === 'hindi' ? `${wCount} सप्लायर` : `${wCount} Wholesalers`;
      }

      const activeOrdersCount = (orders.orders || []).filter(o => o.status !== 'delivered' && o.status !== 'rejected').length;
      const oBadge = document.getElementById('homeOrdersCountBadge');
      if (oBadge) {
        oBadge.textContent = this.currentLang === 'hindi' 
          ? `${activeOrdersCount} सक्रिय` 
          : `${activeOrdersCount} Active`;
      }
    } catch (e) {
      console.warn("Could not load dashboard data:", e);
    }
  }

  // ================= VOICE MODAL & COMMANDS =================
  openVoiceModal(startMic = false) {
    const modal = document.getElementById('voiceModalOverlay');
    if (!modal) return;
    modal.classList.add('active');

    this.resetVoiceModalUI();

    if (startMic) {
      this.voiceEngine.startListening('hi-IN');
    }
  }

  closeVoiceModal() {
    const modal = document.getElementById('voiceModalOverlay');
    if (modal) modal.classList.remove('active');
    if (this.voiceEngine) {
      this.voiceEngine.stopListening();
      this.voiceEngine.stopSpeaking();
    }
    this.activeVoicePayload = null;
  }

  resetVoiceModalUI() {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');
    const suggestionsBox = document.getElementById('voiceSuggestionsBox');

    if (statusText) statusText.textContent = this.t('आपकी आवाज़ सुन रहे हैं... बोलिए!', 'Listening... Speak now!');
    if (pulseCircle) pulseCircle.className = 'pulse-circle listening';
    if (transcriptBox) {
      transcriptBox.textContent = this.t(
        'बोलिए: "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो" या "खाता बुक दिखाओ"...',
        'Speak: "Haldiram se 2 dibbe rasgulla book karo" or "Khata book dikhao"...'
      );
      transcriptBox.style.color = 'var(--text-secondary)';
    }
    if (actionCard) actionCard.style.display = 'none';
    if (spokenReplyBox) spokenReplyBox.style.display = 'none';
    if (confirmBtn) confirmBtn.style.display = 'none';
    if (suggestionsBox) suggestionsBox.style.display = 'none';
  }

  handleVoiceState(state, message) {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');

    if (statusText) statusText.textContent = message;

    if (pulseCircle) {
      pulseCircle.className = state === 'listening' ? 'pulse-circle listening' : 'pulse-circle';
    }
  }

  handleVoiceTranscript(text, isFinal) {
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    if (transcriptBox) {
      transcriptBox.textContent = text || '...';
      transcriptBox.style.color = isFinal ? 'var(--text-primary)' : 'var(--text-secondary)';
    }
  }

  async handleVoiceCommand(transcript) {
    try {
      this.handleVoiceState('processing', this.t('आपका निर्देश समझ रहे हैं...', 'Processing command...'));
      
      const parsed = await API.processVoice(transcript, 'hindi');
      this.displayVoiceResult(parsed);
    } catch (err) {
      this.handleVoiceError(this.t('सर्वर से संपर्क नहीं हो सका।', 'Server error.'));
    }
  }

  displayVoiceResult(parsed) {
    const pulseCircle = document.getElementById('voicePulseCircle');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const spokenReplyText = document.getElementById('voiceSpokenReplyText');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');
    const statusText = document.getElementById('voiceModalStatus');
    const suggestionsBox = document.getElementById('voiceSuggestionsBox');

    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    if (statusText) statusText.textContent = this.t('निर्देश समझ लिया गया!', 'Understood!');

    // Always speak pure Hindi (Devanagari)
    const reply = parsed.reply_hindi || parsed.reply_hinglish || "काम हो गया।";
    if (spokenReplyBox && spokenReplyText) {
      spokenReplyText.textContent = reply;
      spokenReplyBox.style.display = 'flex';
    }

    // Play pure Hindi TTS
    this.voiceEngine.speak(reply, 'hindi');

    // Unrecognized intent handling: Show 3 tappable suggestions
    if (parsed.intent === 'not_understood' || parsed.intent === 'unknown') {
      if (statusText) statusText.textContent = 'फिर से बोलिए';
      if (suggestionsBox) suggestionsBox.style.display = 'block';
      return;
    }

    // Confirmation required (Orders, Payments)
    if (parsed.requires_confirmation) {
      this.activeVoicePayload = parsed;
      if (actionCard) {
        actionCard.style.display = 'block';
        const summary = parsed.interpreted_summary_hindi || parsed.interpreted_summary_hinglish;
        document.getElementById('actionCardTitle').textContent = summary;
        
        let detailsHtml = '';
        if (parsed.intent === 'draft_order') {
          const p = parsed.parameters;
          detailsHtml = `
            <div class="action-details-row">
              <span>${this.t('थोक सप्लायर', 'Wholesaler')}:</span> 
              <strong>${p.wholesaler_name_hindi || p.wholesaler_name}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('सामान', 'Product')}:</span> 
              <strong>${p.product_name_hindi || p.product_name}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('मात्रा', 'Quantity')}:</span> 
              <strong>${p.quantity} ${p.unit_hindi || p.unit}</strong>
            </div>
            <div class="action-details-row">
              <span>${this.t('कुल अनुमानित राशि', 'Estimated Total')}:</span> 
              <strong style="color:var(--success); font-size:1.15rem;">${this.formatCurrency(p.total_amount)}</strong>
            </div>
          `;
          confirmBtn.textContent = this.t('✓ हाँ, पक्का करें (Confirm Order)', '✓ Confirm Order');
        } else if (parsed.intent === 'record_payment') {
          const p = parsed.parameters;
          detailsHtml = `
            <div class="action-details-row"><span>${this.t('ग्राहक', 'Customer')}:</span> <strong>${p.customer_name}</strong></div>
            <div class="action-details-row"><span>${this.t('जमा राशि', 'Amount Paid')}:</span> <strong>${this.formatCurrency(p.amount_paid)}</strong></div>
            <div class="action-details-row"><span>${this.t('शेष बकाया उधार', 'Remaining Balance')}:</span> <strong>${this.formatCurrency(p.remaining_balance)}</strong></div>
          `;
          confirmBtn.textContent = this.t('✓ हाँ, जमा दर्ज करें (Record Payment)', '✓ Record Payment');
        }
        document.getElementById('actionCardDetails').innerHTML = detailsHtml;
      }
      if (confirmBtn) confirmBtn.style.display = 'block';
    } else {
      // Direct navigation actions
      if (parsed.target_tab) {
        this.switchTab(parsed.target_tab);
        this.showToast(this.t(parsed.interpreted_summary_hindi, parsed.interpreted_summary_hinglish));
        setTimeout(() => {
          this.closeVoiceModal();
        }, 1200);
      }
    }
  }

  async executeVoiceAction() {
    if (!this.activeVoicePayload) return;
    const { intent, action_payload, parameters } = this.activeVoicePayload;

    try {
      if (intent === 'draft_order') {
        const res = await API.createOrder(action_payload);
        if (res.success) {
          const prodName = parameters.product_name_hindi || parameters.product_name || 'सामान';
          const qty = parameters.quantity || 1;
          const unit = parameters.unit_hindi || 'पैकेट';
          const wName = parameters.wholesaler_name_hindi || 'सप्लायर';
          
          const confirmSpeech = `${prodName} के ${qty} ${unit} ${wName} को बुक हो गए।`;
          this.voiceEngine.speak(confirmSpeech, 'hindi');

          this.showToast(this.t(`ऑर्डर #${res.order.id} दर्ज हुआ!`, `Order #${res.order.id} placed!`));
          this.closeVoiceModal();
          this.switchTab('orders');
        } else {
          alert(res.error || "Order placing failed");
        }
      } else if (intent === 'record_payment') {
        const res = await API.recordPayment(action_payload.customer_id, action_payload.amount, action_payload.note);
        if (res.success) {
          const confirmSpeech = `रुपये ${action_payload.amount} का भुगतान खाता में जमा हो गया।`;
          this.voiceEngine.speak(confirmSpeech, 'hindi');

          this.showToast(this.t(`भुगतान ${this.formatCurrency(action_payload.amount)} जमा हुआ।`, `Payment recorded.`));
          this.closeVoiceModal();
          this.switchTab('passbook');
        }
      }
    } catch (e) {
      alert("Error executing action: " + e.message);
    }
  }

  handleVoiceError(errMsg) {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');
    if (statusText) statusText.textContent = errMsg;
    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    this.showToast(errMsg);
  }

  // ================= 1. KHATA BOOK (UDHAAR-JAMA & WHATSAPP) =================
  async loadPassbook() {
    const grid = document.getElementById('passbookGrid');
    if (!grid) return;

    grid.innerHTML = `<div class="loading-state">${this.t('खाता लोड हो रहा है...', 'Loading Khata Book...')}</div>`;

    try {
      const data = await API.getPassbook();
      const customers = data.customers || [];
      const isHi = this.currentLang === 'hindi';

      if (!customers.length) {
        grid.innerHTML = `<div class="empty-state">${this.t('कोई ग्राहक खाता नहीं मिला।', 'No customer records.')}</div>`;
        return;
      }

      grid.innerHTML = customers.map(c => {
        const name = isHi ? (c.customer_name_hindi || c.customer_name) : c.customer_name;
        const isCleared = (c.udhaar_balance || 0) === 0;
        const dueDate = c.due_date ? this.formatDate(c.due_date, false) : '15/12/2026';
        const borrowedList = c.borrowed_items && c.borrowed_items.length 
          ? c.borrowed_items.map(bi => `
              <span class="borrowed-chip">${bi.is_material_item ? '📦' : '🛍️'} ${isHi ? bi.item_hindi : bi.item_hinglish}</span>
            `).join('')
          : `<span class="empty-hint">${this.t('कोई खाली सामान बकाया नहीं', 'No borrowed items')}</span>`;

        return `
          <div class="solid-card customer-card" id="customer_${c.id}">
            <div class="card-header-flex">
              <div>
                <h3 class="card-main-title">${name}</h3>
                <div class="card-meta-text">📞 ${c.phone} • ${this.t('अंतिम हिसाब', 'Last Entry')}: ${this.formatDate(c.last_transaction_date, false)}</div>
              </div>
              <span class="status-badge ${isCleared ? 'badge-ok' : 'badge-danger'}">
                ${isCleared ? this.t('✓ चुकता (Cleared)', '✓ Cleared') : this.t('उधार बाकी (Pending)', 'Pending')}
              </span>
            </div>

            <div class="khata-amount-box ${isCleared ? 'cleared' : 'owing'}">
              <span class="amount-label">${this.t('बकाया उधार राशि', 'Balance Udhaar')}:</span>
              <span class="amount-number">${this.formatCurrency(c.udhaar_balance)}</span>
            </div>

            <div class="khata-due-date-row">
              <span>📅 ${this.t('भुगतान तारीख', 'Due Date')}:</span>
              <strong>${dueDate}</strong>
            </div>

            <div class="borrowed-section">
              <span class="borrowed-title">${this.t('उधार सामान व खाली बोतलें/क्रेट', 'Borrowed Crates & Bottles')}:</span>
              <div class="borrowed-chips-wrap">
                ${borrowedList}
              </div>
            </div>

            <div class="card-buttons-row">
              <button class="btn btn-action-orange btn-mark-paid" data-id="${c.id}" data-name="${name}" style="flex:1;">
                💰 ${this.t('पैसे जमा करें (Mark as Paid)', 'Mark as Paid')}
              </button>
              <button class="btn btn-whatsapp btn-send-wa" 
                data-id="${c.id}" 
                data-name="${name}" 
                data-phone="${c.phone}" 
                data-amount="${c.udhaar_balance}" 
                data-due="${dueDate}">
                💬 ${this.t('व्हाट्सएप तकादा (WhatsApp)', 'WhatsApp Reminder')}
              </button>
            </div>
          </div>
        `;
      }).join('');

      // Bind Mark as Paid
      grid.querySelectorAll('.btn-mark-paid').forEach(b => {
        b.addEventListener('click', (e) => {
          const cId = e.currentTarget.getAttribute('data-id');
          const cName = e.currentTarget.getAttribute('data-name');
          this.showPaymentModal(cId, cName);
        });
      });

      // Bind WhatsApp Reminder direct wa.me opener
      grid.querySelectorAll('.btn-send-wa').forEach(b => {
        b.addEventListener('click', (e) => {
          const cName = e.currentTarget.getAttribute('data-name');
          const phone = e.currentTarget.getAttribute('data-phone');
          const amount = e.currentTarget.getAttribute('data-amount');
          const due = e.currentTarget.getAttribute('data-due');
          this.sendWhatsAppReminderDirect(cName, phone, amount, due);
        });
      });

    } catch (e) {
      grid.innerHTML = `<div class="error-state">Error: ${e.message}</div>`;
    }
  }

  sendWhatsAppReminderDirect(cName, phone, amount, due) {
    const isHi = this.currentLang === 'hindi';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const formattedAmt = this.formatCurrency(amount);

    const message = isHi
      ? `नमस्ते ${cName} जी, जय दुर्गा किराना स्टोर से आपका ${formattedAmt} का उधार बाकी है। कृपया ${due} तक भुगतान कर दें। धन्यवाद।`
      : `Namaste ${cName} ji, reminder from Jai Durga Kirana: balance ${formattedAmt} is due by ${due}. Please clear the payment. Thank you.`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    
    // Preview in modal first or open directly
    const modal = document.getElementById('whatsappModal');
    if (modal) {
      document.getElementById('waCustomerName').textContent = cName;
      document.getElementById('waCustomerPhone').textContent = phone;
      document.getElementById('waMessagePreview').textContent = message;
      document.getElementById('btnSendWhatsAppSimulated').onclick = () => {
        modal.classList.remove('active');
        window.open(waUrl, '_blank');
        this.showToast(this.t('व्हाट्सएप संदेश खोला गया!', 'Opening WhatsApp...'));
      };
      modal.classList.add('active');
    } else {
      window.open(waUrl, '_blank');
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
        const confirmSpeech = `रुपये ${amt} का भुगतान जमा हो गया।`;
        this.voiceEngine.speak(confirmSpeech, 'hindi');
        this.showToast(this.t(`भुगतान ${this.formatCurrency(amt)} दर्ज हुआ!`, `Payment recorded.`));
        await this.loadPassbook();
      }
    };
  }

  // ================= 2. STOCK & EXPIRY (ONE CARD PER ITEM, SORTED BY URGENCY) =================
  async loadInventory() {
    const container = document.getElementById('stockCardsContainer');
    if (!container) return;

    container.innerHTML = `<div class="loading-state">${this.t('स्टॉक लोड हो रहा है...', 'Loading Stock...')}</div>`;

    try {
      const data = await API.getInventory();
      let items = data.items || [];
      const isHi = this.currentLang === 'hindi';

      // Summary counts
      document.getElementById('invTotalCount').textContent = items.length;
      document.getElementById('invLowStockCount').textContent = data.low_stock_count;
      document.getElementById('invExpiringCount').textContent = data.expiring_soon_count;

      // Calculate urgency sort priority:
      // Priority 1 (Highest): Red (expires within 7 days or expired)
      // Priority 2: Orange (low stock)
      // Priority 3: Green (OK)
      const now = new Date();
      items.forEach(item => {
        let isExpiring7Days = false;
        if (item.expiry_date) {
          try {
            const exp = new Date(item.expiry_date);
            const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
            if (diffDays <= 7) isExpiring7Days = true;
          } catch(e) {}
        }
        item.is_expiring_7_days = isExpiring7Days || item.is_expiring_soon;
        
        if (item.is_expiring_7_days) {
          item.urgency_rank = 1;
        } else if (item.is_low_stock) {
          item.urgency_rank = 2;
        } else {
          item.urgency_rank = 3;
        }
      });

      // Sort by urgency
      items.sort((a, b) => a.urgency_rank - b.urgency_rank);

      container.innerHTML = items.map(i => {
        const name = isHi ? i.name_hindi : i.name_hinglish;
        const unit = isHi ? i.unit_hindi : i.unit_hinglish;
        const expiryFormatted = this.formatDate(i.expiry_date, false);

        let badgeHtml = '';
        if (i.is_expiring_7_days) {
          badgeHtml = `<span class="status-badge badge-danger">⚠️ ${this.t('7 दिन में एक्सपायर', 'Expires in 7 Days')} (${expiryFormatted})</span>`;
        } else if (i.is_low_stock) {
          badgeHtml = `<span class="status-badge badge-warning">⚡ ${this.t('कम स्टॉक', 'Low Stock')} (${i.current_stock}/${i.low_stock_threshold})</span>`;
        } else {
          badgeHtml = `<span class="status-badge badge-ok">✓ ${this.t('स्टॉक पर्याप्त', 'Stock OK')}</span>`;
        }

        return `
          <div class="solid-card stock-item-card urgency-${i.urgency_rank}">
            <div class="card-header-flex">
              <div>
                <h3 class="card-main-title">${name}</h3>
                <div class="card-meta-text">🏢 ${this.t('सप्लायर', 'Supplier')}: <strong>${i.supplier_wholesaler}</strong> • बैच: ${i.batch_no || 'BATCH-2026'}</div>
              </div>
              ${badgeHtml}
            </div>

            <div class="stock-details-grid">
              <div class="stock-col">
                <span class="detail-label">${this.t('उपलब्ध स्टॉक', 'Available Stock')}:</span>
                <span class="detail-value-bold">${i.current_stock} ${unit}</span>
              </div>
              <div class="stock-col">
                <span class="detail-label">${this.t('खरीद / बिक्री भाव', 'Cost / Sell')}:</span>
                <span class="detail-value">${this.formatCurrency(i.cost_price)} / ${this.formatCurrency(i.selling_price)}</span>
              </div>
              <div class="stock-col">
                <span class="detail-label">${this.t('एक्सपायरी तारीख', 'Expiry Date')}:</span>
                <span class="detail-value-bold ${i.is_expiring_7_days ? 'text-danger' : ''}">${expiryFormatted}</span>
              </div>
            </div>

            <div style="margin-top: 14px;">
              <button class="btn btn-action-orange btn-block btn-stock-reorder" 
                data-name="${name}" 
                data-supplier="${i.supplier_wholesaler}" 
                data-unit="${unit}">
                🛒 ${this.t('थोक से मंगाएं (Order from Wholesale)', 'Order from Wholesale')}
              </button>
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.btn-stock-reorder').forEach(b => {
        b.addEventListener('click', (e) => {
          const supplier = e.currentTarget.getAttribute('data-supplier');
          const name = e.currentTarget.getAttribute('data-name');
          const cmd = `${supplier} से 5 पैकेट ${name} बुक करो`;
          this.openVoiceModal(false);
          this.voiceEngine.simulateCommand(cmd);
        });
      });

    } catch (e) {
      container.innerHTML = `<div class="error-state">Error: ${e.message}</div>`;
    }
  }

  // ================= 3. WHOLESALERS & ONLINE DELIVERY HUBS =================
  async loadWholesalers() {
    const listContainer = document.getElementById('wholesalersGrid');
    if (!listContainer) return;

    listContainer.innerHTML = `<div class="loading-state">${this.t('सप्लायर लोड हो रहे हैं...', 'Loading Suppliers...')}</div>`;

    try {
      const data = await API.getWholesalers(this.wholesalersSearchQuery, 'all');
      let wholesalers = data.wholesalers || [];
      const isHi = this.currentLang === 'hindi';

      if (this.selectedCategory && this.selectedCategory !== 'all') {
        const cat = this.selectedCategory.toLowerCase();
        wholesalers = wholesalers.filter(w => {
          const cats = (w.categories || []).map(c => c.toLowerCase());
          const name = (w.name + ' ' + (w.name_hindi || '')).toLowerCase();
          return cats.some(c => c.includes(cat)) || name.includes(cat);
        });
      }

      if (!wholesalers.length) {
        listContainer.innerHTML = `<div class="empty-state">${this.t('कोई सप्लायर नहीं मिला। अन्य श्रेणी चुनें।', 'No suppliers found.')}</div>`;
        return;
      }

      listContainer.innerHTML = wholesalers.map(w => {
        const name = isHi ? w.name_hindi : w.name_hinglish;
        const loc = isHi ? w.location_hindi : w.location_hinglish;
        const delivery = isHi ? w.delivery_estimate_hindi : w.delivery_estimate_hinglish;
        const desc = isHi ? w.description_hindi : w.description_hinglish;
        const isExpress = w.supplier_type === 'express_delivery';
        const badge = isExpress ? (w.delivery_type_badge || '⚡ एक्सप्रेस 40 मिनट') : `★ ${w.rating} (${w.badge || 'Verified Mandi'})`;
        const phone = w.phone || '+91 98101 23456';

        let sampleCmd = `${w.name} से 2 डिब्बे रसगुल्ला बुक करो`;
        if (w.id === 'supplier_bikanervala') sampleCmd = "Bikanervala se 5 packet ratlami sev mangao";
        else if (w.id === 'supplier_haldiram') sampleCmd = "Haldiram se 2 dibbe rasgulla book karo";
        else if (w.id === 'wholesaler_sharma') sampleCmd = "Sharma Traders se 5 bag atta book karo";

        return `
          <div class="solid-card wholesaler-card" data-id="${w.id}">
            <div class="card-header-flex">
              <div>
                <h3 class="card-main-title">${name}</h3>
                <div class="card-meta-text">📍 ${loc} • <strong>${w.distance_km} km दूर</strong></div>
              </div>
              <span class="status-badge ${isExpress ? 'badge-express' : 'badge-neutral'}">
                ${badge}
              </span>
            </div>

            <div class="wholesaler-metrics-bar">
              <div class="w-metric">
                <span class="w-metric-label">${this.t('दूरी', 'Distance')}</span>
                <span class="w-metric-val">${w.distance_km} km</span>
              </div>
              <div class="w-metric">
                <span class="w-metric-label">${this.t('न्यूनतम ऑर्डर', 'Min Order')}</span>
                <span class="w-metric-val">${this.formatCurrency(w.min_order_value)}</span>
              </div>
              <div class="w-metric">
                <span class="w-metric-label">${this.t('डिलीवरी समय', 'Delivery')}</span>
                <span class="w-metric-val">${delivery}</span>
              </div>
            </div>

            <p class="wholesaler-desc-text">${desc}</p>

            <div class="card-buttons-row" style="margin-top: 14px;">
              <button class="btn btn-action-orange btn-w-order" data-cmd="${sampleCmd}" style="flex:1;">
                🛒 ${this.t('ऑर्डर बुक करें (Order)', 'Order')}
              </button>
              <a href="tel:${phone.replace(/\s+/g, '')}" class="btn btn-phone-call" style="text-decoration:none;">
                📞 ${this.t('कॉल करें (Call)', 'Call')}
              </a>
              <button class="btn btn-secondary btn-w-catalog" data-id="${w.id}">
                📋 ${this.t('कैटलॉग', 'Catalog')}
              </button>
            </div>
          </div>
        `;
      }).join('');

      listContainer.querySelectorAll('.btn-w-order').forEach(b => {
        b.addEventListener('click', (e) => {
          const cmd = e.currentTarget.getAttribute('data-cmd');
          this.openVoiceModal(false);
          this.voiceEngine.simulateCommand(cmd);
        });
      });

      listContainer.querySelectorAll('.btn-w-catalog').forEach(b => {
        b.addEventListener('click', (e) => {
          const wId = e.currentTarget.getAttribute('data-id');
          this.showWholesalerCatalogModal(wId);
        });
      });

    } catch (e) {
      listContainer.innerHTML = `<div class="error-state">Error: ${e.message}</div>`;
    }
  }

  async showWholesalerCatalogModal(wholesalerId) {
    try {
      const data = await API.getWholesalerDetail(wholesalerId);
      const w = data.wholesaler;
      const products = data.products || [];
      const isHi = this.currentLang === 'hindi';

      document.getElementById('catalogModalTitle').textContent = `${isHi ? w.name_hindi : w.name} - ${this.t('कैटलॉग', 'Catalogue')}`;
      const body = document.getElementById('catalogModalBody');

      body.innerHTML = products.map(p => {
        const pName = isHi ? p.name_hindi : p.name_hinglish;
        const pUnit = isHi ? p.unit_hindi : p.unit_hinglish;
        return `
          <div class="catalog-product-row">
            <div class="cat-prod-info">
              <strong class="cat-prod-name">${pName}</strong>
              <div class="cat-prod-price">${this.formatCurrency(p.price_per_unit)} / ${pUnit} <span class="mrp-strike">MRP ${this.formatCurrency(p.mrp)}</span></div>
              <div class="cat-prod-meta">${this.t('न्यूनतम ऑर्डर', 'Min Order')}: ${p.min_order_qty} ${pUnit} | ${this.t('स्टॉक', 'Stock')}: ${p.stock_available}</div>
            </div>
            <button class="btn btn-action-orange btn-sm btn-order-cat-prod" 
              data-wname="${w.name}" 
              data-pname="${p.name_hinglish}" 
              data-moq="${p.min_order_qty}">
              ${this.t('ऑर्डर', 'Order')}
            </button>
          </div>
        `;
      }).join('');

      body.querySelectorAll('.btn-order-cat-prod').forEach(b => {
        b.addEventListener('click', (e) => {
          const wName = e.currentTarget.getAttribute('data-wname');
          const pName = e.currentTarget.getAttribute('data-pname');
          const moq = e.currentTarget.getAttribute('data-moq');
          document.getElementById('catalogModal')?.classList.remove('active');
          const cmd = `${wName} se ${moq} packet ${pName} book karo`;
          this.openVoiceModal(false);
          this.voiceEngine.simulateCommand(cmd);
        });
      });

      document.getElementById('catalogModal')?.classList.add('active');
    } catch (e) {
      alert("Error loading catalog: " + e.message);
    }
  }

  // ================= 4. ORDERS & TRACKING (TIMELINE & STATUS UPDATE) =================
  async loadKiranaOrders() {
    const container = document.getElementById('kiranaOrdersList');
    if (!container) return;

    container.innerHTML = `<div class="loading-state">${this.t('ऑर्डर लोड हो रहे हैं...', 'Loading Orders...')}</div>`;

    try {
      const data = await API.getOrders();
      const orders = data.orders || [];
      const isHi = this.currentLang === 'hindi';

      if (!orders.length) {
        container.innerHTML = `
          <div class="solid-card" style="text-align: center; padding: 30px;">
            <h3>${this.t('अभी तक कोई ऑर्डर नहीं है', 'No orders placed yet')}</h3>
            <p style="margin: 8px 0 16px; color:var(--text-secondary);">${this.t('बोलकर पहला ऑर्डर करें: "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो"', 'Place your first order by voice: "Haldiram se 2 dibbe rasgulla book karo"')}</p>
            <button class="btn btn-action-orange" onclick="app.openVoiceModal(true)">
              🎙️ ${this.t('बोलकर ऑर्डर करें', 'Book by Voice')}
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = orders.map(o => {
        const wName = isHi ? (o.wholesaler_name_hindi || o.wholesaler_name) : o.wholesaler_name;
        const estDelivery = isHi ? (o.estimated_delivery_hindi || o.estimated_delivery) : o.estimated_delivery;
        const dateFormatted = this.formatDate(o.created_at, true);

        // Timeline status steps: Placed -> Packed -> Out for Delivery -> Delivered
        const timelineSteps = [
          { key: 'placed', label: isHi ? 'ऑर्डर हुआ' : 'Placed' },
          { key: 'packed', label: isHi ? 'पैक हुआ' : 'Packed' },
          { key: 'out_for_delivery', label: isHi ? 'रास्ते में' : 'Out for Delivery' },
          { key: 'delivered', label: isHi ? 'डिलीवर हुआ' : 'Delivered' }
        ];

        const statusRanks = { 'placed': 1, 'accepted': 1, 'packed': 2, 'out_for_delivery': 3, 'delivered': 4 };
        const currentRank = statusRanks[o.status] || 1;

        const timelineHtml = timelineSteps.map((step, idx) => {
          const stepRank = idx + 1;
          const isDone = currentRank >= stepRank;
          const isCurrent = currentRank === stepRank;
          return `
            <div class="timeline-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}">
              <div class="step-dot">${isDone ? '✓' : idx + 1}</div>
              <div class="step-label">${step.label}</div>
            </div>
          `;
        }).join('');

        // Latest Update: Safe note fallback to avoid "undefined"
        let latestUpdateText = '';
        if (o.status_history && o.status_history.length > 0) {
          const lastEntry = o.status_history[o.status_history.length - 1];
          latestUpdateText = isHi 
            ? (lastEntry.note_hindi || lastEntry.note || lastEntry.note_hinglish)
            : (lastEntry.note_hinglish || lastEntry.note || lastEntry.note_hindi);
        }
        
        // If still undefined or empty, show clear current status
        if (!latestUpdateText || latestUpdateText === 'undefined') {
          if (o.status === 'out_for_delivery') {
            latestUpdateText = isHi ? 'रास्ते में है (डिलीवरी पार्टनर निकल चुका है)' : 'Out for delivery (Driver on the way)';
          } else if (o.status === 'delivered') {
            latestUpdateText = isHi ? 'दुकान पर डिलीवर हो चुका है' : 'Delivered to your store';
          } else if (o.status === 'packed') {
            latestUpdateText = isHi ? 'सामान पैक हो गया है' : 'Order packed';
          } else {
            latestUpdateText = isHi ? 'ऑर्डर दर्ज हो चुका है' : 'Order placed and confirmed';
          }
        }

        const itemsHtml = (o.items || []).map(i => {
          const iName = isHi ? (i.name_hindi || i.name_hinglish) : i.name_hinglish;
          const iUnit = isHi ? (i.unit_hindi || i.unit_hinglish) : i.unit_hinglish;
          return `
            <div class="order-item-line">
              <span>${i.quantity} x ${iName} (${iUnit})</span>
              <strong>${this.formatCurrency(i.total_price)}</strong>
            </div>
          `;
        }).join('');

        return `
          <div class="solid-card order-card" id="order_${o.id}">
            <div class="card-header-flex">
              <div>
                <h3 class="card-main-title">#${o.id}</h3>
                <div class="card-meta-text">📅 ${dateFormatted} • ${o.created_via === 'voice' ? '🎙️ Voice Order' : 'App'}</div>
              </div>
              <span class="status-badge badge-neutral">
                ${this.getStatusBadgeLabel(o.status)}
              </span>
            </div>

            <div class="order-wholesaler-title">
              🏪 ${this.t('थोक सप्लायर', 'Wholesaler')}: <strong>${wName}</strong>
            </div>

            <div class="order-items-container">
              ${itemsHtml}
            </div>

            <!-- Status Timeline -->
            <div class="order-timeline-bar">
              ${timelineHtml}
            </div>

            <!-- Latest Update Display (Never undefined) -->
            <div class="order-latest-update-box">
              <span class="update-label">${this.t('ताज़ा स्थिति (Latest Update)', 'Latest Update')}:</span>
              <span class="update-text">${latestUpdateText}</span>
            </div>

            <div class="order-summary-footer">
              <div class="order-est-delivery">
                🚚 ${this.t('अनुमानित डिलीवरी', 'Est. Delivery')}: <strong>${estDelivery}</strong>
              </div>
              <div class="order-total-price">
                ${this.t('कुल राशि', 'Total')}: ${this.formatCurrency(o.total_amount)}
              </div>
            </div>
          </div>
        `;
      }).join('');

    } catch (e) {
      container.innerHTML = `<div class="error-state">Error: ${e.message}</div>`;
    }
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
    this.closeMenuDrawer();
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
