/**
 * DukaanSaathi - Main Application Controller
 * Manages Kirana & Wholesaler roles, bilingual rendering,
 * order flows, inventory, passbook, and voice dialogs.
 */

class DukaanSaathiApp {
  constructor() {
    this.isLoggedIn = sessionStorage.getItem('dukaan_logged_in') === 'true';
    this.currentRole = sessionStorage.getItem('dukaan_role') || 'kirana'; // 'kirana' | 'wholesaler'
    this.currentLang = 'hinglish'; // Default to Hinglish (Hindi + English combined)
    this.currentTab = this.currentRole === 'kirana' ? 'dashboard' : 'wholesaler_dashboard';
    this.activeWholesalerId = 'wholesaler_sharma';
    
    this.voiceEngine = null;
    this.activeVoicePayload = null;
    this.dbStatus = null;
    this.selectedSupplierType = 'all';
    this.selectedCategory = 'all';
    this.wholesalersSearchQuery = '';
    
    this.init();
  }

  async init() {
    this.initVoice();
    this.bindEvents();
    this.applyLoginState();
    await this.checkDbStatus();
    this.renderSampleChips();
    if (this.isLoggedIn) {
      await this.loadCurrentTab();
    }
  }

  applyLoginState() {
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');
    const userBadge = document.getElementById('loggedInUserBadge');
    const userText = document.getElementById('loggedInUserText');

    if (this.isLoggedIn) {
      document.body.classList.add('logged-in');
      if (loginScreen) loginScreen.style.display = 'none';
      if (appContainer) appContainer.style.display = 'block';
      if (userBadge) userBadge.style.display = 'flex';
      if (userText) {
        userText.textContent = this.currentRole === 'kirana' 
          ? '🏪 जय दुर्गा किराना' 
          : '🚚 शर्मा ट्रेडर्स (सप्लायर)';
      }
      
      // Update role buttons
      document.getElementById('roleBtnKirana')?.classList.toggle('active', this.currentRole === 'kirana');
      document.getElementById('roleBtnWholesaler')?.classList.toggle('active', this.currentRole === 'wholesaler');
      
      const kiranaTabs = document.getElementById('kiranaTabsNav');
      const wholesalerTabs = document.getElementById('wholesalerTabsNav');
      const wholesalerBanner = document.getElementById('wholesalerBanner');
      const heroBanner = document.getElementById('heroVoiceBanner');

      if (this.currentRole === 'kirana') {
        if (kiranaTabs) kiranaTabs.style.display = 'flex';
        if (wholesalerTabs) wholesalerTabs.style.display = 'none';
        if (wholesalerBanner) wholesalerBanner.style.display = 'none';
        if (heroBanner) heroBanner.style.display = 'block';
      } else {
        if (kiranaTabs) kiranaTabs.style.display = 'none';
        if (wholesalerTabs) wholesalerTabs.style.display = 'flex';
        if (wholesalerBanner) wholesalerBanner.style.display = 'flex';
        if (heroBanner) heroBanner.style.display = 'none';
      }
    } else {
      if (loginScreen) loginScreen.style.display = 'flex';
      if (appContainer) appContainer.style.display = 'none';
      if (userBadge) userBadge.style.display = 'none';
    }
  }

  login(role) {
    this.isLoggedIn = true;
    this.currentRole = role;
    sessionStorage.setItem('dukaan_logged_in', 'true');
    sessionStorage.setItem('dukaan_role', role);

    this.applyLoginState();

    const targetTab = role === 'kirana' ? 'dashboard' : 'wholesaler_dashboard';
    this.switchTab(targetTab);

    // Speak audio guidance immediately after user-initiated login gesture
    this.playLoginVoiceGuidance(role);

    const welcomeMsg = role === 'kirana'
      ? this.t('Jai Durga Kirana Store me aapka swagat hai!', 'जय दुर्गा किराना स्टोर में आपका स्वागत है!')
      : this.t('Sharma Traders Thok Mandi me aapka swagat hai!', 'शर्मा ट्रेडर्स थोक मंडी में आपका स्वागत है!');
    this.showToast(welcomeMsg);
  }

  logout() {
    this.isLoggedIn = false;
    document.body.classList.remove('logged-in');
    sessionStorage.removeItem('dukaan_logged_in');
    
    if (this.voiceEngine) {
      this.voiceEngine.stopListening();
      this.voiceEngine.stopSpeaking();
    }
    
    this.applyLoginState();
    this.showToast(this.t('Aap safalta-purvak logout ho gaye.', 'आप सफलतापूर्वक लॉगआउट हो गए।'));
  }

  switchLoginTab(role) {
    const tabKirana = document.getElementById('loginTabKirana');
    const tabWholesaler = document.getElementById('loginTabWholesaler');
    const formKirana = document.getElementById('kiranaLoginForm');
    const formWholesaler = document.getElementById('wholesalerLoginForm');

    if (role === 'kirana') {
      tabKirana?.classList.add('active');
      tabWholesaler?.classList.remove('active');
      if (formKirana) formKirana.style.display = 'block';
      if (formWholesaler) formWholesaler.style.display = 'none';
    } else {
      tabKirana?.classList.remove('active');
      tabWholesaler?.classList.add('active');
      if (formKirana) formKirana.style.display = 'none';
      if (formWholesaler) formWholesaler.style.display = 'block';
    }
  }

  playLoginVoiceGuidance(role) {
    let promptText = '';
    const isHi = this.currentLang === 'hindi';

    if (role === 'kirana') {
      promptText = isHi
        ? "नमस्ते! दुकानसाथी में आपका स्वागत है। आप किस सुविधा पर जाना चाहते हैं? जैसे: खाता बुक देखना है तो बोलें 'खाता बुक', नया सामान मंगाना है तो बोलें 'बुकिंग', या दुकान का स्टॉक देखना है तो बोलें 'स्टॉक'।"
        : "Namaste! DukaanSaathi me aapka swagat hai. Aap kis feature pe jana chahte hain? Jaise: Khata book ke liye bolein 'Khata book', naya samaan mangane ke liye bolein 'Booking', ya stock check karne ke liye bolein 'Stock'.";
      
      const promptEl = document.getElementById('voiceGuideSpokenText');
      if (promptEl) promptEl.textContent = `"${promptText}"`;
    } else {
      promptText = isHi
        ? "नमस्ते शर्मा जी! थोक डैशबोर्ड में आपका स्वागत है। नए ऑर्डर देखने के लिए बोलें 'नए ऑर्डर', या सामान का रेट देखने के लिए बोलें 'कैटलॉग'।"
        : "Namaste Sharma ji! Wholesale dashboard me aapka swagat hai. Naye order dekhne ke liye bolein 'Naye order', ya rate check karne ke liye bolein 'Catalogue'.";

      const promptEl = document.getElementById('wholesalerVoiceGuideText');
      if (promptEl) promptEl.textContent = `"${promptText}"`;
    }

    if (this.voiceEngine) {
      this.voiceEngine.speak(promptText, this.currentLang);
    }
  }

  navigateByVoicePill(tabId) {
    this.switchTab(tabId);
    
    let confirmMsg = '';
    const isHi = this.currentLang === 'hindi';
    if (tabId === 'passbook') confirmMsg = isHi ? "खाता बुक खोली जा रही है।" : "Khata book open ho rahi hai.";
    else if (tabId === 'wholesalers') confirmMsg = isHi ? "थोक सप्लायर लिस्ट खोली जा रही है।" : "Wholesale suppliers list open ho rahi hai.";
    else if (tabId === 'inventory') confirmMsg = isHi ? "दुकान का सामान और स्टॉक खोला जा रहा है।" : "Dukaan ka stock khola ja raha hai.";
    else if (tabId === 'orders') confirmMsg = isHi ? "आपके ऑर्डर्स की ट्रैकिंग स्थिति खोली जा रही है।" : "Aapke orders ki tracking status kholi ja rahi hai.";
    else if (tabId === 'incoming_orders') confirmMsg = isHi ? "दुकानदारों से आए नए ऑर्डर खोले जा रहे हैं।" : "Naye orders khole ja rahe hain.";
    else if (tabId === 'catalogue') confirmMsg = isHi ? "सामान का कैटलॉग व रेट लिस्ट खोली जा रही है।" : "Catalogue aur rate list open ho rahi hai.";
    else if (tabId === 'sales') confirmMsg = isHi ? "कुल बिक्री रिपोर्ट खोली जा रही है।" : "Bikri report open ho rahi hai.";

    if (confirmMsg && this.voiceEngine) {
      this.voiceEngine.speak(confirmMsg, this.currentLang);
    }
  }

