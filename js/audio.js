/**
 * English Master - Zero-Delay Natural Audio Engine
 * - In-memory preloaded Audio + Cache API ('em-audio-v1') for instant (<10ms) playback
 * - Background prefetching for flashcards & next/prev items
 * - Tier 1: Pre-generated studio/neural MP3 in ./assets/audio/
 * - Tier 2: Real human native recordings via Free Dictionary API (cached offline)
 * - Tier 3: Best Natural/Neural browser voice fallback (with strict 280ms timeout so it NEVER delays!)
 */

const AUDIO_CACHE_NAME = 'em-audio-v1';

const AudioEngine = {
  currentAudio: null,
  activeBtn: null,
  dictMetaCache: {},       // word -> { us, uk, any, phonetic, none }
  memBlobUrls: {},         // cacheKey -> objectURL (ready in RAM for 0ms play)
  pendingPrefetch: {},     // cacheKey -> Promise
  missingLocalSet: new Set(),
  settings: {
    accent: 'us',          // 'us' | 'uk'
    rate: 1.0,             // 0.75 | 1.0 | 1.25
    autoPlay: true
  },
  _initialized: false,
  _initPromise: null,

  init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      try {
        if (typeof getSetting === 'function') {
          const saved = await getSetting('audio_settings');
          if (saved) this.settings = { ...this.settings, ...saved };
          const meta = await getSetting('audio_dict_meta');
          if (meta && typeof meta === 'object') this.dictMetaCache = meta;
        }
      } catch (e) {}

      if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
      this._initialized = true;
    })();
    return this._initPromise;
  },

  async saveSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    try {
      await setSetting('audio_settings', this.settings);
    } catch (e) {}
  },

  stop() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) {}
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    if (this.activeBtn) {
      this.activeBtn.classList.remove('is-playing', 'is-loading');
      this.activeBtn = null;
    }
  },

  _setBtnState(btn, state) {
    if (!btn) return;
    btn.classList.remove('is-playing', 'is-loading');
    if (state) btn.classList.add(state);
  },

  _cleanWord(text) {
    if (!text) return '';
    return text
      .replace(/\([^)]*\)/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .split(/[,/;]/)[0]
      .trim()
      .toLowerCase();
  },

  _cleanSpeech(text) {
    if (!text) return '';
    return text.replace(/\([^)]*\)/g, '').replace(/\[[^\]]*\]/g, '').trim();
  },

  _cacheKey(text, type, id, accent) {
    return `${type || 'vocab'}|${accent}|${id || this._cleanWord(text)}`;
  },

  async _fetchAndCacheBlobUrl(url) {
    if (!url) return null;
    if ('caches' in window) {
      try {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        const cached = await cache.match(url);
        if (cached) {
          const blob = await cached.blob();
          return URL.createObjectURL(blob);
        }
        const res = await fetch(url);
        if (res && res.ok) {
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('audio') || ct.includes('octet-stream') || /\.(mp3|ogg|wav)(\?|$)/i.test(url)) {
            await cache.put(url, res.clone());
            const blob = await res.blob();
            return URL.createObjectURL(blob);
          }
        }
      } catch (e) {}
    }
    return null;
  },

  async _tryLocalMp3(type, id, accent) {
    if (!type || !id) return null;
    const base = typeof getAppBase === 'function' ? getAppBase() : './';
    const candidates = [
      `${base}assets/audio/${type}/${accent}/${id}.mp3`,
      `${base}assets/audio/${type}/${id}.mp3`
    ];
    for (const url of candidates) {
      if (this.missingLocalSet.has(url)) continue;
      const blobUrl = await this._fetchAndCacheBlobUrl(url);
      if (blobUrl) return blobUrl;
      this.missingLocalSet.add(url);
    }
    return null;
  },

  async _lookupDictionary(rawWord) {
    const word = this._cleanWord(rawWord);
    if (!word || word.includes(' ')) return null;
    if (this.dictMetaCache[word]) return this.dictMetaCache[word];

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (!res.ok) {
        this.dictMetaCache[word] = { none: true };
        return null;
      }
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) return null;

      let us = null, uk = null, any = null, phonetic = '';
      for (const entry of data) {
        if (!phonetic && entry.phonetic) phonetic = entry.phonetic;
        if (Array.isArray(entry.phonetics)) {
          for (const p of entry.phonetics) {
            if (!phonetic && p.text) phonetic = p.text;
            if (p.audio && p.audio.trim()) {
              let audioUrl = p.audio.trim();
              if (audioUrl.startsWith('//')) audioUrl = 'https:' + audioUrl;
              if (!any) any = audioUrl;
              if (audioUrl.includes('-us.') || audioUrl.includes('_us_')) us = audioUrl;
              else if (audioUrl.includes('-uk.') || audioUrl.includes('_uk_') || audioUrl.includes('-gb.')) uk = audioUrl;
            }
          }
        }
      }

      const result = { us, uk, any, phonetic };
      this.dictMetaCache[word] = result;

      try {
        const keys = Object.keys(this.dictMetaCache);
        if (keys.length > 2500) delete this.dictMetaCache[keys[0]];
        setSetting('audio_dict_meta', this.dictMetaCache).catch(() => {});
      } catch (e) {}

      return result;
    } catch (e) {
      return null;
    }
  },

  async getPhonetic(rawWord) {
    if (!this._initialized) await this.init();
    const meta = await this._lookupDictionary(rawWord);
    return meta && !meta.none ? (meta.phonetic || '') : '';
  },

  /**
   * Silently resolve & preload MP3 into RAM so playback has 0ms delay.
   */
  prefetch(text, options = {}) {
    if (!text) return Promise.resolve(null);
    const accent = options.accent || this.settings.accent || 'us';
    const type = options.type || 'vocab';
    const id = options.id || null;
    const key = this._cacheKey(text, type, id, accent);

    if (this.memBlobUrls[key]) return Promise.resolve(this.memBlobUrls[key]);
    if (this.pendingPrefetch[key]) return this.pendingPrefetch[key];

    const job = (async () => {
      try {
        // Tier 1: Local MP3
        if (id) {
          const localBlob = await this._tryLocalMp3(type, id, accent);
          if (localBlob) {
            this.memBlobUrls[key] = localBlob;
            return localBlob;
          }
        }
        // Tier 2: Dictionary real human recording (single words)
        if (type === 'vocab') {
          const meta = await this._lookupDictionary(text);
          if (meta && !meta.none) {
            const remoteUrl = accent === 'uk'
              ? (meta.uk || meta.us || meta.any)
              : (meta.us || meta.uk || meta.any);
            if (remoteUrl) {
              const blobUrl = await this._fetchAndCacheBlobUrl(remoteUrl);
              if (blobUrl) {
                this.memBlobUrls[key] = blobUrl;
                return blobUrl;
              }
            }
          }
        }
      } catch (e) {}
      return null;
    })().finally(() => {
      delete this.pendingPrefetch[key];
    });

    this.pendingPrefetch[key] = job;
    return job;
  },

  _pickBestNaturalVoice(accent) {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    const targetLang = accent === 'uk' ? 'en-gb' : 'en-us';
    const enVoices = voices.filter(v => (v.lang || '').toLowerCase().startsWith('en'));
    if (enVoices.length === 0) return null;

    const scored = enVoices.map(v => {
      const name = (v.name || '').toLowerCase();
      const lang = (v.lang || '').toLowerCase();
      let score = 0;

      if (lang.startsWith(targetLang)) score += 30;
      else if (lang.startsWith('en-us') || lang.startsWith('en-gb')) score += 10;

      if (name.includes('natural')) score += 100;
      if (name.includes('neural')) score += 95;
      if (name.includes('online')) score += 60;
      if (name.includes('aria') || name.includes('jenny') || name.includes('guy') || name.includes('andrew') || name.includes('sonia') || name.includes('ryan') || name.includes('libby')) score += 45;
      if (name.includes('google us english') || name.includes('google uk english')) score += 55;
      if (name.includes('samantha') || name.includes('daniel') || name.includes('karen') || name.includes('moira') || name.includes('enhanced') || name.includes('premium')) score += 40;
      if (name.includes('espeak') || name.includes('david') || name.includes('zira') || name.includes('mark')) score -= 20;

      return { voice: v, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0].voice;
  },

  _playUrlNow(url, rate, btn) {
    return new Promise((resolve, reject) => {
      const audio = new Audio(url);
      audio.playbackRate = rate;
      this.currentAudio = audio;
      this._setBtnState(btn, 'is-playing');

      audio.onended = () => {
        this._setBtnState(btn, null);
        if (this.currentAudio === audio) this.currentAudio = null;
        if (this.activeBtn === btn) this.activeBtn = null;
        resolve(true);
      };
      audio.onerror = (err) => {
        this._setBtnState(btn, null);
        if (this.currentAudio === audio) this.currentAudio = null;
        reject(err);
      };
      audio.play().catch(reject);
    });
  },

  _speakWebSpeechNow(text, accent, rate, btn) {
    if (!('speechSynthesis' in window)) {
      this._setBtnState(btn, null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    const voice = this._pickBestNaturalVoice(accent);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = accent === 'uk' ? 'en-GB' : 'en-US';
    }
    utter.rate = rate;
    utter.pitch = 1.0;

    utter.onstart = () => this._setBtnState(btn, 'is-playing');
    utter.onend = () => {
      this._setBtnState(btn, null);
      if (this.activeBtn === btn) this.activeBtn = null;
    };
    utter.onerror = () => {
      this._setBtnState(btn, null);
      if (this.activeBtn === btn) this.activeBtn = null;
    };
    window.speechSynthesis.speak(utter);
  },

  /**
   * Instant zero-delay pronunciation.
   */
  speak(text, options = {}) {
    if (!text) return;

    const btn = options.btn || null;
    const isSameBtnPlaying = btn && this.activeBtn === btn;
    this.stop();
    if (isSameBtnPlaying && !options.force) return;

    const accent = options.accent || this.settings.accent || 'us';
    const rate = this.settings.rate || 1.0;
    const type = options.type || 'vocab';
    const id = options.id || null;
    const key = this._cacheKey(text, type, id, accent);
    const cleanSpeechText = this._cleanSpeech(text);

    this.activeBtn = btn;

    // 1. ZERO-DELAY PATH: Already preloaded in RAM!
    if (this.memBlobUrls[key]) {
      this._playUrlNow(this.memBlobUrls[key], rate, btn).catch(() => {
        this._speakWebSpeechNow(cleanSpeechText, accent, rate, btn);
      });
      return;
    }

    // 2. FAST RACE PATH (max 260ms): If native MP3 resolves immediately (from Cache API or fast network),
    // play it; otherwise speak immediately with Natural Voice while MP3 finishes caching for next time!
    const prefetchPromise = this.prefetch(text, { type, id, accent });
    const timeoutPromise = new Promise(resolve => setTimeout(() => resolve('TIMEOUT'), 260));

    Promise.race([prefetchPromise, timeoutPromise]).then((res) => {
      // Ignore if another speak() call already superseded this one
      if (this.activeBtn !== btn) return;

      if (res && res !== 'TIMEOUT') {
        this._playUrlNow(res, rate, btn).catch(() => {
          this._speakWebSpeechNow(cleanSpeechText, accent, rate, btn);
        });
      } else {
        this._speakWebSpeechNow(cleanSpeechText, accent, rate, btn);
      }
    });
  }
};

// Start loading settings & voices immediately
AudioEngine.init();

const AUDIO_SPEAKER_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;

function speakText(event, text, type = 'vocab', id = '') {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  const btn = event ? event.currentTarget : null;
  AudioEngine.speak(text, { type, id: id || undefined, btn, force: true });
}

window.AudioEngine = AudioEngine;
window.speakText = speakText;
window.AUDIO_SPEAKER_SVG = AUDIO_SPEAKER_SVG;
