/**
 * DukaanSaathi - Voice Interaction Engine
 * Robust Speech Recognition with Hindi (hi-IN) and Hinglish support,
 * hardware microphone permission detection, live audio state, and fail-safe recovery.
 */

class VoiceEngine {
  constructor(options = {}) {
    this.isListening = false;
    this.recognition = null;
    this.synthesis = window.speechSynthesis || null;
    this.ttsEnabled = true;
    this.currentLanguage = options.language || 'hindi';
    this.hasReceivedSpeech = false;
    this.silenceTimer = null;
    
    // Callbacks
    this.onStateChange = options.onStateChange || (() => {});
    this.onTranscript = options.onTranscript || (() => {});
    this.onCommandRecognized = options.onCommandRecognized || (() => {});
    this.onError = options.onError || (() => {});

    this.initRecognition();
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("SpeechRecognition not supported in this browser. Quick voice demo buttons & typing are active.");
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 2;
      this.recognition.lang = 'hi-IN'; // Default to Indian Hindi & Hinglish

      this.recognition.onstart = () => {
        this.isListening = true;
        this.hasReceivedSpeech = false;
        this.onStateChange('listening', 'माइक चालू है... बोलिए! (Listening...)');
        
        // Auto-detect if silence persists
        clearTimeout(this.silenceTimer);
        this.silenceTimer = setTimeout(() => {
          if (this.isListening && !this.hasReceivedSpeech) {
            this.onStateChange('listening', 'आवाज़ का इंतज़ार है... साफ़ बोलें या नीचे से बटन चुनें');
          }
        }, 3500);
      };

      this.recognition.onaudiostart = () => {
        this.onStateChange('listening', 'माइक से आवाज़ आ रही है... बोलिए!');
      };

      this.recognition.onspeechstart = () => {
        this.hasReceivedSpeech = true;
        this.onStateChange('listening', 'आपकी आवाज़ सुनी जा रही है...');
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

        const currentText = finalTranscript || interimTranscript;
        this.onTranscript(currentText, !!finalTranscript);

        if (finalTranscript) {
          this.isListening = false;
          clearTimeout(this.silenceTimer);
          this.onStateChange('processing', 'आदेश समझ लिया गया है... (Processing...)');
          this.onCommandRecognized(finalTranscript.trim());
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        clearTimeout(this.silenceTimer);
        console.warn("Speech recognition notice:", event.error);

        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          this.onError('माइक की परमिशन नहीं मिली। कृपया ब्राउज़र एड्रेस बार में माइक Allow करें, या नीचे 1-क्लिक बटन दबाएं।');
        } else if (event.error === 'no-speech') {
          this.onStateChange('idle', 'कोई आवाज़ नहीं आई। "दोबारा बोलें" दबाएं या नीचे दिए गए बटन पर क्लिक करें।');
        } else if (event.error === 'network') {
          this.onError('इंटरनेट वॉइस सर्विस कनेक्ट नहीं हुई। आप नीचे किसी भी 1-क्लिक बटन से तुरंत आदेश दे सकते हैं।');
        } else {
          this.onError(`माइक सूचना: ${event.error}. नीचे दिए गए 1-क्लिक बटन से तुरंत काम करें।`);
        }
      };

      this.recognition.onend = () => {
        clearTimeout(this.silenceTimer);
        this.isListening = false;
      };
    } catch (e) {
      console.error("Error creating SpeechRecognition:", e);
    }
  }

  setLanguage(lang) {
    this.currentLanguage = lang;
    if (this.recognition) {
      this.recognition.lang = (lang === 'en' || lang === 'english') ? 'en-IN' : 'hi-IN';
    }
  }

  async startListening(lang = 'hindi') {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    // Try requesting mic permission directly if available
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      } catch (err) {
        console.warn("Microphone hardware access warning:", err);
      }
    }

    if (!this.recognition) {
      this.onError("इस ब्राउज़र में लाइव माइक सपोर्ट नहीं है। आप नीचे दिए गए 1-क्लिक बटनों या लिखकर तुरंत आदेश दे सकते हैं।");
      return;
    }

    try {
      this.setLanguage(lang);
      this.recognition.start();
    } catch (err) {
      try {
        this.recognition.stop();
        setTimeout(() => {
          try { this.recognition.start(); } catch (e) {}
        }, 150);
      } catch (e) {
        console.warn("Recognition restart:", e);
      }
    }
  }

  stopListening() {
    clearTimeout(this.silenceTimer);
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.isListening = false;
      this.onStateChange('idle', 'माइक रुका हुआ है');
    }
  }

  simulateCommand(text) {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    this.onStateChange('listening', 'आदेश प्रोसेस किया जा रहा है...');
    this.onTranscript(text, true);

    setTimeout(() => {
      this.onStateChange('processing', 'आदेश समझ रहे हैं...');
      this.onCommandRecognized(text.trim());
    }, 300);
  }

  speak(text, lang = 'hinglish') {
    if (!this.ttsEnabled || !this.synthesis) return;

    try {
      this.synthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      // Soft, gentle female voice parameters (calm, polite Indian assistant)
      utterance.rate = 0.92;   // Gentle, natural conversational pace
      utterance.pitch = 1.18;  // Soft, clear female tone
      utterance.volume = 0.95;

      const voices = this.synthesis.getVoices() || [];
      let targetVoice = null;

      // Female Indian names across browsers (Windows/Edge/Chrome/Android/macOS)
      const femaleKeywords = [
        'neerja', 'heera', 'swara', 'veena', 'aditi', 'kavya', 
        'female', 'zira', 'siri', 'samantha', 'victoria', 'woman'
      ];

      // 1. First priority: Indian female voice (hi-IN or en-IN)
      targetVoice = voices.find(v => {
        const name = v.name.toLowerCase();
        const isIndian = v.lang.includes('IN') || v.lang.includes('hi') || name.includes('india') || name.includes('hindi');
        const isFemale = femaleKeywords.some(k => name.includes(k));
        return isIndian && isFemale;
      });

      // 2. Second priority: Any Indian voice (Google Hindi, Microsoft, etc.)
      if (!targetVoice) {
        targetVoice = voices.find(v => v.lang === 'hi-IN' || v.name.includes('Google हिन्दी') || v.name.includes('Microsoft Heera') || v.name.includes('Microsoft Neerja'));
      }

      // 3. Third priority: Any Indian English voice
      if (!targetVoice) {
        targetVoice = voices.find(v => v.lang === 'en-IN' || v.name.toLowerCase().includes('india'));
      }

      // 4. Fourth priority: Any female voice available
      if (!targetVoice) {
        targetVoice = voices.find(v => femaleKeywords.some(k => v.name.toLowerCase().includes(k)));
      }

      if (targetVoice) {
        utterance.voice = targetVoice;
        utterance.lang = targetVoice.lang;
      } else {
        utterance.lang = 'hi-IN';
      }

      this.synthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error:", e);
    }
  }

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }
}