  initVoice() {
    this.voiceEngine = new VoiceEngine({
      language: this.currentLang,
      onStateChange: (state, msg) => this.handleVoiceState(state, msg),
      onTranscript: (text, isFinal) => this.handleVoiceTranscript(text, isFinal),
      onCommandRecognized: (text) => this.handleVoiceCommand(text),
      onError: (errMsg) => this.handleVoiceError(errMsg)
    });
  }

  async checkDbStatus() {
    try {
      this.dbStatus = await API.getStatus();
      this.renderDbBadge();
    } catch (e) {
      console.warn("Could not fetch DB status:", e);
    }
  }

  renderDbBadge() {
    const badge = document.getElementById('dbStatusBadge');
    if (!badge || !this.dbStatus) return;

    if (this.dbStatus.connected && !this.dbStatus.is_demo_mode) {
      badge.className = 'db-status-badge live';
      badge.innerHTML = `<span class="status-indicator-dot"></span> Live MongoDB: ${this.dbStatus.db_name}`;
      badge.title = `Persisting to live MongoDB: ${this.dbStatus.db_name}`;
    } else {
      badge.className = 'db-status-badge demo';
      badge.innerHTML = `<span class="status-indicator-dot"></span> Demo Mode (Simulated DB)`;
      badge.title = this.dbStatus.message || "Running in mock demo mode";
    }
  }

