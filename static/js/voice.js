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

    // Active media stream for live mic access
    this.activeStream = null;
    this.lastRecognizedText = '';
    this.hasDispatchedCommand = false;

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

        const currentText = (finalTranscript || interimTranscript).trim();
        if (currentText) {
          this.lastRecognizedText = currentText;
          this.onTranscript(currentText, !!finalTranscript);
        }

        if (finalTranscript && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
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
          this.onError('माइक की परमिशन नहीं मिली। कृपया ब्राउज़र एड्रेस बार में लॉक 🔒 या माइक आइकॉन क्लिक करके "Allow" करें।');
        } else if (event.error === 'no-speech') {
          // If we captured interim transcript before silence, dispatch it
          if (this.lastRecognizedText && !this.hasDispatchedCommand) {
            this.hasDispatchedCommand = true;
            this.onStateChange('processing', 'आदेश समझ लिया गया है... (Processing...)');
            this.onCommandRecognized(this.lastRecognizedText.trim());
          } else {
            this.onStateChange('idle', 'कोई आवाज़ नहीं आई। "दोबारा बोलें" दबाएं या नीचे दिए गए बटन पर क्लिक करें।');
          }
        } else if (event.error === 'network') {
          this.onError('इंटरनेट वॉइस सर्विस कनेक्ट नहीं हुई। आप नीचे किसी भी 1-क्लिक बटन से तुरंत आदेश दे सकते हैं।');
        } else {
          this.onError(`माइक सूचना: ${event.error}. नीचे दिए गए 1-क्लिक बटन से तुरंत काम करें।`);
        }
      };

      this.recognition.onend = () => {
        clearTimeout(this.silenceTimer);
        this.isListening = false;
        // If we heard speech (e.g. "khata book pe le jao") but isFinal was never dispatched before end
        if (this.lastRecognizedText && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
          this.onStateChange('processing', 'आदेश समझ लिया गया है... (Processing...)');
          this.onCommandRecognized(this.lastRecognizedText.trim());
        }
      };
    } catch (e) {
      console.error("Error creating SpeechRecognition:", e);
    }
  }

  setLanguage(lang) {
    this.currentLanguage = lang;
    if (this.recognition) {
      // In Web Speech API, 'hi-IN' reliably handles Hindi and natural Hinglish
      this.recognition.lang = (lang === 'en' || lang === 'english') ? 'en-IN' : 'hi-IN';
    }
  }

  async startListening(lang = 'hindi') {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    this.lastRecognizedText = '';
    this.hasDispatchedCommand = false;

    // Explicitly request microphone stream so browser shows live recording indicator
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        if (!this.activeStream) {
          this.activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      } catch (err) {
        console.warn("Microphone hardware access warning:", err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          this.onError('माइक की परमिशन नहीं मिली। कृपया ब्राउज़र एड्रेस बार में लॉक 🔒 या माइक आइकॉन पर क्लिक करके "Allow" करें।');
          return;
        }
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
    if (this.activeStream) {
      this.activeStream.getTracks().forEach(track => track.stop());
      this.activeStream = null;
    }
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

  getBestFemaleVoice() {
    if (!this.synthesis) return null;
    const voices = (this.voices && this.voices.length) ? this.voices : (this.synthesis.getVoices() || []);
    if (!voices.length) return null;

    const maleNames = ['ravi', 'hemant', 'david', 'mark', 'george', 'guy', 'male', 'man', 'stefan', 'sean', 'richard'];
    const femaleNames = [
      'neerja', 'heera', 'swara', 'veena', 'aditi', 'kavya', 'priya',
      'female', 'zira', 'jenny', 'aria', 'libby', 'sonia', 'siri', 
      'samantha', 'victoria', 'woman', 'girl', 'kalpana'
    ];

    // Filter out known heavy male voices
    const nonMaleVoices = voices.filter(v => {
      const name = v.name.toLowerCase();
      return !maleNames.some(m => name.includes(m));
    });

    // 1. Indian Female Voice (Neerja, Heera, Swara, Aditi, etc.)
    let v = nonMaleVoices.find(voice => {
      const name = voice.name.toLowerCase();
      const isIndian = voice.lang.includes('IN') || voice.lang.includes('hi') || name.includes('india') || name.includes('hindi');
      const isFemale = femaleNames.some(f => name.includes(f));
      return isIndian && isFemale;
    });
    if (v) return v;

    // 2. Any explicit female voice (Microsoft Zira, Microsoft Jenny, Aria, etc.)
    v = nonMaleVoices.find(voice => {
      const name = voice.name.toLowerCase();
      return femaleNames.some(f => name.includes(f));
    });
    if (v) return v;

    // 3. Any non-male Indian voice
    v = nonMaleVoices.find(voice => voice.lang.includes('IN') || voice.lang.includes('hi') || voice.name.toLowerCase().includes('india'));
    if (v) return v;

    // 4. Any non-male voice
    if (nonMaleVoices.length > 0) return nonMaleVoices[0];

    // 5. Fallback: return the last voice in the list (on Windows, Zira is after David)
    return voices[voices.length - 1];
  }

  speak(text, lang = 'hinglish') {
    if (!this.ttsEnabled || !this.synthesis) return;

    try {
      this.synthesis.cancel();

      const doSpeak = () => {
        const utterance = new SpeechSynthesisUtterance(text);
        // Soft, gentle female voice tuning (sweet, polite, light female assistant)
        utterance.pitch = 1.15;  // Natural, sweet female pitch (avoids deep male & chipmunk)
        utterance.rate = 0.94;   // Gentle, conversational speed
        utterance.volume = 0.85; // Soft and gentle volume (not loud or booming)

        const femaleVoice = this.getBestFemaleVoice();
        if (femaleVoice) {
          utterance.voice = femaleVoice;
          utterance.lang = femaleVoice.lang;
        } else {
          utterance.lang = 'en-IN';
        }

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

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }
}
