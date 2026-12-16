/**
 * English Master - Interactive Chibi Robot Mascot ("Emby")
 * - Layered 2.5D glossy SVG with spring-physics cursor/touch eye-tracking
 * - Natural blinking, winking, happy squint-smile, blushing cheeks, waving hand & jet thruster
 * - Dynamic bilingual speech bubble synced with profile name, streak & Daily Quest progress
 * - Zero external dependencies, 100% offline-first, pauses automatically when tab is hidden
 */

const RobotMascot = {
  _mounted: false,
  _rafId: null,
  _blinkTimer: null,
  _moodTimer: null,
  _targetX: 0,
  _targetY: 0,
  _currX: 0,
  _currY: 0,
  _tapCount: 0,
  _firstName: 'Sobat',
  _streak: 0,
  _sulkyMode: null, // null | 'sad' | 'angry'
  _sulkyMissedDays: 0,
  _activePool: [],
  _currentStory: null,
  _stepIndex: 0,
  _usedStoryIds: new Set(),
  _els: {},

  _buildSvg() {
    return `
      <svg class="mascot-svg" viewBox="0 0 184 192" width="152" height="158" xmlns="http://www.w3.org/2000/svg" aria-label="Maskot Robot English Master">
        <defs>
          <!-- Crisp pearl-white armor gradients with strong depth -->
          <linearGradient id="rb-head-grad" x1="20%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="52%" stop-color="#eef5ff"/>
            <stop offset="85%" stop-color="#c7dcfb"/>
            <stop offset="100%" stop-color="#93b7f2"/>
          </linearGradient>
          <linearGradient id="rb-body-grad" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="58%" stop-color="#e2eeff"/>
            <stop offset="100%" stop-color="#9cbdf2"/>
          </linearGradient>
          <linearGradient id="rb-visor-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#071229"/>
            <stop offset="50%" stop-color="#0e2046"/>
            <stop offset="100%" stop-color="#08142e"/>
          </linearGradient>
          <linearGradient id="rb-accent-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="50%" stop-color="#3b82f6"/>
            <stop offset="100%" stop-color="#6366f1"/>
          </linearGradient>
          <linearGradient id="rb-flame-outer" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="55%" stop-color="#6366f1"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="rb-flame-inner" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#67e8f9"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </linearGradient>
          <filter id="rb-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="rb-glow-pink" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="rb-glow-gold" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.6" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="rb-glow-red" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.6" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- Ambient floor shadow pulse -->
        <ellipse class="rb-shadow" cx="92" cy="184" rx="34" ry="7" fill="rgba(56, 189, 248, 0.34)"/>

        <!-- Sparkle burst particles (animated on click/mood) -->
        <g class="rb-sparkles" id="rb-sparkles">
          <path class="rb-spark s1" d="M22 40 L25 32 L28 40 L36 43 L28 46 L25 54 L22 46 L14 43 Z" fill="#fde047"/>
          <path class="rb-spark s2" d="M158 32 L160.5 25 L163 32 L170 34.5 L163 37 L160.5 44 L158 37 L151 34.5 Z" fill="#38bdf8"/>
          <circle class="rb-spark s3" cx="26" cy="96" r="3.4" fill="#a78bfa"/>
          <circle class="rb-spark s4" cx="160" cy="96" r="3" fill="#fb7185"/>
        </g>

        <!-- Whole Floating Robot Group -->
        <g class="rb-float" id="rb-float">
          <!-- Thicker, bolder Jet Thruster & Plasma Flame -->
          <g class="rb-thruster">
            <path class="rb-flame-o" d="M71 146 Q92 194 113 146 Z" fill="url(#rb-flame-outer)"/>
            <path class="rb-flame-i" d="M78 146 Q92 178 106 146 Z" fill="url(#rb-flame-inner)"/>
            <!-- Chunky rocket nozzle -->
            <path d="M72 138 L76 149 L108 149 L112 138 Z" fill="#1e293b" stroke="#1e3a6d" stroke-width="2.4" stroke-linejoin="round"/>
            <line x1="79" y1="145.5" x2="105" y2="145.5" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
          </g>

          <!-- Left Arm (100% symmetrical local-space arm + seamless unified round palm) -->
          <g class="rb-arm-left">
            <g transform="translate(54, 105) rotate(18)">
              <!-- Unified outer stroke layer (same depth plane for arm + palm) -->
              <rect x="-7" y="-2" width="14" height="23" rx="7" fill="#1e3a6d" stroke="#1e3a6d" stroke-width="4.6"/>
              <circle cx="0" cy="23" r="8" fill="#1e3a6d" stroke="#1e3a6d" stroke-width="4.6"/>
              <!-- Unified glossy body fill (no harsh seam cutting between arm & palm) -->
              <rect x="-7" y="-2" width="14" height="23" rx="7" fill="url(#rb-body-grad)"/>
              <circle cx="0" cy="23" r="8" fill="url(#rb-body-grad)"/>
              <!-- Subtle wrist cuff wrapping cleanly across the joint -->
              <rect x="-6.6" y="12.5" width="13.2" height="4" rx="2" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="1.3"/>
              <!-- Soft specular highlight -->
              <ellipse cx="-2.4" cy="20.8" rx="2.4" ry="1.4" transform="rotate(-25 -2.4 20.8)" fill="#ffffff" opacity="0.88"/>
            </g>
          </g>

          <!-- Right Arm (exact mirror of left arm; lifts up & keeps waving while clicked!) -->
          <g class="rb-arm-right" id="rb-arm-right">
            <g class="rb-arm-right-wave">
              <g transform="translate(130, 105) rotate(-18)">
                <!-- Unified outer stroke layer (same depth plane for arm + palm) -->
                <rect x="-7" y="-2" width="14" height="23" rx="7" fill="#1e3a6d" stroke="#1e3a6d" stroke-width="4.6"/>
                <circle cx="0" cy="23" r="8" fill="#1e3a6d" stroke="#1e3a6d" stroke-width="4.6"/>
                <!-- Unified glossy body fill -->
                <rect x="-7" y="-2" width="14" height="23" rx="7" fill="url(#rb-body-grad)"/>
                <circle cx="0" cy="23" r="8" fill="url(#rb-body-grad)"/>
                <!-- Subtle wrist cuff wrapping cleanly across the joint -->
                <rect x="-6.6" y="12.5" width="13.2" height="4" rx="2" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="1.3"/>
                <!-- Soft specular highlight -->
                <ellipse cx="-2.4" cy="20.8" rx="2.4" ry="1.4" transform="rotate(-25 -2.4 20.8)" fill="#ffffff" opacity="0.88"/>
              </g>
            </g>
          </g>

          <!-- Iconic Tapered Chibi Torso -->
          <g class="rb-torso">
            <!-- Dark tech collar -->
            <rect x="74" y="88" width="36" height="12" rx="6" fill="#0f172a" stroke="#1e3a6d" stroke-width="2"/>
            <!-- Main sculpted chest/body -->
            <path d="M62 104 C62 95 72 93 92 93 C112 93 122 95 122 104 L117 131 C115 140 106 143 92 143 C78 143 69 140 67 131 Z" fill="url(#rb-body-grad)" stroke="#1e3a6d" stroke-width="2.6" stroke-linejoin="round"/>
            <!-- Crisp shoulder highlight -->
            <path d="M72 99 Q92 95 112 99" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.9"/>
            <!-- Iconic Glowing Chest Core Panel -->
            <path d="M77 107 L107 107 L103 129 Q92 134 81 129 Z" fill="#0b1733" stroke="#1e3a6d" stroke-width="2" stroke-linejoin="round"/>
            <path d="M84 114 L92 123 L100 114" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
            <circle cx="92" cy="113" r="2" fill="#fde047"/>
          </g>

          <!-- Sleek Head Group (no antenna, clean iconic silhouette) -->
          <g class="rb-head" id="rb-head">
            <!-- Iconic Glowing Headphone Ear-Pods -->
            <g class="rb-ears">
              <rect x="30" y="43" width="13" height="28" rx="6.5" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="2.4"/>
              <line x1="35" y1="50" x2="35" y2="64" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round"/>
              <rect x="141" y="43" width="13" height="28" rx="6.5" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="2.4"/>
              <line x1="149" y1="50" x2="149" y2="64" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round"/>
            </g>

            <!-- Sculpted Rounded Helmet Head with crisp dark-navy outline -->
            <rect x="40" y="19" width="104" height="74" rx="34" fill="url(#rb-head-grad)" stroke="#1e3a6d" stroke-width="2.8"/>
            <!-- Sleek blue accent brow stripe on top of helmet -->
            <path d="M74 23 Q92 19 110 23" fill="none" stroke="url(#rb-accent-blue)" stroke-width="3.6" stroke-linecap="round"/>
            <!-- Crisp white glossy forehead highlight -->
            <ellipse cx="70" cy="31" rx="16" ry="4.2" fill="#ffffff" opacity="0.92" transform="rotate(-10 70 31)"/>

            <!-- Bold Sapphire Visor Screen -->
            <rect x="51" y="32" width="82" height="51" rx="22" fill="url(#rb-visor-grad)" stroke="url(#rb-accent-blue)" stroke-width="2.8"/>
            <rect x="54" y="35" width="76" height="45" rx="19" fill="none" stroke="rgba(103, 232, 249, 0.25)" stroke-width="1.2"/>
            <!-- Crisp glass sheen -->
            <path d="M62 37 L79 37 L64 77 L55 77 Z" fill="rgba(255,255,255,0.07)"/>

            <!-- Super Expressive LED Face (6 distinct moods + cursor tracking!) -->
            <g class="rb-face" id="rb-face">
              <!-- Cute Rosy Blush Cheeks -->
              <ellipse class="rb-blush" cx="65" cy="67" rx="6.8" ry="3.5" fill="#fb7185" opacity="0.32"/>
              <ellipse class="rb-blush" cx="119" cy="67" rx="6.8" ry="3.5" fill="#fb7185" opacity="0.32"/>

              <!-- Left Eye -->
              <g class="rb-eye-left" id="rb-eye-left">
                <g class="eye-normal">
                  <ellipse cx="74" cy="55" rx="7.4" ry="8.8" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="74" cy="55" rx="5.8" ry="7.2" fill="#67e8f9"/>
                  <circle cx="71.6" cy="51.2" r="2.6" fill="#ffffff"/>
                  <circle cx="76.5" cy="58.2" r="1.2" fill="#ffffff" opacity="0.9"/>
                </g>
                <path class="eye-happy" d="M66 58 Q74 46.5 82 58" fill="none" stroke="#67e8f9" stroke-width="3.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="eye-star" d="M74 45 L76.6 51.4 L83.5 52 L78.2 56.6 L79.8 63.4 L74 59.8 L68.2 63.4 L69.8 56.6 L64.5 52 L71.4 51.4 Z" fill="#fde047" filter="url(#rb-glow-gold)"/>
                <path class="eye-love" d="M74 63 C74 63 64.5 57.5 64.5 51.8 C64.5 48.2 67.3 46 70.2 46 C72.2 46 73.5 47.2 74 48.6 C74.5 47.2 75.8 46 77.8 46 C80.7 46 83.5 48.2 83.5 51.8 C83.5 57.5 74 63 74 63 Z" fill="#fb7185" filter="url(#rb-glow-pink)"/>
                <g class="eye-surprised">
                  <circle cx="74" cy="55" r="9.2" fill="none" stroke="#67e8f9" stroke-width="3" filter="url(#rb-glow-cyan)"/>
                  <circle cx="74" cy="55" r="3.6" fill="#ffffff"/>
                </g>
                <!-- Sad droopy watery eye + shiny tear drop -->
                <g class="eye-sad">
                  <path d="M65 56 Q73 50 82 53" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="74" cy="58.5" rx="6.2" ry="5.4" fill="#38bdf8" opacity="0.9" filter="url(#rb-glow-cyan)"/>
                  <circle cx="72" cy="56.8" r="2.2" fill="#ffffff"/>
                  <path class="rb-tear" d="M68.5 64.5 Q66.5 68.5 68.5 70.5 Q70.5 68.5 68.5 64.5 Z" fill="#7dd3fc"/>
                </g>
                <!-- Angry sharp furrowed red-orange LED eye -->
                <g class="eye-angry">
                  <path d="M65 49 L82 56 L77 62 Q70 63 66 57 Z" fill="#f97316" filter="url(#rb-glow-red)"/>
                  <path d="M65 49 L83 56.5" fill="none" stroke="#fecaca" stroke-width="2.6" stroke-linecap="round"/>
                  <circle cx="74" cy="57.2" r="2" fill="#fff7ed"/>
                </g>
              </g>

              <!-- Right Eye -->
              <g class="rb-eye-right" id="rb-eye-right">
                <g class="eye-normal">
                  <ellipse cx="110" cy="55" rx="7.4" ry="8.8" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="110" cy="55" rx="5.8" ry="7.2" fill="#67e8f9"/>
                  <circle cx="107.6" cy="51.2" r="2.6" fill="#ffffff"/>
                  <circle cx="112.5" cy="58.2" r="1.2" fill="#ffffff" opacity="0.9"/>
                </g>
                <path class="eye-wink" d="M116.5 49.5 L105.5 55.5 L116.5 61" fill="none" stroke="#67e8f9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
                <path class="eye-happy" d="M102 58 Q110 46.5 118 58" fill="none" stroke="#67e8f9" stroke-width="3.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="eye-star" d="M110 45 L112.6 51.4 L119.5 52 L114.2 56.6 L115.8 63.4 L110 59.8 L104.2 63.4 L105.8 56.6 L100.5 52 L107.4 51.4 Z" fill="#fde047" filter="url(#rb-glow-gold)"/>
                <path class="eye-love" d="M110 63 C110 63 100.5 57.5 100.5 51.8 C100.5 48.2 103.3 46 106.2 46 C108.2 46 109.5 47.2 110 48.6 C110.5 47.2 111.8 46 113.8 46 C116.7 46 119.5 48.2 119.5 51.8 C119.5 57.5 110 63 110 63 Z" fill="#fb7185" filter="url(#rb-glow-pink)"/>
                <g class="eye-surprised">
                  <circle cx="110" cy="55" r="9.2" fill="none" stroke="#67e8f9" stroke-width="3" filter="url(#rb-glow-cyan)"/>
                  <circle cx="110" cy="55" r="3.6" fill="#ffffff"/>
                </g>
                <!-- Sad droopy watery eye + shiny tear drop -->
                <g class="eye-sad">
                  <path d="M102 53 Q111 50 119 56" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="110" cy="58.5" rx="6.2" ry="5.4" fill="#38bdf8" opacity="0.9" filter="url(#rb-glow-cyan)"/>
                  <circle cx="108" cy="56.8" r="2.2" fill="#ffffff"/>
                  <path class="rb-tear" d="M115.5 64.5 Q113.5 68.5 115.5 70.5 Q117.5 68.5 115.5 64.5 Z" fill="#7dd3fc"/>
                </g>
                <!-- Angry sharp furrowed red-orange LED eye -->
                <g class="eye-angry">
                  <path d="M119 49 L102 56 L107 62 Q114 63 118 57 Z" fill="#f97316" filter="url(#rb-glow-red)"/>
                  <path d="M119 49 L101 56.5" fill="none" stroke="#fecaca" stroke-width="2.6" stroke-linecap="round"/>
                  <circle cx="110" cy="57.2" r="2" fill="#fff7ed"/>
                </g>
              </g>

              <!-- Cute anime anger mark on upper-right forehead when angry -->
              <g class="rb-anger-mark" transform="translate(124, 30)">
                <path d="M-5 -2 Q-2 -2 -2 -5 M2 -5 Q2 -2 5 -2 M-5 2 Q-2 2 -2 5 M2 5 Q2 2 5 2" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" filter="url(#rb-glow-red)"/>
              </g>

              <!-- Cool Neon Sunglasses overlay (for 'cool' mood) -->
              <g class="eye-cool">
                <rect x="61" y="47" width="27" height="15" rx="5" fill="#06b6d4" stroke="#e0f2fe" stroke-width="2" filter="url(#rb-glow-cyan)"/>
                <rect x="96" y="47" width="27" height="15" rx="5" fill="#06b6d4" stroke="#e0f2fe" stroke-width="2" filter="url(#rb-glow-cyan)"/>
                <line x1="88" y1="53" x2="96" y2="53" stroke="#e0f2fe" stroke-width="2.6"/>
                <line x1="67" y1="51" x2="73" y2="58" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
                <line x1="102" y1="51" x2="108" y2="58" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
              </g>

              <!-- Cute Varied Mouths -->
              <g class="rb-mouth">
                <path class="mouth-normal" d="M84.5 67.5 Q92 74 99.5 67.5" fill="none" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="mouth-happy" d="M83 65.5 Q92 78 101 65.5 Z" fill="#67e8f9" filter="url(#rb-glow-cyan)"/>
                <circle class="mouth-surprised" cx="92" cy="70.5" r="4.2" fill="none" stroke="#67e8f9" stroke-width="2.8" filter="url(#rb-glow-cyan)"/>
                <path class="mouth-cool" d="M84 70 Q93 72 101 66.5" fill="none" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="mouth-sad" d="M84.5 73 Q92 67 99.5 73" fill="none" stroke="#7dd3fc" stroke-width="2.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="mouth-angry" d="M83 72 L87.5 68.5 L92 72 L96.5 68.5 L101 72" fill="none" stroke="#fb7185" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-red)"/>
              </g>
            </g>
          </g>
        </g>
      </svg>
    `;
  },

  mount(containerId = 'mascot-stage') {
    const stage = document.getElementById(containerId);
    if (!stage) return;

    if (!this._mounted) {
      stage.innerHTML = this._buildSvg();
      this._els = {
        stage,
        svg: stage.querySelector('.mascot-svg'),
        head: document.getElementById('rb-head'),
        face: document.getElementById('rb-face'),
        antenna: document.getElementById('rb-antenna'),
        bubble: document.getElementById('mascot-bubble-text'),
        bubbleBox: document.getElementById('mascot-bubble')
      };
      this._mounted = true;
      this._bindEvents();
      this._startBlinkLoop();
      this._startPhysicsLoop();
    }

    this.refreshContext();
  },

  _formatLine(raw) {
    return String(raw || '')
      .replace(/\{name\}/g, this._firstName || 'Sobat')
      .replace(/\{streak\}/g, String(this._streak || 0))
      .replace(/\{missed\}/g, String(this._sulkyMissedDays || 1));
  },

  _getTimeBucket() {
    const h = new Date().getHours();
    if (h < 5) return 'dini_hari';
    if (h < 11) return 'pagi';
    if (h < 15) return 'siang';
    if (h < 18) return 'sore';
    if (h < 22) return 'malam';
    return 'larut';
  },

  _pickNextStory(pool) {
    if (!Array.isArray(pool) || pool.length === 0) return null;
    const unseen = pool.filter((s) => !this._usedStoryIds.has(s.id));
    const candidates = unseen.length > 0 ? unseen : pool;
    if (unseen.length === 0) {
      pool.forEach((s) => this._usedStoryIds.delete(s.id));
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    if (chosen?.id) this._usedStoryIds.add(chosen.id);
    return chosen;
  },

  _applyStep(step, { animateBubble = true, allowWave = true } = {}) {
    if (!step) return;
    const svg = this._els.svg;
    const text = this._formatLine(step.text);
    this.setSpeech(text, animateBubble);

    if (!svg) return;
    clearTimeout(this._moodTimer);

    const allMoodClasses = [
      'is-winking', 'is-happy', 'is-star', 'is-love',
      'is-surprised', 'is-cool', 'is-sad', 'is-angry', 'is-jumping', 'is-shaking'
    ];
    svg.classList.remove(...allMoodClasses);
    void svg.offsetWidth;

    const mood = step.mood || 'normal';
    const classMap = {
      wink: ['is-winking'],
      happy: ['is-happy', 'is-jumping'],
      star: ['is-star', 'is-jumping'],
      love: ['is-love'],
      surprised: ['is-surprised', 'is-jumping'],
      cool: ['is-cool'],
      sad: ['is-sad'],
      angry: ['is-angry'],
      normal: []
    };
    const nextClasses = classMap[mood] || [];
    if (nextClasses.length > 0) svg.classList.add(...nextClasses);

    if (step.shake) {
      svg.classList.add('is-shaking');
      setTimeout(() => svg.classList.remove('is-shaking'), 480);
    }

    // Keep arm raised & waving smoothly if step wants wave & user interacted
    if (allowWave && step.wave) {
      svg.classList.add('is-waving');
    } else {
      svg.classList.remove('is-waving');
    }

    // If this step forgives sulky mode, persist forgiven state & switch pool to normal!
    if (step.forgive) {
      this._sulkyMode = null;
      if (typeof getSetting === 'function' && typeof setSetting === 'function') {
        getSetting('mascot_sulky_state').then((st) => {
          if (st) setSetting('mascot_sulky_state', { ...st, forgiven: true });
        }).catch(() => {});
      }
      this._activePool = this._buildNormalPool();
    }

    // Sad & Angry stay persistent until user clicks/coaxes; positive moods relax back to calm idle after 2.4s
    const isPersistent = mood === 'sad' || mood === 'angry';
    if (!isPersistent) {
      this._moodTimer = setTimeout(() => {
        svg.classList.remove('is-winking', 'is-happy', 'is-star', 'is-love', 'is-surprised', 'is-cool', 'is-jumping', 'is-waving');
      }, 2400);
    }
  },

  _buildNormalPool({ questDone = false } = {}) {
    const lib = window.MASCOT_DIALOGUES || {};
    const bucket = this._getTimeBucket();
    const isWeekend = [0, 6].includes(new Date().getDay());

    const pool = [];
    if (questDone && Array.isArray(lib.quest_done)) pool.push(...lib.quest_done);
    if (Array.isArray(lib[bucket])) pool.push(...lib[bucket]);
    if (this._streak >= 3 && Array.isArray(lib.streak)) pool.push(...lib.streak);
    if (isWeekend && Array.isArray(lib.weekend)) pool.push(...lib.weekend);
    return pool.length > 0 ? pool : (lib.malam || lib.pagi || []);
  },

  async refreshContext() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [profile, streak, quest, sulkyState, activityLog] = await Promise.all([
        typeof getSetting === 'function' ? getSetting('user_profile') : null,
        typeof getSetting === 'function' ? getSetting('streak_count', 0) : 0,
        typeof getSetting === 'function' ? getSetting('daily_quest_state') : null,
        typeof getSetting === 'function' ? getSetting('mascot_sulky_state') : null,
        typeof getActivityLog === 'function' ? getActivityLog() : {}
      ]);

      const rawName = (profile?.name || '').trim();
      const authMetaName = (window.CloudSync?.user?.user_metadata?.full_name || window.CloudSync?.user?.user_metadata?.name || '').trim();
      const effectiveName = (rawName && rawName !== 'Pelajar English Master') ? rawName : authMetaName;
      const firstName = effectiveName ? effectiveName.split(/\s+/)[0] : 'Sobat';

      this._firstName = firstName;
      this._streak = Number(streak) || 0;

      const greetingTitle = document.getElementById('hero-greeting-title');
      if (greetingTitle) {
        greetingTitle.textContent = `Hai, ${firstName === 'Sobat' ? 'Sobat English' : firstName}!`;
      }

      const lib = window.MASCOT_DIALOGUES || {};
      const studiedToday = (activityLog?.[today]?.total || 0) > 0;

      // Priority 1: Missed 1+ full days (Sad or Angry girlfriend-style sulky arc!)
      if (sulkyState && sulkyState.date === today && (sulkyState.missedDays || 0) >= 1 && !sulkyState.forgiven && !studiedToday) {
        this._sulkyMissedDays = sulkyState.missedDays;
        this._sulkyMode = sulkyState.missedDays >= 2 ? 'angry' : 'sad';
        this._activePool = this._sulkyMode === 'angry' ? (lib.sulky_angry || []) : (lib.sulky_sad || []);
        this._currentStory = this._pickNextStory(this._activePool);
        this._stepIndex = 0;
        if (this._currentStory?.steps?.[0]) {
          this._applyStep(this._currentStory.steps[0], { animateBubble: true, allowWave: false });
        }
        return;
      }

      // Auto-forgive if user already studied today
      if (sulkyState && sulkyState.date === today && !sulkyState.forgiven && studiedToday) {
        await setSetting('mascot_sulky_state', { ...sulkyState, forgiven: true });
      }

      this._sulkyMode = null;
      const missions = Array.isArray(quest?.missions) ? quest.missions : [];
      const questDone = missions.length > 0 && missions.every(m => (m.current || 0) >= (m.target || 1));

      this._activePool = this._buildNormalPool({ questDone });
      this._currentStory = this._pickNextStory(this._activePool);
      this._stepIndex = 0;

      // Show first line of the context-aware story with calm resting arms (waves when clicked!)
      if (this._currentStory?.steps?.[0]) {
        const firstStep = this._currentStory.steps[0];
        this._applyStep(firstStep, { animateBubble: false, allowWave: false });
      }
    } catch (e) {}
  },

  // Helper so user can preview ANY time-of-day or mood arc anytime via console:
  // RobotMascot.testScenario('dini_hari' | 'pagi' | 'siang' | 'sore' | 'malam' | 'larut' | 'sad' | 'angry' | 'quest_done' | 'streak')
  testScenario(key) {
    const lib = window.MASCOT_DIALOGUES || {};
    const map = {
      sad: 'sulky_sad',
      angry: 'sulky_angry'
    };
    const poolKey = map[key] || key;
    const pool = lib[poolKey];
    if (!Array.isArray(pool) || pool.length === 0) {
      this._sulkyMode = null;
      this.refreshContext();
      return;
    }
    this._sulkyMode = (key === 'sad' || key === 'angry') ? key : null;
    this._sulkyMissedDays = key === 'angry' ? 2 : 1;
    this._activePool = pool;
    this._currentStory = this._pickNextStory(pool);
    this._stepIndex = 0;
    if (this._currentStory?.steps?.[0]) {
      this._applyStep(this._currentStory.steps[0], { animateBubble: true, allowWave: false });
    }
  },

  testMood(mode) {
    this.testScenario(mode);
  },

  setSpeech(text, pop = true) {
    const el = this._els.bubble || document.getElementById('mascot-bubble-text');
    const box = this._els.bubbleBox || document.getElementById('mascot-bubble');
    if (!el) return;
    el.textContent = text;
    if (pop && box) {
      box.classList.remove('bubble-pop');
      void box.offsetWidth;
      box.classList.add('bubble-pop');
    }
  },

  onInteract() {
    this._tapCount++;
    if (!this._currentStory || !Array.isArray(this._currentStory.steps)) {
      this._activePool = this._buildNormalPool();
      this._currentStory = this._pickNextStory(this._activePool);
      this._stepIndex = 0;
    } else {
      this._stepIndex++;
      if (this._stepIndex >= this._currentStory.steps.length) {
        // Finished current story arc -> seamlessly start a fresh story from the pool!
        this._currentStory = this._pickNextStory(this._activePool);
        this._stepIndex = 0;
      }
    }

    const step = this._currentStory?.steps?.[this._stepIndex];
    if (step) {
      this._applyStep(step, { animateBubble: true, allowWave: true });
    }
  },

  _bindEvents() {
    const stage = this._els.stage;
    const bubbleBox = this._els.bubbleBox;

    if (stage) {
      stage.addEventListener('click', () => this.onInteract());
    }
    if (bubbleBox) {
      bubbleBox.addEventListener('click', () => this.onInteract());
    }

    // Smooth cursor / touch tracking relative to mascot position
    const handlePointer = (clientX, clientY) => {
      if (!this._els.stage) return;
      const rect = this._els.stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (clientX - cx) / 260;
      const dy = (clientY - cy) / 220;
      this._targetX = Math.max(-1, Math.min(1, dx));
      this._targetY = Math.max(-1, Math.min(1, dy));
    };

    window.addEventListener('mousemove', (e) => handlePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) {
        handlePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      this._targetX = 0;
      this._targetY = 0;
    });
  },

  _startBlinkLoop() {
    const scheduleNext = () => {
      const delay = 2600 + Math.random() * 2800;
      this._blinkTimer = setTimeout(() => {
        const svg = this._els.svg;
        const busy = svg && ['is-happy', 'is-winking', 'is-star', 'is-love', 'is-surprised', 'is-cool', 'is-sad', 'is-angry'].some(c => svg.classList.contains(c));
        if (svg && !document.hidden && !busy) {
          svg.classList.add('is-blinking');
          setTimeout(() => {
            svg.classList.remove('is-blinking');
            // 25% chance of an adorable quick double-blink
            if (Math.random() < 0.25) {
              setTimeout(() => {
                svg.classList.add('is-blinking');
                setTimeout(() => svg.classList.remove('is-blinking'), 130);
              }, 140);
            }
          }, 140);
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  },

  _startPhysicsLoop() {
    const step = () => {
      if (!document.hidden) {
        this._currX += (this._targetX - this._currX) * 0.12;
        this._currY += (this._targetY - this._currY) * 0.12;

        if (this._els.face) {
          const fx = (this._currX * 5.2).toFixed(2);
          const fy = (this._currY * 3.6).toFixed(2);
          this._els.face.setAttribute('transform', `translate(${fx}, ${fy})`);
        }
        if (this._els.head) {
          const hx = (this._currX * 2.2).toFixed(2);
          const hy = (this._currY * 1.6).toFixed(2);
          const rot = (this._currX * 4.2).toFixed(2);
          this._els.head.setAttribute('transform', `translate(${hx}, ${hy}) rotate(${rot} 90 70)`);
        }
        if (this._els.antenna) {
          const aRot = (-this._currX * 7.5).toFixed(2);
          this._els.antenna.setAttribute('transform', `rotate(${aRot} 90 30)`);
        }
      }
      this._rafId = requestAnimationFrame(step);
    };
    this._rafId = requestAnimationFrame(step);
  }
};

window.RobotMascot = RobotMascot;