  bindEvents() {
    // Role Switcher Buttons
    document.getElementById('roleBtnKirana')?.addEventListener('click', () => this.switchRole('kirana'));
    document.getElementById('roleBtnWholesaler')?.addEventListener('click', () => this.switchRole('wholesaler'));

    // Language Toggle
    document.getElementById('langToggleBtn')?.addEventListener('click', () => this.toggleLanguage());

    // Navigation Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Supplier Type Filter Buttons
    document.querySelectorAll('.filter-type-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-type-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.selectedSupplierType = e.currentTarget.getAttribute('data-type') || 'all';
        this.loadWholesalers();
      });
    });

    // Category Filter Chips
    document.querySelectorAll('.category-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.selectedCategory = e.currentTarget.getAttribute('data-category') || 'all';
        this.loadWholesalers();
      });
    });

    // Wholesaler Search Input
    const searchInput = document.getElementById('wholesalerSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.wholesalersSearchQuery = e.target.value.trim();
        this.loadWholesalers();
      });
    }

    // Voice Mic Trigger Buttons
    document.getElementById('heroMicBtn')?.addEventListener('click', () => this.openVoiceModal(true));
    document.getElementById('floatingMicBtn')?.addEventListener('click', () => this.openVoiceModal(true));
    document.getElementById('voiceModalCloseBtn')?.addEventListener('click', () => this.closeVoiceModal());
    document.getElementById('voiceModalCancelBtn')?.addEventListener('click', () => this.closeVoiceModal());

    // Voice Modal Confirmation Action Button
    document.getElementById('voiceModalConfirmBtn')?.addEventListener('click', () => this.executeVoiceAction());

    // In-Modal Pulse Circle Click to Toggle Mic
    document.getElementById('voicePulseCircle')?.addEventListener('click', () => {
      if (this.voiceEngine.isListening) {
        this.voiceEngine.stopListening();
        this.handleVoiceState('idle', this.t('Mic band hai. Boliye dabakar chalu karein.', 'माइक बंद है। दोबारा बोलने के लिए क्लिक करें।'));
      } else {
        this.handleVoiceState('listening', this.t('Aapki aawaz sun rahe hain... boliye!', 'आपकी आवाज़ सुन रहे हैं... बोलिए!'));
        this.voiceEngine.startListening(this.currentLang);
      }
    });

    // In-Modal Voice Retry Button
    document.getElementById('btnVoiceModalRetry')?.addEventListener('click', () => {
      this.handleVoiceState('listening', this.t('Aapki aawaz sun rahe hain... boliye!', 'आपकी आवाज़ सुन रहे हैं... बोलिए!'));
      this.voiceEngine.startListening(this.currentLang);
    });

    // In-Modal Text Fallback Form
    document.getElementById('formVoiceModalText')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('voiceModalTextInput');
      const val = input ? input.value.trim() : '';
      if (val) {
        input.value = '';
        this.voiceEngine.simulateCommand(val);
      }
    });

    // In-Modal Quick Chips
    document.querySelectorAll('.modal-quick-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.getAttribute('data-cmd');
        if (cmd) {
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

    // Wholesaler Add Product Modal
    document.getElementById('btnAddCatalogProduct')?.addEventListener('click', () => {
      document.getElementById('addProductModal')?.classList.add('active');
    });

    document.getElementById('formAddProduct')?.addEventListener('submit', (e) => this.handleAddProduct(e));

    // Reset Demo Data Button
    document.getElementById('btnResetDemoData')?.addEventListener('click', () => this.resetData());

    // DB Status Click (Information Modal)
    document.getElementById('dbStatusBadge')?.addEventListener('click', () => this.showDbInfo());

    // Login Role Tabs
    document.getElementById('loginTabKirana')?.addEventListener('click', () => this.switchLoginTab('kirana'));
    document.getElementById('loginTabWholesaler')?.addEventListener('click', () => this.switchLoginTab('wholesaler'));

    // Logout Button
    document.getElementById('btnLogout')?.addEventListener('click', () => this.logout());

    // Replay Voice Guidance
    document.getElementById('btnReplayVoiceGuide')?.addEventListener('click', () => this.playLoginVoiceGuidance('kirana'));
    document.getElementById('btnReplayWholesalerVoiceGuide')?.addEventListener('click', () => this.playLoginVoiceGuidance('wholesaler'));
  }

  switchRole(role) {
    if (this.currentRole === role) return;
    this.currentRole = role;
    sessionStorage.setItem('dukaan_role', role);

    // Update UI active buttons
    document.getElementById('roleBtnKirana')?.classList.toggle('active', role === 'kirana');
    document.getElementById('roleBtnWholesaler')?.classList.toggle('active', role === 'wholesaler');
    
    const userText = document.getElementById('loggedInUserText');
    if (userText) {
      userText.textContent = role === 'kirana' 
        ? '🏪 जय दुर्गा किराना' 
        : '🚚 शर्मा ट्रेडर्स (सप्लायर)';
    }

    // Show/hide role-specific navigation tabs
    const kiranaTabs = document.getElementById('kiranaTabsNav');
    const wholesalerTabs = document.getElementById('wholesalerTabsNav');
    const wholesalerBanner = document.getElementById('wholesalerBanner');
    const heroBanner = document.getElementById('heroVoiceBanner');

    if (role === 'kirana') {
      if (kiranaTabs) kiranaTabs.style.display = 'flex';
      if (wholesalerTabs) wholesalerTabs.style.display = 'none';
      if (wholesalerBanner) wholesalerBanner.style.display = 'none';
      if (heroBanner) heroBanner.style.display = 'block';
      this.switchTab('dashboard');
      this.showToast(this.t('Kirana role active: Search wholesalers, book orders & check khata.', 'किराना रोल सक्रिय: थोक विक्रेता खोजें, ऑर्डर करें और खाता देखें।'));
      this.playLoginVoiceGuidance('kirana');
    } else {
      if (kiranaTabs) kiranaTabs.style.display = 'none';
      if (wholesalerTabs) wholesalerTabs.style.display = 'flex';
      if (wholesalerBanner) wholesalerBanner.style.display = 'flex';
      if (heroBanner) heroBanner.style.display = 'none';
      this.switchTab('wholesaler_dashboard');
      this.showToast(this.t('Wholesaler role active (Sharma Traders): Manage incoming orders & catalogue.', 'थोक विक्रेता रोल सक्रिय (शर्मा ट्रेडर्स): आने वाले ऑर्डर और कैटलॉग मैनेज करें।'));
      this.playLoginVoiceGuidance('wholesaler');
    }

    this.renderSampleChips();
  }

  toggleLanguage() {
    this.currentLang = this.currentLang === 'hinglish' ? 'english' : 'hinglish';
    const btn = document.getElementById('langToggleBtn');
    if (btn) {
      btn.innerHTML = this.currentLang === 'hinglish' 
        ? '<span>🌐</span> Hinglish <span style="opacity:0.6">| English</span>'
        : '<span>🌐</span> English <span style="opacity:0.6">| Hinglish</span>';
    }
    this.voiceEngine.setLanguage(this.currentLang);
    this.renderSampleChips();
    this.updateStaticTranslations();
    this.loadCurrentTab();
  }

  t(hinglishText, hindiText) {
    return this.currentLang === 'hindi' ? hindiText : hinglishText;
  }

  updateStaticTranslations() {
    const isHi = this.currentLang === 'hindi';
    
    // Hero title
    const heroTitle = document.getElementById('heroTitle');
    if (heroTitle) {
      heroTitle.textContent = isHi 
        ? 'बोलकर किराना दुकान चलाएं और थोक ऑर्डर बुक करें' 
        : 'Bolkar Dukaan Chalayein aur Wholesale Order Book Karein';
    }
    
    const heroDesc = document.getElementById('heroDesc');
    if (heroDesc) {
      heroDesc.textContent = isHi
        ? 'आस-पास के थोक विक्रेता खोजें, चक्की आटा मंगाएं, इन्वेंटरी स्टॉक और एक्सपायरी जांचें, और ग्राहकों का उधार खाता संभालें।'
        : 'Paas ke wholesalers dhoondhein, chakki atta mangayein, stock aur expiry check karein, aur customer udhaar manage karein.';
    }

    const heroMicText = document.getElementById('heroMicText');
    if (heroMicText) {
      heroMicText.textContent = isHi ? 'बोल कर ऑर्डर करें' : 'Bol Kar Order Karein';
    }
  }

  switchTab(tabId) {
    this.currentTab = tabId;

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active-panel', panel.id === `tab_${tabId}`);
    });

    this.loadCurrentTab();
  }

  async loadCurrentTab() {
    if (this.currentRole === 'kirana') {
      if (this.currentTab === 'dashboard') await this.loadDashboardData();
      else if (this.currentTab === 'wholesalers') await this.loadWholesalers();
      else if (this.currentTab === 'orders') await this.loadKiranaOrders();
      else if (this.currentTab === 'inventory') await this.loadInventory();
      else if (this.currentTab === 'passbook') await this.loadPassbook();
    } else {
      if (this.currentTab === 'wholesaler_dashboard') await this.loadWholesalerDashboardData();
      else if (this.currentTab === 'incoming_orders') await this.loadWholesalerOrders();
      else if (this.currentTab === 'catalogue') await this.loadWholesalerCatalogue();
      else if (this.currentTab === 'sales') await this.loadWholesalerSales();
    }
  }

  async loadDashboardData() {
    try {
      const [inventory, passbook, orders, wholesalers] = await Promise.all([
        API.getInventory(),
        API.getPassbook(),
        API.getOrders(),
        API.getWholesalers()
      ]);

      const wEl = document.getElementById('dashWholesalerCount');
      if (wEl) wEl.textContent = wholesalers.length || 4;

      const totalUdhaar = passbook.reduce((sum, c) => sum + (c.udhaar_balance || 0), 0);
      const uEl = document.getElementById('dashUdhaarBalance');
      if (uEl) uEl.textContent = `₹${totalUdhaar.toLocaleString('en-IN')}`;

      const lowStockItems = inventory.filter(i => (i.current_stock || 0) <= (i.low_stock_threshold || 10));
      const lsEl = document.getElementById('dashLowStockCount');
      if (lsEl) lsEl.textContent = lowStockItems.length || 0;

      const oEl = document.getElementById('dashActiveOrdersCount');
      if (oEl) oEl.textContent = orders.length || 0;
    } catch (e) {
      console.warn("Could not load dashboard data:", e);
    }
  }

  async loadWholesalerDashboardData() {
    try {
      const [orders, products] = await Promise.all([
        API.getOrders(this.activeWholesalerId),
        API.getWholesalerProducts(this.activeWholesalerId)
      ]);

      const pendingOrders = orders.filter(o => o.status === 'placed');
      const poEl = document.getElementById('dashWholesalePendingOrders');
      if (poEl) poEl.textContent = `${orders.length} (${pendingOrders.length} ${this.t('Pending', 'पेंडिंग')})`;

      const pEl = document.getElementById('dashWholesaleCatalogCount');
      if (pEl) pEl.textContent = products.length || 0;

      const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
      const revEl = document.getElementById('dashWholesaleRevenue');
      if (revEl) revEl.textContent = `₹${totalRevenue.toLocaleString('en-IN')}`;
    } catch (e) {
      console.warn("Could not load wholesaler dashboard data:", e);
    }
  }

  // ================= VOICE MODAL & INTERACTIONS =================
  openVoiceModal(startMic = false) {
    const modal = document.getElementById('voiceModalOverlay');
    if (!modal) return;
    modal.classList.add('active');

    this.resetVoiceModalUI();

    if (startMic) {
      this.voiceEngine.startListening(this.currentLang);
    }
  }

  closeVoiceModal() {
    const modal = document.getElementById('voiceModalOverlay');
    if (modal) modal.classList.remove('active');
    this.voiceEngine.stopListening();
    this.voiceEngine.stopSpeaking();
    this.activeVoicePayload = null;
  }

  resetVoiceModalUI() {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');

    if (statusText) statusText.textContent = this.t('Aapki aawaz sun rahe hain...', 'आपकी आवाज़ सुन रहे हैं...');
    if (pulseCircle) pulseCircle.className = 'pulse-circle listening';
    if (transcriptBox) transcriptBox.textContent = this.t('Boliye: "Mere paas ke atta wholesalers dikhao"...', 'बोलिए: "मेरे पास के आटा थोक विक्रेता दिखाओ"...');
    if (actionCard) actionCard.style.display = 'none';
    if (spokenReplyBox) spokenReplyBox.style.display = 'none';
    if (confirmBtn) confirmBtn.style.display = 'none';
  }

  handleVoiceState(state, message) {
    const statusText = document.getElementById('voiceModalStatus');
    const pulseCircle = document.getElementById('voicePulseCircle');

    if (statusText) statusText.textContent = message;

    if (pulseCircle) {
      if (state === 'listening') {
        pulseCircle.className = 'pulse-circle listening';
      } else {
        pulseCircle.className = 'pulse-circle';
      }
    }
  }

  handleVoiceTranscript(text, isFinal) {
    const transcriptBox = document.getElementById('voiceTranscriptBox');
    if (transcriptBox) {
      transcriptBox.textContent = text || '...';
      transcriptBox.style.color = isFinal ? '#081849' : '#5F3475';
    }
  }

  async handleVoiceCommand(transcript) {
    try {
      this.handleVoiceState('processing', this.t('Aapka command samajh rahe hain...', 'आपका निर्देश समझ रहे हैं...'));
      
      const parsed = await API.processVoice(transcript, this.currentLang);
      this.displayVoiceResult(parsed);
    } catch (err) {
      this.handleVoiceError(this.t('Server se sampark nahi ho saka.', 'सर्वर से संपर्क नहीं हो सका।'));
    }
  }

  displayVoiceResult(parsed) {
    const pulseCircle = document.getElementById('voicePulseCircle');
    const actionCard = document.getElementById('voiceActionCard');
    const spokenReplyBox = document.getElementById('voiceSpokenReplyBox');
    const spokenReplyText = document.getElementById('voiceSpokenReplyText');
    const confirmBtn = document.getElementById('voiceModalConfirmBtn');
    const statusText = document.getElementById('voiceModalStatus');

    if (pulseCircle) pulseCircle.className = 'pulse-circle';
    if (statusText) statusText.textContent = this.t('Aadesh samajh liya gaya!', 'निर्देश समझ लिया गया!');

    // Show spoken reply
    const reply = this.currentLang === 'hindi' ? parsed.reply_hindi : parsed.reply_hinglish;
    if (spokenReplyBox && spokenReplyText) {
      spokenReplyText.textContent = reply;
      spokenReplyBox.style.display = 'flex';
    }

    // Play TTS
    this.voiceEngine.speak(reply, this.currentLang);

    // If confirmation is required (Orders, Payments)
    if (parsed.requires_confirmation) {
      this.activeVoicePayload = parsed;
      if (actionCard) {
        actionCard.style.display = 'block';
        const summary = this.currentLang === 'hindi' ? parsed.interpreted_summary_hindi : parsed.interpreted_summary_hinglish;
        document.getElementById('actionCardTitle').textContent = summary;
        
        let detailsHtml = '';
        if (parsed.intent === 'draft_order') {
          const p = parsed.parameters;
          const isHi = this.currentLang === 'hindi';
          const wholesalers = [
            { id: 'wholesaler_sharma', name: 'Sharma Traders (1.4 km)', name_hindi: 'शर्मा ट्रेडर्स (1.4 किमी)' },
            { id: 'wholesaler_gupta', name: 'Gupta Kirana Wholesale (2.1 km)', name_hindi: 'गुप्ता किराना होलसेल (2.1 किमी)' },
            { id: 'wholesaler_bharat', name: 'Bharat Provisions & Oils (2.8 km)', name_hindi: 'भारत प्रोविजन्स एंड ऑयल्स (2.8 किमी)' },
            { id: 'wholesaler_laxmi', name: 'Laxmi FMCG Distributors (3.4 km)', name_hindi: 'लक्ष्मी एफएमसीजी डिस्ट्रीब्यूटर्स (3.4 किमी)' }
          ];
          const wOptions = wholesalers.map(w => 
            `<option value="${w.id}" ${w.id === p.wholesaler_id ? 'selected' : ''}>${isHi ? w.name_hindi : w.name}</option>`
          ).join('');

          detailsHtml = `
            <div class="action-details-row" style="align-items:center; margin-bottom:8px;">
              <span>${this.t('Wholesaler', 'थोक सप्लायर चुने')}:</span> 
              <select id="voiceWholesalerSelect" class="form-control" style="width:auto; max-width:230px; font-weight:700; padding:4px 8px; font-size:0.88rem;">
                ${wOptions}
              </select>
            </div>
            <div class="action-details-row" style="margin-bottom:8px;">
              <span>${this.t('Product', 'सामान')}:</span> 
              <strong id="voiceConfirmProdName">${isHi ? (p.product_name_hindi || p.product_name) : p.product_name}</strong>
            </div>
            <div class="action-details-row" style="align-items:center; margin-bottom:8px;">
              <span>${this.t('Quantity', 'मात्रा')}:</span> 
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="number" id="voiceConfirmQty" value="${p.quantity}" min="1" class="form-control" style="width:75px; padding:4px 6px; font-weight:700;">
                <span>${isHi ? (p.unit_hindi || p.unit) : p.unit}</span>
              </div>
            </div>
            <div class="action-details-row" style="margin-bottom:8px;">
              <span>${this.t('Estimated Total', 'कुल अनुमान')}:</span> 
              <strong id="voiceConfirmTotal" style="color:var(--forest-green); font-size:1.15rem;">₹${p.total_amount}</strong>
            </div>
          `;
          confirmBtn.textContent = this.t('Haan, Order Book Karo', 'हाँ, पक्का करो (Confirm Order)');
        } else if (parsed.intent === 'record_payment') {
          const p = parsed.parameters;
          detailsHtml = `
            <div class="action-details-row"><span>${this.t('Customer', 'ग्राहक')}:</span> <strong>${p.customer_name}</strong></div>
            <div class="action-details-row" style="align-items:center;">
              <span>${this.t('Amount Paid', 'जमा राशि')}:</span> 
              <div style="display:flex; align-items:center; gap:4px;">
                <span>₹</span>
                <input type="number" id="voiceConfirmPayAmount" value="${p.amount_paid}" min="1" class="form-control" style="width:90px; padding:4px 6px; font-weight:700;">
              </div>
            </div>
            <div class="action-details-row"><span>${this.t('Remaining Balance', 'शेष उधार')}:</span> <strong id="voiceConfirmRemainingBal">₹${p.remaining_balance}</strong></div>
          `;
          confirmBtn.textContent = this.t('Haan, Payment Jama Karo', 'हाँ, जमा दर्ज करो');
        }
        document.getElementById('actionCardDetails').innerHTML = detailsHtml;

        // Dynamic change handler for quantity & wholesaler
        const qtyInput = document.getElementById('voiceConfirmQty');
        const wSelect = document.getElementById('voiceWholesalerSelect');
        const totalDisplay = document.getElementById('voiceConfirmTotal');

        const updateDynamicOrder = () => {
          if (qtyInput && totalDisplay && this.activeVoicePayload && this.activeVoicePayload.action_payload.items) {
            const qty = parseInt(qtyInput.value) || 1;
            const unitPrice = this.activeVoicePayload.action_payload.items[0].unit_price || 380;
            const newTotal = qty * unitPrice;
            totalDisplay.textContent = `₹${newTotal}`;
            this.activeVoicePayload.action_payload.items[0].quantity = qty;
            this.activeVoicePayload.action_payload.items[0].total_price = newTotal;
            this.activeVoicePayload.action_payload.subtotal = newTotal;
            this.activeVoicePayload.action_payload.total_amount = newTotal;
          }
        };

        qtyInput?.addEventListener('input', updateDynamicOrder);
        wSelect?.addEventListener('change', () => {
          if (wSelect && this.activeVoicePayload && this.activeVoicePayload.action_payload) {
            this.activeVoicePayload.action_payload.wholesaler_id = wSelect.value;
            this.activeVoicePayload.action_payload.wholesaler_name = wSelect.options[wSelect.selectedIndex].text.split('(')[0].trim();
          }
        });
      }
      if (confirmBtn) confirmBtn.style.display = 'inline-flex';
    } else {
      // Non-confirmation navigation action: Switch to relevant tab immediately
      if (parsed.target_tab) {
        this.switchTab(parsed.target_tab);
        this.showToast(this.t(parsed.interpreted_summary_hinglish, parsed.interpreted_summary_hindi));
        setTimeout(() => {
          this.closeVoiceModal();
        }, 800);
      }
    }
  }

  async executeVoiceAction() {
    if (!this.activeVoicePayload) return;
    const { intent, action_payload } = this.activeVoicePayload;

    try {
      if (intent === 'draft_order') {
        const wSelect = document.getElementById('voiceWholesalerSelect');
        const qtyInput = document.getElementById('voiceConfirmQty');
        if (wSelect) {
          action_payload.wholesaler_id = wSelect.value;
          action_payload.wholesaler_name = wSelect.options[wSelect.selectedIndex].text.split('(')[0].trim();
        }
        if (qtyInput && action_payload.items && action_payload.items.length) {
          const qty = parseInt(qtyInput.value) || 1;
          action_payload.items[0].quantity = qty;
          const unitPrice = action_payload.items[0].unit_price || 380;
          action_payload.items[0].total_price = qty * unitPrice;
          action_payload.subtotal = qty * unitPrice;
          action_payload.total_amount = qty * unitPrice;
        }

        const res = await API.createOrder(action_payload);
        if (res.success) {
          this.showToast(this.t(`Order ${res.order.id} safalta-purvak place ho gaya!`, `ऑर्डर ${res.order.id} सफलतापूर्वक दर्ज हुआ!`));
          this.closeVoiceModal();
          this.switchTab('orders');
        } else {
          alert(res.error || "Order placing failed");
        }
      } else if (intent === 'record_payment') {
        const payInput = document.getElementById('voiceConfirmPayAmount');
        const amt = payInput ? parseFloat(payInput.value) : action_payload.amount;
        const res = await API.recordPayment(action_payload.customer_id, amt, action_payload.note);
        if (res.success) {
          this.showToast(this.t(`Payment ₹${amt} jama ho gaya. Naya balance: ₹${res.customer.udhaar_balance}`, `भुगतान ₹${amt} दर्ज हुआ। नया बकाया: ₹${res.customer.udhaar_balance}`));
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

  // ================= SAMPLE VOICE COMMAND CHIPS =================
  renderSampleChips() {
    const container = document.getElementById('sampleChipsCarousel');
    if (!container) return;

    const isHi = this.currentLang === 'hindi';

    const chips = [
      {
        text: isHi ? "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो" : "Haldiram se 2 dibbe rasgulla book karo",
        icon: "🍬",
        badge: "Express Hub"
      },
      {
        text: isHi ? "बीकानेरवाला से 5 पैकेट रतलामी सेव मंगाओ" : "Bikanervala se 5 packet ratlami sev mangao",
        icon: "🥨",
        badge: "Express Hub"
      },
      {
        text: isHi ? "एवरेस्ट मसाला से 10 पैकेट हल्दी बुक करो" : "Everest Masale se 10 packet haldi book karo",
        icon: "🌶️",
        badge: "Spices"
      },
      {
        text: isHi ? "डेयरीफ्रेश से 3 टिन देसी घी मंगाओ" : "DairyFresh se 3 tin desi ghee mangao",
        icon: "🛢️",
        badge: "Dairy Express"
      },
      {
        text: isHi ? "मेरे पास के आटा थोक विक्रेता दिखाओ" : "Mere paas ke atta wholesalers dikhao",
        icon: "🔍",
        badge: "Main Flow (Step 1)"
      },
      {
        text: isHi ? "शर्मा ट्रेडर्स से 5 बोरी आटा बुक करो" : "Sharma Traders se 5 bag atta book karo",
        icon: "📦",
        badge: "Main Flow (Step 2)"
      },
      {
        text: isHi ? "चीनी के कितने पैकेट बचे हैं?" : "Cheeni ke kitne packet bache hain?",
        icon: "📊",
        badge: "Stock Check"
      },
      {
        text: isHi ? "चीनी के 10 पैकेट मंगाओ" : "Cheeni ke 10 packet mangao",
        icon: "🛒",
        badge: "Quick Order"
      },
      {
        text: isHi ? "कौनसे प्रोडक्ट्स अगले महीने एक्सपायर होंगे?" : "Kaunse products agle mahine expire honge?",
        icon: "⏳",
        badge: "Expiry Tracker"
      },
      {
        text: isHi ? "रमेश ने क्या उधार लिया था?" : "Ramesh ne kya udhaar liya tha?",
        icon: "📖",
        badge: "Khata Check"
      },
      {
        text: isHi ? "रमेश ने 500 रुपये लौटा दिए" : "Ramesh ne 500 rupaye lauta diye",
        icon: "💰",
        badge: "Payment"
      },
      {
        text: isHi ? "सुरेश को सामान लौटाने का रिमाइंडर दिखाओ" : "Suresh ko samaan lautane ka reminder dikhao",
        icon: "💬",
        badge: "WhatsApp"
      }
    ];

    container.innerHTML = chips.map(c => `
      <button class="sample-chip" data-cmd="${c.text}" title="${c.badge}">
        <span>${c.icon}</span>
        <strong>"${c.text}"</strong>
      </button>
    `).join('');

    container.querySelectorAll('.sample-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.getAttribute('data-cmd');
        this.openVoiceModal(false);
        this.voiceEngine.simulateCommand(cmd);
      });
    });
  }

  // ================= KIRANA: WHOLESALERS LIST =================
  async loadWholesalers() {
    const listContainer = document.getElementById('wholesalersGrid');
    if (!listContainer) return;

    listContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 30px; color:var(--papaya-whip);">लोड हो रहा है...</div>`;
    
    try {
      const data = await API.getWholesalers(this.wholesalersSearchQuery, this.selectedSupplierType);
      let wholesalers = data.wholesalers || [];

      // Category filter (if selected)
      if (this.selectedCategory && this.selectedCategory !== 'all') {
        const cat = this.selectedCategory.toLowerCase();
        wholesalers = wholesalers.filter(w => {
          const cats = (w.categories || []).map(c => c.toLowerCase());
          const name = (w.name + ' ' + (w.name_hindi || '') + ' ' + (w.name_hinglish || '')).toLowerCase();
          return cats.some(c => c.includes(cat)) || name.includes(cat);
        });
      }

      if (!wholesalers.length) {
        listContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color:var(--text-muted); padding:30px;">कोई सप्लायर नहीं मिला। अन्य श्रेणी चुनें।</div>`;
        return;
      }

      const isHi = this.currentLang === 'hindi';

      listContainer.innerHTML = wholesalers.map(w => {
        const name = isHi ? w.name_hindi : w.name_hinglish;
        const loc = isHi ? w.location_hindi : w.location_hinglish;
        const delivery = isHi ? w.delivery_estimate_hindi : w.delivery_estimate_hinglish;
        const desc = isHi ? w.description_hindi : w.description_hinglish;
        const isExpress = w.supplier_type === 'express_delivery';
        const badgeText = isExpress ? (w.delivery_type_badge || '⚡ एक्सप्रेस (40 मिनट)') : `★ ${w.rating} (${w.badge || 'Verified Mandi'})`;
        const categories = (isHi ? w.categories_hindi : w.categories_hinglish) || w.categories || [];
        const catPills = categories.map(c => `<span class="cat-pill-tiny">${c}</span>`).join(' ');

        // Contextual quick sample command
        let sampleCmd = '';
        if (w.id === 'supplier_haldiram') {
          sampleCmd = isHi ? "हल्दीराम से 2 डिब्बे रसगुल्ला बुक करो" : "Haldiram se 2 dibbe rasgulla book karo";
        } else if (w.id === 'supplier_bikanervala') {
          sampleCmd = isHi ? "बीकानेरवाला से 5 पैकेट रतलामी सेव मंगाओ" : "Bikanervala se 5 packet ratlami sev mangao";
        } else if (w.id === 'supplier_everest') {
          sampleCmd = isHi ? "एवरेस्ट मसाला से 10 पैकेट हल्दी बुक करो" : "Everest Masale se 10 packet haldi book karo";
        } else if (w.id === 'supplier_dairyfresh') {
          sampleCmd = isHi ? "डेयरीफ्रेश से 3 टिन देसी घी मंगाओ" : "DairyFresh se 3 tin desi ghee mangao";
        } else if (w.id === 'supplier_kisan_mandi') {
          sampleCmd = isHi ? "किसान मंडी से 2 बोरी आलू मंगाओ" : "Kisan Mandi se 2 bori aloo mangao";
        } else if (w.id === 'supplier_royal_rice') {
          sampleCmd = isHi ? "रॉयल राइस मिल से 4 बोरी बासमती चावल बुक करो" : "Royal Rice se 4 bori basmati chawal book karo";
        } else {
          sampleCmd = isHi ? `${w.name} से 5 बोरी आटा बुक करो` : `${w.name} se 5 bag atta book karo`;
        }

        return `
          <div class="card wholesaler-card ${isExpress ? 'express-hub' : ''}" data-id="${w.id}">
            <div class="wholesaler-card-header">
              <div>
                <h3 class="wholesaler-name">${name}</h3>
                <div class="wholesaler-location">📍 ${loc} (${w.distance_km} km)</div>
              </div>
              <span class="badge-tag ${isExpress ? 'express' : ''}">${badgeText}</span>
            </div>

            <div class="wholesaler-metrics">
              <div class="metric-item">
                <div class="metric-val">${w.distance_km} km</div>
                <div class="metric-lbl">${this.t('Distance', 'दूरी')}</div>
              </div>
              <div class="metric-item">
                <div class="metric-val">₹${w.min_order_value}</div>
                <div class="metric-lbl">${this.t('Min Order', 'न्यूनतम')}</div>
              </div>
              <div class="metric-item">
                <div class="metric-val" style="font-size:0.8rem">${delivery}</div>
                <div class="metric-lbl">${this.t('Delivery', 'डिलीवरी')}</div>
              </div>
            </div>

            <div class="wholesaler-categories-pills">
              ${catPills}
            </div>

            <p style="font-size: 0.85rem; color: #CBD5E1; margin-bottom: 14px;">${desc}</p>

            <div style="margin-top: auto; display: flex; gap: 8px;">
              <button class="btn btn-action-orange btn-sm btn-quick-order" style="flex:1" data-id="${w.id}" data-name="${w.name}" data-cmd="${sampleCmd}">
                🎤 ${this.t('Voice Book Order', 'बोलकर ऑर्डर बुक करें')}
              </button>
              <button class="btn btn-secondary btn-sm btn-view-catalog" data-id="${w.id}">
                ${this.t('View Catalog', 'कैटलॉग देखें (40+ सामान)')}
              </button>
            </div>
          </div>
        `;
      }).join('');

      // Attach button clicks
      listContainer.querySelectorAll('.btn-quick-order').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const sampleCmd = e.currentTarget.getAttribute('data-cmd');
          this.openVoiceModal(false);
          this.voiceEngine.simulateCommand(sampleCmd);
        });
      });

      listContainer.querySelectorAll('.btn-view-catalog').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const wId = e.currentTarget.getAttribute('data-id');
          this.showWholesalerCatalogModal(wId);
        });
      });

    } catch (e) {
      listContainer.innerHTML = `<div style="grid-column: 1/-1; color: var(--danger);">Failed to load wholesalers: ${e.message}</div>`;
    }
  }

  async showWholesalerCatalogModal(wholesalerId) {
    try {
      const data = await API.getWholesalerDetail(wholesalerId);
      const w = data.wholesaler;
      const products = data.products || [];

      const modalTitle = document.getElementById('catalogModalTitle');
      const modalBody = document.getElementById('catalogModalBody');

      if (modalTitle) modalTitle.textContent = `${this.currentLang === 'hindi' ? w.name_hindi : w.name} - ${this.t('Catalogue', 'कैटलॉग (40+ सामान)')}`;

      if (modalBody) {
        modalBody.innerHTML = products.map(p => {
          const pName = this.currentLang === 'hindi' ? p.name_hindi : p.name_hinglish;
          const pUnit = this.currentLang === 'hindi' ? p.unit_hindi : p.unit_hinglish;
          return `
            <div class="product-snippet-row" style="margin-bottom: 8px;">
              <img src="${p.image_url || '/static/images/products/atta.svg'}" class="prod-thumb" alt="${pName}">
              <div class="prod-info">
                <div class="prod-title">${pName}</div>
                <div class="prod-unit-price">₹${p.price_per_unit} / ${pUnit} <span style="font-size:0.75rem; text-decoration: line-through; color:#94A3B8">MRP ₹${p.mrp}</span></div>
                <div class="prod-stock-badge">${this.t('Min Order', 'न्यूनतम')}: ${p.min_order_qty} ${pUnit} | ${this.t('Stock', 'स्टॉक')}: ${p.stock_available}</div>
              </div>
              <button class="btn btn-action-orange btn-sm btn-order-single-prod" 
                data-wid="${w.id}" data-wname="${w.name}" data-pid="${p.id}" data-pname="${p.name_hinglish}" data-pname-hi="${p.name_hindi}" data-moq="${p.min_order_qty}">
                ${this.t('Order', 'ऑर्डर')}
              </button>
            </div>
          `;
        }).join('');

        modalBody.querySelectorAll('.btn-order-single-prod').forEach(b => {
          b.addEventListener('click', (e) => {
            const wName = e.currentTarget.getAttribute('data-wname');
            const moq = e.currentTarget.getAttribute('data-moq');
            const pNameHi = e.currentTarget.getAttribute('data-pname-hi') || e.currentTarget.getAttribute('data-pname');
            const pNameEn = e.currentTarget.getAttribute('data-pname');
            const sampleCmd = this.currentLang === 'hindi'
              ? `${wName} से ${moq} ${pNameHi} बुक करो`
              : `${wName} se ${moq} ${pNameEn} book karo`;
            document.getElementById('catalogModal')?.classList.remove('active');
            this.openVoiceModal(false);
            this.voiceEngine.simulateCommand(sampleCmd);
          });
        });
      }

      document.getElementById('catalogModal')?.classList.add('active');
    } catch (e) {
      alert("Error loading catalog: " + e.message);
    }
  }

  // ================= KIRANA: ORDERS & TRACKING =================
  async loadKiranaOrders() {
    const container = document.getElementById('kiranaOrdersList');
    if (!container) return;

    container.innerHTML = `<div style="text-align: center; padding: 20px;">Loading your orders...</div>`;

    try {
      const data = await API.getOrders();
      const orders = data.orders || [];

      if (!orders.length) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px; background:#132235; border-radius:14px; border:1px solid #254467; color:#E8F4FA;">
            <h3 style="color:#BEE9E8;">${this.t('No orders yet', 'अभी तक कोई ऑर्डर नहीं है')}</h3>
            <p style="color:#8FB7D2; margin: 10px 0 16px;">${this.t('Speak: "Sharma Traders se 5 bag atta book karo" to place your first wholesale order.', 'अपना पहला थोक ऑर्डर बुक करने के लिए बोलें: "शर्मा ट्रेडर्स से 5 बोरी आटा बुक करो"')}</p>
            <button class="btn btn-action-orange" onclick="document.getElementById('heroMicBtn').click()">
              🎤 ${this.t('Book by Voice', 'बोलकर ऑर्डर करें')}
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = orders.map(o => {
        const wName = this.currentLang === 'hindi' ? (o.wholesaler_name_hindi || o.wholesaler_name) : o.wholesaler_name;
        const estDelivery = this.currentLang === 'hindi' ? (o.estimated_delivery_hindi || o.estimated_delivery) : o.estimated_delivery;
        const statusClass = `status-${o.status}`;
        const statusLabel = this.getStatusDisplay(o.status);

        return `
          <div class="order-card" id="order_${o.id}">
            <div class="order-header">
              <div>
                <span class="order-id">${o.id}</span>
                <div class="order-date">${new Date(o.created_at).toLocaleString()} • ${o.created_via === 'voice' ? '🎤 Voice Order' : 'Manual'}</div>
              </div>
              <span class="status-badge ${statusClass}">
                <span class="status-indicator-dot"></span> ${statusLabel}
              </span>
            </div>

            <div style="font-size: 0.95rem; font-weight: 700; color: var(--primary-blue);">
              🏪 ${this.t('Wholesaler', 'थोक विक्रेता')}: ${wName}
            </div>

            <div class="order-items-list">
              ${o.items.map(i => {
                const iName = this.currentLang === 'hindi' ? i.name_hindi : i.name_hinglish;
                const iUnit = this.currentLang === 'hindi' ? i.unit_hindi : i.unit_hinglish;
                return `
                  <div class="order-item-row">
                    <span>${i.quantity} x ${iName} (${iUnit})</span>
                    <strong>₹${i.total_price}</strong>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="order-footer">
              <div style="font-size: 0.85rem; color:#64748B;">
                🚚 ${this.t('Est. Delivery', 'अनुमानित डिलीवरी')}: <strong>${estDelivery}</strong>
              </div>
              <div class="order-total-amount">
                ${this.t('Total', 'कुल')}: ₹${o.total_amount}
              </div>
            </div>

            <!-- Status Timeline -->
            <div style="background-color: #F8FAFC; padding: 8px 12px; border-radius: 6px; font-size: 0.78rem; color:#475569;">
              <strong>${this.t('Latest Update', 'ताज़ा अपडेट')}:</strong> 
              ${o.status_history && o.status_history.length ? (this.currentLang === 'hindi' ? o.status_history[o.status_history.length - 1].note_hindi : o.status_history[o.status_history.length - 1].note_hinglish) : 'Order recorded'}
            </div>
          </div>
        `;
      }).join('');

    } catch (e) {
      container.innerHTML = `<div style="color:red;">Error loading orders: ${e.message}</div>`;
    }
  }

  getStatusDisplay(status) {
    const isHi = this.currentLang === 'hindi';
    const map = {
      'pending': isHi ? 'स्वीकृति की प्रतीक्षा (Pending)' : 'Pending Acceptance',
      'accepted': isHi ? 'स्वीकार किया गया (Accepted)' : 'Accepted by Wholesaler',
      'out_for_delivery': isHi ? 'रास्ते में है (Out for Delivery)' : 'Out for Delivery',
      'delivered': isHi ? 'डिलीवर हो चुका (Delivered)' : 'Delivered',
      'rejected': isHi ? 'रद्द (Rejected)' : 'Rejected'
    };
    return map[status] || status;
  }

  // ================= KIRANA: SHOP INVENTORY & EXPIRY =================
  async loadInventory() {
    const tableBody = document.getElementById('inventoryTableBody');
    if (!tableBody) return;

    try {
      const data = await API.getInventory();
      const items = data.items || [];

      // Update summary cards
      document.getElementById('invTotalCount').textContent = items.length;
      document.getElementById('invLowStockCount').textContent = data.low_stock_count;
      document.getElementById('invExpiringCount').textContent = data.expiring_soon_count;

      tableBody.innerHTML = items.map(i => {
        const name = this.currentLang === 'hindi' ? i.name_hindi : i.name_hinglish;
        const unit = this.currentLang === 'hindi' ? i.unit_hindi : i.unit_hinglish;

        let statusBadges = '';
        if (i.is_low_stock) {
          statusBadges += `<span class="badge-low-stock">⚠️ ${this.t('Low Stock', 'कम स्टॉक')} (${i.current_stock}/${i.low_stock_threshold})</span> `;
        }
        if (i.is_expiring_soon) {
          statusBadges += `<span class="badge-expiring">⏳ ${this.t('Expiring Soon', 'जल्द एक्सपायर')} (${i.expiry_date})</span>`;
        }
        if (!statusBadges) {
          statusBadges = `<span style="color:#10B981; font-weight:600; font-size:0.8rem">✓ ${this.t('Optimal', 'पर्याप्त')}</span>`;
        }

        return `
          <tr>
            <td>
              <strong>${name}</strong>
              <div style="font-size:0.75rem; color:#64748B;">Supplier: ${i.supplier_wholesaler} • Batch: ${i.batch_no || 'NA'}</div>
            </td>
            <td>
              <strong>${i.current_stock}</strong> ${unit}
            </td>
            <td>₹${i.cost_price} / ₹${i.selling_price}</td>
            <td>${i.expiry_date}</td>
            <td>${statusBadges}</td>
            <td>
              <button class="btn btn-action-orange btn-sm btn-quick-reorder" 
                data-name="${name}" data-supplier="${i.supplier_wholesaler}" data-unit="${unit}">
                🛒 ${this.t('Reorder', 'मंगाएं')}
              </button>
            </td>
          </tr>
        `;
      }).join('');

      tableBody.querySelectorAll('.btn-quick-reorder').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const supplier = e.currentTarget.getAttribute('data-supplier');
          const sampleCmd = this.currentLang === 'hindi'
            ? `${supplier} से 5 पैकेट सामान मंगाओ`
            : `${supplier} se 5 packet mangao`;
          this.openVoiceModal(false);
          this.voiceEngine.simulateCommand(sampleCmd);
        });
      });

    } catch (e) {
      tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Error: ${e.message}</td></tr>`;
    }
  }

  // ================= KIRANA: CUSTOMER PASSBOOK & UDHAAR =================
  async loadPassbook() {
    const grid = document.getElementById('passbookGrid');
    if (!grid) return;

    try {
      const data = await API.getPassbook();
      const customers = data.customers || [];

      grid.innerHTML = customers.map(c => {
        const name = this.currentLang === 'hindi' ? c.customer_name_hindi : c.customer_name_hinglish;
        const isCleared = c.udhaar_balance === 0;

        return `
          <div class="customer-card" id="customer_${c.id}">
            <div class="customer-card-header">
              <div>
                <h4 class="customer-name">${name}</h4>
                <div class="customer-phone">📞 ${c.phone}</div>
              </div>
              <span class="badge-tag" style="${isCleared ? 'background:#ECFDF5; color:#065F46' : 'background:#FEF2F2; color:#991B1B'}">
                ${isCleared ? this.t('Cleared', 'चुकता') : this.t('Overdue', 'बाकी')}
              </span>
            </div>

            <div class="udhaar-amount-display ${isCleared ? 'cleared' : ''}">
              <span style="font-size:0.85rem; font-weight:700;">${this.t('Balance Udhaar', 'कुल बकाया उधार')}:</span>
              <span class="udhaar-amount-val ${isCleared ? 'cleared' : ''}">₹${c.udhaar_balance}</span>
            </div>

            <!-- Borrowed items & crates -->
            <div class="borrowed-items-box">
              <strong style="color:var(--forest-green-dark);">${this.t('Borrowed Goods & Crates', 'उधार सामान व खाली क्रेट (बोतलें/क्रेट)')}:</strong>
              <div style="margin-top: 4px;">
                ${c.borrowed_items && c.borrowed_items.length ? c.borrowed_items.map(bi => `
                  <div class="borrowed-item-badge">
                    ${bi.is_material_item ? '📦' : '🛍️'} 
                    ${this.currentLang === 'hindi' ? bi.item_hindi : bi.item_hinglish}
                  </div>
                `).join('') : `<span style="color:#64748B;">${this.t('No borrowed items', 'कोई सामान बकाया नहीं है')}</span>`}
              </div>
            </div>

            <!-- Card Actions -->
            <div class="customer-card-actions">
              <button class="btn btn-action-orange btn-sm btn-record-pay" data-id="${c.id}" data-name="${name}" style="flex:1">
                💰 ${this.t('Record Payment', 'पैसे जमा करें (Payment)')}
              </button>
              <button class="btn btn-primary btn-sm btn-whatsapp-remind" data-id="${c.id}" data-name="${name}">
                💬 ${this.t('WhatsApp Reminder', 'व्हाट्सएप तकादा')}
              </button>
            </div>
          </div>
        `;
      }).join('');

      // Bind events
      grid.querySelectorAll('.btn-record-pay').forEach(b => {
        b.addEventListener('click', (e) => {
          const cId = e.currentTarget.getAttribute('data-id');
          const cName = e.currentTarget.getAttribute('data-name');
          this.showPaymentModal(cId, cName);
        });
      });

      grid.querySelectorAll('.btn-whatsapp-remind').forEach(b => {
        b.addEventListener('click', (e) => {
          const cId = e.currentTarget.getAttribute('data-id');
          this.showWhatsAppReminderModal(cId);
        });
      });

    } catch (e) {
      grid.innerHTML = `<div style="color:red;">Error: ${e.message}</div>`;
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
        this.showToast(this.t(`Payment ₹${amt} jama ho gaya. Naya balance ₹${res.customer.udhaar_balance}`, `भुगतान ₹${amt} दर्ज हुआ। नया बकाया ₹${res.customer.udhaar_balance}`));
        await this.loadPassbook();
      }
    };
  }

  async showWhatsAppReminderModal(customerId) {
    try {
      const data = await API.getWhatsAppPreview(customerId);
      const modal = document.getElementById('whatsappModal');
      if (!modal) return;

      document.getElementById('waCustomerName').textContent = this.currentLang === 'hindi' ? (data.customer_name_hindi || data.customer_name) : data.customer_name;
      document.getElementById('waCustomerPhone').textContent = data.phone;
      
      const msg = this.currentLang === 'hindi' ? data.message_hindi : data.message_hinglish;
      const msgBox = document.getElementById('waMessagePreview');
      if (msgBox) msgBox.textContent = msg;

      document.getElementById('btnSendWhatsAppSimulated').onclick = () => {
        // Honest demo disclaimer & simulation
        modal.classList.remove('active');
        this.showToast(this.t('WhatsApp reminder confirmed and sent! (Simulated Web Action)', 'व्हाट्सएप रिमाइंडर की पुष्टि हुई और भेज दिया गया! (डेमो मोड)'));
        // Optionally open WhatsApp Web with encoded text
        const waUrl = `https://wa.me/${data.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(msg)}`;
        window.open(waUrl, '_blank');
      };

      modal.classList.add('active');
    } catch (e) {
      alert("Error loading reminder: " + e.message);
    }
  }

  // ================= WHOLESALER ROLE DASHBOARD =================
  async loadWholesalerOrders() {
    const container = document.getElementById('wholesalerIncomingOrdersList');
    if (!container) return;

    container.innerHTML = `<div style="text-align:center; padding:20px;">Loading incoming orders...</div>`;

    try {
      const data = await API.getOrders({ wholesaler_id: this.activeWholesalerId });
      const orders = data.orders || [];

      if (!orders.length) {
        container.innerHTML = `<div style="text-align:center; padding:40px;">No orders received yet for Sharma Traders.</div>`;
        return;
      }

      container.innerHTML = orders.map(o => {
        const isPending = o.status === 'pending';
        const isAccepted = o.status === 'accepted';
        const isOut = o.status === 'out_for_delivery';

        return `
          <div class="order-card" id="w_order_${o.id}">
            <div class="order-header">
              <div>
                <span class="order-id">${o.id}</span>
                <div class="order-date">From: <strong>${o.kirana_name}</strong> (${o.kirana_phone}) • ${new Date(o.created_at).toLocaleTimeString()}</div>
              </div>
              <span class="status-badge status-${o.status}">
                <span class="status-indicator-dot"></span> ${this.getStatusDisplay(o.status)}
              </span>
            </div>

            <div class="order-items-list">
              ${o.items.map(i => `
                <div class="order-item-row">
                  <span>${i.quantity} x ${i.name_hinglish} (${i.unit_hinglish})</span>
                  <strong>₹${i.total_price}</strong>
                </div>
              `).join('')}
            </div>

            <div class="order-footer">
              <div>
                <strong>${this.t('Total Revenue', 'कुल राशि')}: ₹${o.total_amount}</strong>
              </div>
              <div style="display: flex; gap: 8px;">
                ${isPending ? `
                  <button class="btn btn-success btn-sm btn-update-status" data-id="${o.id}" data-status="accepted">
                    ✓ ${this.t('Accept Order', 'स्वीकार करें')}
                  </button>
                  <button class="btn btn-danger btn-sm btn-update-status" data-id="${o.id}" data-status="rejected">
                    ✕ ${this.t('Reject', 'अस्वीकार करें')}
                  </button>
                ` : ''}

                ${isAccepted ? `
                  <button class="btn btn-magenta btn-sm btn-update-status" data-id="${o.id}" data-status="out_for_delivery">
                    🚚 ${this.t('Dispatch (Out for Delivery)', 'डिस्पैच करें (रास्ते में)')}
                  </button>
                ` : ''}

                ${isOut ? `
                  <button class="btn btn-success btn-sm btn-update-status" data-id="${o.id}" data-status="delivered">
                    📦 ${this.t('Mark as Delivered', 'डिलीवर मार्क करें')}
                  </button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.btn-update-status').forEach(b => {
        b.addEventListener('click', async (e) => {
          const oId = e.currentTarget.getAttribute('data-id');
          const newStat = e.currentTarget.getAttribute('data-status');
          const res = await API.updateOrderStatus(oId, newStat, `Wholesaler updated status to ${newStat}`);
          if (res.success) {
            this.showToast(this.t(`Order ${oId} status updated to: ${newStat}!`, `ऑर्डर ${oId} की स्थिति बदलकर ${newStat} हो गई!`));
            await this.loadWholesalerOrders();
          }
        });
      });

    } catch (e) {
      container.innerHTML = `<div style="color:red;">Error: ${e.message}</div>`;
    }
  }

  async loadWholesalerCatalogue() {
    const container = document.getElementById('wholesalerCatalogueGrid');
    if (!container) return;

    try {
      const data = await API.getProducts({ wholesaler_id: this.activeWholesalerId });
      const products = data.products || [];

      container.innerHTML = products.map(p => `
        <div class="card" id="w_prod_${p.id}">
          <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px;">
            <img src="${p.image_url || '/static/images/products/atta.svg'}" class="prod-thumb" style="width:48px; height:48px;" alt="${p.name_hinglish}">
            <div>
              <h4 style="font-size:1rem; font-weight:700;">${p.name_hinglish}</h4>
              <div style="font-size:0.8rem; color:#64748B;">${p.name_hindi}</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:#F8FAFC; padding:10px; border-radius:8px; margin-bottom:12px;">
            <div>
              <div style="font-size:0.75rem; color:#64748B;">Wholesale Price</div>
              <strong style="font-size:1.1rem; color:var(--magenta);">₹${p.price_per_unit}</strong>
            </div>
            <div>
              <div style="font-size:0.75rem; color:#64748B;">Min Order Qty</div>
              <strong>${p.min_order_qty} ${p.unit_hinglish}</strong>
            </div>
            <div>
              <div style="font-size:0.75rem; color:#64748B;">Stock Available</div>
              <strong>${p.stock_available} ${p.unit_hinglish}</strong>
            </div>
            <div>
              <div style="font-size:0.75rem; color:#64748B;">MRP</div>
              <span style="color:#64748B;">₹${p.mrp}</span>
            </div>
          </div>

          <div style="margin-top:auto; display:flex; gap:8px;">
            <button class="btn btn-secondary btn-sm btn-delete-prod" data-id="${p.id}" style="color:red;">
              🗑️ Remove
            </button>
          </div>
        </div>
      `).join('');

      container.querySelectorAll('.btn-delete-prod').forEach(b => {
        b.addEventListener('click', async (e) => {
          const pId = e.currentTarget.getAttribute('data-id');
          if (confirm("Are you sure you want to remove this product from your catalogue?")) {
            const res = await API.deleteProduct(pId);
            if (res.success) {
              this.showToast("Product removed from catalogue");
              await this.loadWholesalerCatalogue();
            }
          }
        });
      });

    } catch (e) {
      container.innerHTML = `<div style="color:red;">Error: ${e.message}</div>`;
    }
  }

  async handleAddProduct(e) {
    e.preventDefault();
    const payload = {
      wholesaler_id: this.activeWholesalerId,
      name_hinglish: document.getElementById('newProdNameEn').value,
      name_hindi: document.getElementById('newProdNameHi').value,
      price_per_unit: parseFloat(document.getElementById('newProdPrice').value),
      min_order_qty: parseInt(document.getElementById('newProdMoq').value),
      stock_available: parseInt(document.getElementById('newProdStock').value || 50),
      unit_hinglish: document.getElementById('newProdUnitEn').value,
      unit_hindi: document.getElementById('newProdUnitHi').value,
      category: document.getElementById('newProdCategory').value,
      image_url: '/static/images/products/atta.svg'
    };

    const res = await API.createProduct(payload);
    if (res.success) {
      document.getElementById('addProductModal')?.classList.remove('active');
      this.showToast("Product added to catalogue successfully!");
      await this.loadWholesalerCatalogue();
    } else {
      alert(res.error || "Failed to add product");
    }
  }

  async loadWholesalerSales() {
    try {
      const summary = await API.getWholesalerSummary(this.activeWholesalerId);
      document.getElementById('salesTotalRevenue').textContent = `₹${summary.total_revenue.toLocaleString()}`;
      document.getElementById('salesTotalOrders').textContent = summary.total_orders;
      document.getElementById('salesPendingCount').textContent = summary.pending_count;
      document.getElementById('salesCompletedCount').textContent = summary.completed_count;
    } catch (e) {
      console.warn("Could not load sales summary:", e);
    }
  }

  async resetData() {
    if (confirm("Reset database to initial bilingual seed data?")) {
      const res = await API.resetSeed();
      if (res.success) {
        this.showToast("Database reset to fresh bilingual seed data!");
        await this.checkDbStatus();
        await this.loadCurrentTab();
      }
    }
  }

  showDbInfo() {
    const modal = document.getElementById('dbInfoModal');
    if (!modal || !this.dbStatus) return;

    document.getElementById('dbInfoConnected').textContent = this.dbStatus.connected ? "Yes (Connected)" : "No (Offline / Not Running)";
    document.getElementById('dbInfoMode').textContent = this.dbStatus.is_demo_mode ? "Demo Mode (In-memory Mock Store)" : "Live MongoDB Mode";
    document.getElementById('dbInfoName').textContent = this.dbStatus.db_name;
    document.getElementById('dbInfoMsg').textContent = this.dbStatus.message;

    modal.classList.add('active');
  }

  showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>🔔</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
}

// Instantiate App on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new DukaanSaathiApp();
});
