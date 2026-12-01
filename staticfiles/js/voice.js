class VoiceEngine {
  constructor(options = {}) {
    this.isListening = false;
    this.recognition = null;
    this.synthesis = window.speechSynthesis || null;
    this.ttsEnabled = true;
    this.currentLanguage = options.language || 'hindi';
    this.hasReceivedSpeech = false;
    this.silenceTimer = null;
    this.lastSpokenText = '';

    // Callbacks
    this.onStateChange = options.onStateChange || (() => { });
    this.onTranscript = options.onTranscript || (() => { });
    this.onCommandRecognized = options.onCommandRecognized || (() => { });
    this.onError = options.onError || (() => { });
    this.onSubtitle = options.onSubtitle || (() => { });

    // Kept for compatibility. The mic stream is now released right after the
    // permission check, because Android Chrome cannot run SpeechRecognition
    // while another getUserMedia stream holds the microphone.
    this.activeStream = null;
    this.lastRecognizedText = '';
    this.lastInterimText = '';
    this.hasDispatchedCommand = false;
    this.hadError = false;

    // Preload & cache available voices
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

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("SpeechRecognition not supported in this browser.");
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 2;
      this.recognition.lang = this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN';

      this.recognition.onstart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.isListening = true;
        this.hasReceivedSpeech = false;
        this.hadError = false;
        this.onStateChange('listening', isHi ? 'माइक चालू है... बोलिए!' : 'Microphone active... Speak now!');

        clearTimeout(this.silenceTimer);
        this.silenceTimer = setTimeout(() => {
          if (this.isListening && !this.hasReceivedSpeech) {
            const isH = this.currentLanguage === 'hindi';
            this.onStateChange('listening', isH ? 'आवाज़ का इंतज़ार है... साफ़ बोलें' : 'Waiting for voice... Speak clearly');
          }
        }, 3500);
      };

      this.recognition.onaudiostart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.onStateChange('listening', isHi ? 'माइक से आवाज़ आ रही है... बोलिए!' : 'Listening... Speak now!');
      };

      this.recognition.onspeechstart = () => {
        const isHi = this.currentLanguage === 'hindi';
        this.hasReceivedSpeech = true;
        this.onStateChange('listening', isHi ? 'आपकी आवाज़ सुनी जा रही है...' : 'Hearing your voice...');
      };

      this.recognition.onresult = (event) => {
        this.hasReceivedSpeech = true;
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const trans = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += trans;
          } else {
            interimTranscript += trans;
          }
        }

        const currentText = (finalTranscript || interimTranscript).trim();
        if (currentText) {
          if (finalTranscript) {
            this.lastRecognizedText = finalTranscript.trim();
          } else {
            // Remember the latest partial text. On some phones the recognizer
            // ends before sending a final result.
            this.lastInterimText = interimTranscript.trim();
          }
          this.onTranscript(currentText, !!finalTranscript);
        }

        if (finalTranscript && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
          this.isListening = false;
          clearTimeout(this.silenceTimer);
          const isHi = this.currentLanguage === 'hindi';
          this.onStateChange('processing', isHi ? 'आदेश समझ लिया गया है...' : 'Processing command...');
          this.onCommandRecognized(finalTranscript.trim());
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        this.hadError = true;
        clearTimeout(this.silenceTimer);
        console.warn("Speech recognition notice:", event.error);
        const isHi = this.currentLanguage === 'hindi';

        if (event.error === 'not-allowed' || event.error === 'permission-denied' || event.error === 'service-not-allowed') {
          this.onError(isHi ? 'माइक की परमिशन नहीं मिली। कृपया ब्राउज़र में माइक Allow करें।' : 'Microphone permission denied. Please allow microphone in browser.');
        } else if (event.error === 'no-speech') {
          const pending = this.lastRecognizedText || this.lastInterimText;
          if (pending && !this.hasDispatchedCommand) {
            this.hasDispatchedCommand = true;
            this.onStateChange('processing', isHi ? 'आदेश समझ लिया गया है...' : 'Processing command...');
            this.onCommandRecognized(pending.trim());
          } else {
            this.onStateChange('idle', isHi ? 'कोई आवाज़ नहीं आई। फिर से बोलें।' : 'No speech detected. Tap to speak.');
          }
        } else if (event.error === 'aborted') {
          // Happens when listening is stopped or restarted on purpose. Not a real error.
          this.onStateChange('idle', isHi ? 'माइक रुका हुआ है' : 'Microphone stopped');
        } else if (event.error === 'audio-capture') {
          this.onError(isHi ? 'माइक नहीं मिला। दूसरे ऐप में माइक बंद करके दोबारा कोशिश करें।' : 'No microphone found, or another app is using it. Close other apps and try again.');
        } else if (event.error === 'network') {
          this.onError(isHi ? 'इंटरनेट वॉइस सेवा कनेक्ट नहीं हुई।' : 'Speech network service unavailable.');
        } else {
          this.onError(isHi ? `माइक सूचना: ${event.error}` : `Mic status: ${event.error}`);
        }
      };

      this.recognition.onend = () => {
        clearTimeout(this.silenceTimer);
        this.isListening = false;
        const isHi = this.currentLanguage === 'hindi';
        const pending = this.lastRecognizedText || this.lastInterimText;

        if (pending && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
          this.onStateChange('processing', isHi ? 'आदेश समझ लिया गया है...' : 'Processing command...');
          this.onCommandRecognized(pending.trim());
        } else if (!this.hasDispatchedCommand && !this.hadError) {
          // Recognizer closed without hearing anything and without an error.
          this.onStateChange('idle', isHi ? 'कुछ सुनाई नहीं दिया। दोबारा बोलें।' : "Didn't catch that. Tap to try again.");
        }
      };
    } catch (e) {
      console.error("Error creating SpeechRecognition:", e);
    }
  }

  setLanguage(lang) {
    this.currentLanguage = (lang === 'english' || lang === 'en') ? 'english' : 'hindi';
    if (this.recognition) {
      this.recognition.lang = this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN';
    }
  }

  async startListening(preferredLang) {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    this.lastRecognizedText = '';
    this.lastInterimText = '';
    this.hasDispatchedCommand = false;
    this.hadError = false;

    // Make sure no old stream is holding the microphone.
    if (this.activeStream) {
      this.activeStream.getTracks().forEach(track => track.stop());
      this.activeStream = null;
    }

    // Ask for mic permission, then release the mic immediately.
    // (Keeping this stream open makes SpeechRecognition end instantly on Android Chrome.)
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const permStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        permStream.getTracks().forEach(track => track.stop());
        // Small pause so the browser fully releases the microphone.
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (err) {
        console.warn("Microphone access warning:", err);
        const isHi = this.currentLanguage === 'hindi';
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          this.onError(isHi ? 'माइक की परमिशन नहीं मिली। कृपया ब्राउज़र में Allow करें।' : 'Microphone permission denied. Please allow microphone in browser.');
          return;
        }
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          this.onError(isHi ? 'माइक नहीं मिला।' : 'No microphone found.');
          return;
        }
        // Other errors (for example NotReadableError): still try recognition below.
      }
    }

    if (!this.recognition) {
      const isHi = this.currentLanguage === 'hindi';
      this.onError(isHi ? "इस ब्राउज़र में लाइव माइक सपोर्ट नहीं है।" : "Live microphone not supported in this browser.");
      return;
    }

    const langCode = preferredLang || (this.currentLanguage === 'english' ? 'en-IN' : 'hi-IN');
    try {
      this.recognition.lang = langCode;
      this.recognition.start();
    } catch (err) {
      try {
        this.recognition.stop();
        setTimeout(() => {
          try {
            this.recognition.lang = langCode;
            this.recognition.start();
          } catch (e) { }
        }, 300);
      } catch (e) {
        console.warn("Recognition restart:", e);
      }
    }
  }

  stopListening() {
    clearTimeout(this.silenceTimer);
    if (this.activeStream) {
      this.activeStream.getTracks().forEach(track => track.stop());
      this.activeStream = null;
    }
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) { }
      this.isListening = false;
      const isHi = this.currentLanguage === 'hindi';
      this.onStateChange('idle', isHi ? 'माइक रुका हुआ है' : 'Microphone stopped');
    }
  }

  simulateCommand(text) {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    const isHi = this.currentLanguage === 'hindi';
    this.onStateChange('listening', isHi ? 'आदेश प्रोसेस किया जा रहा है...' : 'Processing your command...');
    this.onTranscript(text, true);

    setTimeout(() => {
      this.onStateChange('processing', isHi ? 'आदेश समझ रहे हैं...' : 'Understanding command...');
      this.onCommandRecognized(text.trim());
    }, 200);
  }

  getBestVoice(lang = null) {
    if (!this.synthesis) return null;
    const voices = (this.voices && this.voices.length) ? this.voices : (this.synthesis.getVoices() || []);
    if (!voices.length) return null;

    const isEng = (lang || this.currentLanguage) === 'english';

    if (isEng) {
      // 1. Prefer Indian English voice
      let v = voices.find(voice => {
        const name = voice.name.toLowerCase();
        return (voice.lang.includes('en-IN') || (voice.lang.includes('en') && (name.includes('india') || name.includes('heera') || name.includes('ravi') || name.includes('neerja'))));
      });
      if (v) return v;

      // 2. Any English voice
      v = voices.find(voice => voice.lang.toLowerCase().startsWith('en'));
      if (v) return v;

      return voices[0] || null;
    }

    // 1. Prefer Soft Female Hindi Voices: Google हिन्दी, Swara, Kalpana, Neerja, Heera
    const femaleHindiNames = ['swara', 'kalpana', 'neerja', 'heera', 'google हिन्दी', 'female', 'natural', 'madhur'];
    let v = voices.find(voice => {
      const name = voice.name.toLowerCase();
      const isHindi = voice.lang.includes('hi') || name.includes('hindi') || name.includes('हिन्दी');
      return isHindi && femaleHindiNames.some(t => name.includes(t));
    });
    if (v) return v;

    // 2. Any hi-IN or Hindi voice
    v = voices.find(voice => {
      const name = voice.name.toLowerCase();
      return voice.lang.includes('hi') || name.includes('hindi') || name.includes('हिन्दी');
    });
    if (v) return v;

    // 3. Fall back to Indian English (en-IN: Heera, Ravi, Google English India)
    v = voices.find(voice => {
      const name = voice.name.toLowerCase();
      return voice.lang.includes('IN') || name.includes('india');
    });
    if (v) return v;

    // 4. Any available voice
    return voices[0] || null;
  }

  cleanSpokenText(raw) {
    if (!raw) return '';
    // Strip emojis, symbols, markdown, and keep clean spoken text
    let text = raw.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu, '');
    text = text.replace(/[*_#~`]/g, '');
    text = text.replace(/\s+/g, ' ').trim();

    // Limit to max 1-2 short sentences
    const sentences = text.split(/(?<=[।!?])/).filter(s => s.trim().length > 0);
    if (sentences.length > 2) {
      text = sentences.slice(0, 2).join(' ');
    }
    return text.trim();
  }

  speak(text, lang = null) {
    if (!this.ttsEnabled || !this.synthesis) return;

    try {
      this.synthesis.cancel();

      const cleaned = this.cleanSpokenText(text);
      if (!cleaned) return;

      const activeLang = lang || this.currentLanguage || 'hindi';
      this.lastSpokenText = cleaned;
      this.onSubtitle(cleaned);

      const doSpeak = () => {
        const utterance = new SpeechSynthesisUtterance(cleaned);
        utterance.lang = activeLang === 'english' ? 'en-IN' : 'hi-IN';
        utterance.rate = activeLang === 'english' ? 0.95 : 0.92;
        utterance.pitch = 1.08; // Gentle, light, soft feminine cadence
        utterance.volume = 1.0;

        const bestVoice = this.getBestVoice(activeLang);
        if (bestVoice) {
          utterance.voice = bestVoice;
        }

        utterance.onend = () => {
          // Keep subtitle visible for read-along
        };

        utterance.onerror = (e) => {
          console.warn("Speech synthesis playback notice:", e);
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
        setTimeout(trigger, 150);
      } else {
        doSpeak();
      }
    } catch (e) {
      console.warn("Speech synthesis error:", e);
    }
  }

  replay() {
    if (this.lastSpokenText) {
      this.speak(this.lastSpokenText);
    }
  }

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    this.onSubtitle('');
  }
}
