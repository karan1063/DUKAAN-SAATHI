/**
 * DukaanSaathi - Voice Interaction Engine
 * Pure Devanagari Hindi TTS with Web Speech API, live hi-IN recognition,
 * subtitle callbacks, replay and stop controls.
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
    this.lastSpokenText = '';

    // Callbacks
    this.onStateChange = options.onStateChange || (() => { });
    this.onTranscript = options.onTranscript || (() => { });
    this.onCommandRecognized = options.onCommandRecognized || (() => { });
    this.onError = options.onError || (() => { });
    this.onSubtitle = options.onSubtitle || (() => { });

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
      console.warn("SpeechRecognition not supported in this browser.");
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 2;
      this.recognition.lang = 'hi-IN'; // Pure Indian Hindi & Hinglish

      this.recognition.onstart = () => {
        this.isListening = true;
        this.hasReceivedSpeech = false;
        this.onStateChange('listening', 'माइक चालू है... बोलिए!');

        clearTimeout(this.silenceTimer);
        this.silenceTimer = setTimeout(() => {
          if (this.isListening && !this.hasReceivedSpeech) {
            this.onStateChange('listening', 'आवाज़ का इंतज़ार है... साफ़ बोलें');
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
          // Keep interim text for the live subtitle only. Never promote a
          // partial hypothesis to a confirmed command when recognition ends.
          if (finalTranscript) {
            this.lastRecognizedText = finalTranscript.trim();
          }
          this.onTranscript(currentText, !!finalTranscript);
        }

        if (finalTranscript && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
          this.isListening = false;
          clearTimeout(this.silenceTimer);
          this.onStateChange('processing', 'आदेश समझ लिया गया है...');
          this.onCommandRecognized(finalTranscript.trim());
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        clearTimeout(this.silenceTimer);
        console.warn("Speech recognition notice:", event.error);

        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          this.onError('माइक की परमिशन नहीं मिली। कृपया ब्राउज़र में माइक Allow करें।');
        } else if (event.error === 'no-speech') {
          if (this.lastRecognizedText && !this.hasDispatchedCommand) {
            this.hasDispatchedCommand = true;
            this.onStateChange('processing', 'आदेश समझ लिया गया है...');
            this.onCommandRecognized(this.lastRecognizedText.trim());
          } else {
            this.onStateChange('idle', 'कोई आवाज़ नहीं आई। फिर से बोलें।');
          }
        } else if (event.error === 'network') {
          this.onError('इंटरनेट वॉइस सेवा कनेक्ट नहीं हुई।');
        } else {
          this.onError(`माइक सूचना: ${event.error}`);
        }
      };

      this.recognition.onend = () => {
        clearTimeout(this.silenceTimer);
        this.isListening = false;
        if (this.lastRecognizedText && !this.hasDispatchedCommand) {
          this.hasDispatchedCommand = true;
          this.onStateChange('processing', 'आदेश समझ लिया गया है...');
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
      this.recognition.lang = lang === 'english' ? 'en-IN' : 'hi-IN';
    }
  }

  async startListening() {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.cancel();
    }

    this.lastRecognizedText = '';
    this.hasDispatchedCommand = false;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        if (!this.activeStream) {
          this.activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      } catch (err) {
        console.warn("Microphone access warning:", err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          this.onError('माइक की परमिशन नहीं मिली। कृपया ब्राउज़र में Allow करें।');
          return;
        }
      }
    }

    if (!this.recognition) {
      this.onError("इस ब्राउज़र में लाइव माइक सपोर्ट नहीं है।");
      return;
    }

    try {
      this.recognition.lang = 'hi-IN';
      this.recognition.start();
    } catch (err) {
      try {
        this.recognition.stop();
        setTimeout(() => {
          try { this.recognition.start(); } catch (e) { }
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
      } catch (e) { }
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

