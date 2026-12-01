/**
 * DukaanSaathi - Voice Interaction Engine (Web, Android Chrome, Bot/Chat)
 * Uses a single SpeechRecognition instance, starts synchronously in user tap handlers,
 * never calls getUserMedia, never speaks while listening, passes maxAlternatives=3
 * in confidence order, and logs lifecycle events for ?debug=1 and Mic Test Mode.
 */

class VoiceEngine {
  constructor(options = {}) {
    this.state = 'idle'; // 'idle' | 'starting' | 'listening' | 'stopping' | 'processing'
    this.isListening = false;
    this.recognition = null;
    this.synthesis = window.speechSynthesis || null;
    this.ttsEnabled = true;
    this.currentLanguage = options.language || 'hindi';
    this.noiseFilterEnabled = localStorage.getItem('dukaan_noise_filter') !== 'false';
    this.hasReceivedSpeech = false;
    this.hasReceivedResult = false;
    this.lastSpokenText = '';
    this.pendingSpeech = null;

    // Callbacks
    this.onStateChange = options.onStateChange || (() => {});
    this.onTranscript = options.onTranscript || (() => {});
    this.onCommandRecognized = options.onCommandRecognized || (() => {});
    this.onError = options.onError || (() => {});
    this.onSubtitle = options.onSubtitle || (() => {});
    this.onDebugEvent = options.onDebugEvent || (() => {});

    this.lastAlternatives = [];
    this.lastInterimText = '';
    this.hasDispatchedCommand = false;
    this.voices = [];

    if (this.synthesis) {
      this.voices = this.synthesis.getVoices() || [];
      if (this.synthesis.onvoiceschanged !== undefined) {
        this.synthesis.onvoiceschanged = () => {
          this.voices = this.synthesis.getVoices() || [];
        };
      }
    }

    this.initRecognition();
  }

  isSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  detectInAppBrowser() {
    const ua = navigator.userAgent || '';
    if (/WhatsApp/i.test(ua)) return 'WhatsApp';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    if (/; wv\)/i.test(ua)) return 'Android In-App Browser';
    return null;
  }

  getOpenInChromeUrl() {
    const href = window.location.href;
    if (/Android/i.test(navigator.userAgent || '')) {
      const stripped = href.replace(/^https?:\/\//i, '');
      const scheme = href.startsWith('https') ? 'https' : 'http';
      return `intent://${stripped}#Intent;scheme=${scheme};package=com.android.chrome;end`;
    }
    return href;
  }

  _logDebug(eventName, detail = '', hint = '') {
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(now.getMilliseconds()).padStart(3, '0')}`;
    this.onDebugEvent({ timestamp: ts, eventName, detail, hint });
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this._logDebug('init', 'SpeechRecognition API missing', 'Unsupported browser: use Chrome on desktop/Android or typed input.');
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 5;
      this.recognition.lang = this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN';

      this.recognition.onstart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.state = 'starting';
        this.isListening = true;
        this.hasReceivedSpeech = false;
        this.hasReceivedResult = false;
        this._logDebug('onstart', `lang=${this.recognition.lang}`);
        this.onStateChange('starting', isHi ? 'माइक चालू हो रहा है... अब बोलिए' : 'Mic warming up... ready in a moment');
      };

      this.recognition.onaudiostart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.state = 'listening';
        this.isListening = true;
        this._logDebug('onaudiostart', 'Audio capture started (mic live)');
        this.onStateChange('listening', isHi ? 'अब बोलिए! (माइक सुन रहा है...)' : 'Speak now! (Listening...)');
      };

      this.recognition.onsoundstart = () => {
        this._logDebug('onsoundstart', 'Sound detected');
      };

      this.recognition.onspeechstart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.hasReceivedSpeech = true;
        this._logDebug('onspeechstart', 'Speech detected');
        this.onStateChange('listening', isHi ? 'आपकी आवाज़ आ रही है...' : 'Hearing you...');
      };

      this.recognition.onresult = (event) => {
        this.hasReceivedSpeech = true;
        this.hasReceivedResult = true;
        const isHi = this.currentLanguage === 'hindi';

        let interimText = '';
        let finalAlternatives = [];

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const resultObj = event.results[i];
          if (resultObj.isFinal) {
            for (let j = 0; j < resultObj.length; j++) {
              const rawT = (resultObj[j].transcript || '').trim();
              const t = this.noiseFilterEnabled ? this.cleanNoiseAndFillers(rawT) : rawT;
              const conf = typeof resultObj[j].confidence === 'number' ? resultObj[j].confidence : (1 - j * 0.1);
              if (this.noiseFilterEnabled && conf > 0 && conf < 0.28 && t.length < 4) continue;
              if (t && !finalAlternatives.some(a => a.transcript.toLowerCase() === t.toLowerCase())) {
                finalAlternatives.push({ transcript: t, confidence: conf });
              }
            }
          } else {
            interimText += (resultObj[0]?.transcript || '');
          }
        }

        if (interimText.trim() && !finalAlternatives.length) {
          this.lastInterimText = interimText.trim();
          this._logDebug('onresult (interim)', `"${this.lastInterimText}"`);
          this.onTranscript(this.lastInterimText, false, []);
        }

        if (finalAlternatives.length > 0) {
          // Sort highest confidence first
          finalAlternatives.sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
          this.lastAlternatives = finalAlternatives;
          const topText = finalAlternatives[0].transcript;
          this._logDebug(
            'onresult (final)',
            finalAlternatives.map(a => `"${a.transcript}" (${Math.round((a.confidence || 0) * 100)}%)`).join(' | ')
          );
          this.onStateChange('heard', isHi ? `सुना: ${topText}` : `Heard: ${topText}`);
          this.onTranscript(topText, true, finalAlternatives);

          if (!this.hasDispatchedCommand) {
            this.hasDispatchedCommand = true;
            this.state = 'idle';
            this.isListening = false;
            this.onCommandRecognized(topText, finalAlternatives);
          }
        }
      };

      this.recognition.onerror = (event) => {
        const errCode = event.error || 'unknown';
        this.isListening = false;
        this.state = 'idle';
        const isHi = this.currentLanguage === 'hindi';

        let hint = '';
        let userMsg = '';
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          hint = 'Permission denied or blocked by browser/OS/in-app WebView.';
          userMsg = isHi
            ? 'माइक की अनुमति नहीं मिली। ब्राउज़र के एड्रेस बार (🔒/🎙️) में जाकर Microphone को Allow करें।'
            : 'Microphone permission denied. Tap the lock/mic icon in the browser address bar and Allow Microphone.';
        } else if (errCode === 'audio-capture') {
          hint = 'No working microphone found or mic is busy in another app.';
          userMsg = isHi
            ? 'माइक उपलब्ध नहीं है या किसी अन्य ऐप में व्यस्त है।'
            : 'Microphone unavailable or busy in another app.';
        } else if (errCode === 'network') {
          hint = 'Browser speech recognition service network failure.';
          userMsg = isHi
            ? 'आवाज़ पहचानने की सेवा से कनेक्ट नहीं हो सका। दोबारा दबाएं या नीचे टाइप करें।'
            : 'Could not connect to speech service. Tap retry or type your command below.';
        } else if (errCode === 'no-speech') {
          hint = 'Silence timeout: no speech heard.';
          userMsg = isHi
            ? 'कोई आवाज़ सुनाई नहीं दी। दोबारा बोलने के लिए दबाएं या टाइप करें।'
            : 'No voice detected. Tap to speak again or type below.';
        } else if (errCode === 'aborted') {
          hint = 'Recognition aborted cleanly.';
          userMsg = isHi
            ? 'आवाज़ सुनना रोका गया। दोबारा शुरू करने के लिए माइक दबाएं।'
            : 'Listening stopped. Tap the mic to start again.';
        } else {
          hint = `Recognition error code: ${errCode}`;
          userMsg = isHi
            ? `माइक त्रुटि (${errCode})। कृपया दोबारा प्रयास करें या टाइप करें।`
            : `Microphone error (${errCode}). Please retry or type below.`;
        }

        this._logDebug('onerror', `code=${errCode}`, hint);
        this.onError(userMsg, errCode);
      };

      this.recognition.onend = () => {
        const wasResultReceived = this.hasReceivedResult;
        const wasSpeechReceived = this.hasReceivedSpeech;
        this.isListening = false;
        this.state = 'idle';

        // If browser ended early after capturing interim speech (common on Android Chrome), dispatch it instead of dropping
        if (!this.hasDispatchedCommand && this.lastInterimText) {
          const fallbackText = this.noiseFilterEnabled
            ? this.cleanNoiseAndFillers(this.lastInterimText)
            : this.lastInterimText;
          const isHi = this.currentLanguage === 'hindi';
          if (this.noiseFilterEnabled && fallbackText.length < 3) {
            this._logDebug('onend (noise filtered)', `"${this.lastInterimText}"`);
            this.onError(
              isHi
                ? 'केवल हल्का शोर सुनाई दिया। कृपया माइक के पास साफ बोलें।'
                : 'Background noise filtered. Please speak clearly near the mic.',
              'no-speech'
            );
          } else {
            this.hasDispatchedCommand = true;
            this._logDebug('onend (interim fallback)', `"${fallbackText}"`);
            this.onStateChange('heard', isHi ? `सुना: ${fallbackText}` : `Heard: ${fallbackText}`);
            this.onTranscript(fallbackText, true, [{ transcript: fallbackText, confidence: 0.75 }]);
            this.onCommandRecognized(fallbackText, [{ transcript: fallbackText, confidence: 0.75 }]);
          }
        } else {
          let hint = '';
          if (!wasResultReceived) {
            hint = wasSpeechReceived
              ? 'Recognition ended early after speech without final result.'
              : 'Recognition ended without speech or result.';
          }
          this._logDebug('onend', `state=${this.state}`, hint);
        }

        this.onStateChange('ended', '');

        // Flush any speech reply queued while recognition was closing
        if (this.pendingSpeech) {
          const { text, lang } = this.pendingSpeech;
          this.pendingSpeech = null;
          this.speak(text, lang);
        }
      };
    } catch (e) {
      this._logDebug('init_error', e.message);
      console.error('SpeechRecognition setup error:', e);
    }
  }

  setLanguage(lang) {
    this.currentLanguage = (lang === 'english' || lang === 'en') ? 'english' : 'hindi';
    if (this.recognition) {
      this.recognition.lang = this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN';
    }
  }

  setNoiseFilter(enabled) {
    this.noiseFilterEnabled = !!enabled;
    localStorage.setItem('dukaan_noise_filter', this.noiseFilterEnabled ? 'true' : 'false');
    this._logDebug('noise_filter', this.noiseFilterEnabled ? 'ON' : 'OFF');
  }

  cleanNoiseAndFillers(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Strip common ambient mic filler sounds / hesitation noises
    s = s.replace(/\b(?:uh+|um+|hmm+|erm+|ahh+|oh+|अरे|हम्म+|उम्म)\b/gi, ' ');
    // Collapse accidental duplicate echo words ("Karan Karan" -> "Karan")
    const words = s.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const deduped = words.filter((w, i) => i === 0 || w.toLowerCase() !== words[i - 1].toLowerCase());
    return deduped.join(' ').trim();
  }

  /**
   * MUST be called synchronously from a user tap/click handler with NO await/timer before start().
   */
  startListening(preferredLang) {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    this.pendingSpeech = null;

    const isHi = this.currentLanguage === 'hindi';
    const inApp = this.detectInAppBrowser();
    if (!this.isSupported()) {
      this._logDebug('start_blocked', 'SpeechRecognition unavailable', inApp ? `In-app browser: ${inApp}` : 'Browser lacks Web Speech API');
      const msg = inApp
        ? (isHi
            ? `${inApp} के अंदर माइक काम नहीं कर सकता। कृपया Chrome में खोलें या नीचे टाइप करें।`
            : `Voice may be blocked inside ${inApp}. Please open in Chrome or type below.`)
        : (isHi
            ? 'इस ब्राउज़र में लाइव माइक उपलब्ध नहीं है। कृपया नीचे लिखकर आदेश भेजें।'
            : 'Voice input is unavailable in this browser. Please type your command below.');
      this.onError(msg, 'unsupported');
      return false;
    }

    // Prevent duplicate starts or overlapping sessions
    if (this.state === 'starting' || this.state === 'listening' || this.state === 'stopping') {
      this._logDebug('start_ignored', `Already in state=${this.state}`);
      return false;
    }

    this.lastAlternatives = [];
    this.lastInterimText = '';
    this.hasDispatchedCommand = false;
    this.hasReceivedSpeech = false;
    this.hasReceivedResult = false;
    this.state = 'starting';

    const langCode = preferredLang || (this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN');
    try {
      const isHiStart = this.currentLanguage === 'hindi';
      this.onStateChange('starting', isHiStart ? 'माइक चालू हो रहा है...' : 'Starting mic...');
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 5;
      this.recognition.lang = langCode;
      this.recognition.start();
      return true;
    } catch (err) {
      this.state = 'idle';
      this.isListening = false;
      this._logDebug('start_exception', err.message, 'Synchronous start failed.');
      this.onError(
        isHi
          ? 'माइक शुरू नहीं हो सका। कृपया दोबारा दबाएं।'
          : 'Could not start microphone. Please tap again.',
        'start-failed'
      );
      return false;
    }
  }

  stopListening() {
    if (!this.recognition) {
      this.state = 'idle';
      this.isListening = false;
      return;
    }
    if (this.state === 'listening' || this.state === 'starting') {
      this.state = 'stopping';
      this.isListening = false;
      const isHi = this.currentLanguage === 'hindi';
      this.onStateChange('stopping', isHi ? 'माइक रुक रहा है...' : 'Stopping microphone...');
      try {
        this.recognition.stop();
      } catch (e) {
        this.state = 'idle';
      }
    }
  }

  simulateCommand(text) {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    const clean = (text || '').trim();
    if (!clean) return;
    const isHi = this.currentLanguage === 'hindi';
    this.state = 'processing';
    this.onStateChange('heard', isHi ? `सुना: ${clean}` : `Heard: ${clean}`);
    this.onTranscript(clean, true, [{ transcript: clean, confidence: 1.0 }]);
    this.onCommandRecognized(clean, [{ transcript: clean, confidence: 1.0 }]);
  }

  getBestVoice(lang = null) {
    if (!this.synthesis) return null;
    const voices = (this.voices && this.voices.length) ? this.voices : (this.synthesis.getVoices() || []);
    if (!voices.length) return null;

    const isEng = (lang || this.currentLanguage) === 'english';
    if (isEng) {
      let v = voices.find(voice => {
        const name = voice.name.toLowerCase();
        return voice.lang.includes('en-IN') || (voice.lang.includes('en') && (name.includes('india') || name.includes('heera') || name.includes('ravi') || name.includes('neerja')));
      });
      if (v) return v;
      v = voices.find(voice => voice.lang.toLowerCase().startsWith('en'));
      return v || voices[0] || null;
    }

    const preferredHindi = ['google हिन्दी', 'swara', 'kalpana', 'neerja', 'heera', 'madhur', 'natural'];
    let v = voices.find(voice => {
      const name = voice.name.toLowerCase();
      const isHiVoice = voice.lang.includes('hi') || name.includes('hindi') || name.includes('हिन्दी');
      return isHiVoice && preferredHindi.some(t => name.includes(t));
    });
    if (v) return v;

    v = voices.find(voice => {
      const name = voice.name.toLowerCase();
      return voice.lang.includes('hi') || name.includes('hindi') || name.includes('हिन्दी');
    });
    if (v) return v;

    v = voices.find(voice => voice.lang.includes('IN') || voice.name.toLowerCase().includes('india'));
    return v || voices[0] || null;
  }

  cleanSpokenText(raw) {
    if (!raw) return '';
    let text = raw.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu, '');
    text = text.replace(/[*_#~`]/g, '');
    text = text.replace(/\s+/g, ' ').trim();
    const sentences = text.split(/(?<=[।.!?])\s+/).filter(s => s.trim().length > 0);
    if (sentences.length > 2) {
      text = sentences.slice(0, 2).join(' ');
    }
    return text.trim();
  }

  speak(text, lang = null) {
    if (!this.ttsEnabled || !this.synthesis) return;

    // Never speak while recognition is still active! Queue until onend fires.
    if (this.isListening || this.state === 'starting' || this.state === 'listening' || this.state === 'stopping') {
      this.pendingSpeech = { text, lang };
      return;
    }

    try {
      this.synthesis.cancel();
      const cleaned = this.cleanSpokenText(text);
      if (!cleaned) return;

      const activeLang = lang || this.currentLanguage || 'hindi';
      this.lastSpokenText = cleaned;
      this.onSubtitle(cleaned);

      const doSpeak = () => {
        if (this.isListening || this.state === 'listening') return;
        const utterance = new SpeechSynthesisUtterance(cleaned);
        utterance.lang = activeLang === 'english' ? 'en-IN' : 'hi-IN';
        utterance.rate = activeLang === 'english' ? 0.95 : 0.9;
        utterance.pitch = 1.04;
        utterance.volume = 1.0;

        const bestVoice = this.getBestVoice(activeLang);
        if (bestVoice) utterance.voice = bestVoice;

        utterance.onerror = (e) => {
          console.warn('TTS notice:', e);
        };
        this.synthesis.speak(utterance);
      };

      const currentVoices = (this.voices && this.voices.length) ? this.voices : (this.synthesis.getVoices() || []);
      if (currentVoices.length === 0) {
        let executed = false;
        const trigger = () => {
          if (!executed) {
            executed = true;
            this.voices = this.synthesis.getVoices() || [];
            doSpeak();
          }
        };
        this.synthesis.onvoiceschanged = trigger;
        setTimeout(trigger, 120);
      } else {
        doSpeak();
      }
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  }

  replay() {
    if (this.lastSpokenText) {
      this.speak(this.lastSpokenText);
    }
  }

  stopSpeaking() {
    this.pendingSpeech = null;
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    this.onSubtitle('');
  }
}
