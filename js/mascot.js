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
  _quoteIdx: 0,
  _contextQuotes: [],
  _els: {},

  _buildSvg() {
    return `
      <svg class="mascot-svg" viewBox="0 0 180 190" width="152" height="160" xmlns="http://www.w3.org/2000/svg" aria-label="Maskot Robot English Master">
        <defs>
          <!-- Glossy pearl body & head gradients -->
          <radialGradient id="rb-head-grad" cx="35%" cy="25%" r="75%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#e8f1ff"/>
            <stop offset="88%" stop-color="#bfd4f5"/>
            <stop offset="100%" stop-color="#94b3e8"/>
          </radialGradient>
          <radialGradient id="rb-body-grad" cx="35%" cy="25%" r="75%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="60%" stop-color="#dce8fc"/>
            <stop offset="100%" stop-color="#9db8e8"/>
          </radialGradient>
          <linearGradient id="rb-visor-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0a1630"/>
            <stop offset="55%" stop-color="#112247"/>
            <stop offset="100%" stop-color="#0b1733"/>
          </linearGradient>
          <linearGradient id="rb-visor-rim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#60a5fa"/>
            <stop offset="50%" stop-color="#818cf8"/>
            <stop offset="100%" stop-color="#22d3ee"/>
          </linearGradient>
          <radialGradient id="rb-orb-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fef9c3"/>
            <stop offset="50%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </radialGradient>
          <linearGradient id="rb-flame-outer" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="55%" stop-color="#6366f1"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="rb-flame-inner" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="65%" stop-color="#67e8f9"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="rb-core-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#22d3ee"/>
            <stop offset="100%" stop-color="#3b82f6"/>
          </linearGradient>
          <filter id="rb-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="rb-glow-gold" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.8" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- Ambient floor shadow pulse -->
        <ellipse class="rb-shadow" cx="90" cy="180" rx="28" ry="6" fill="rgba(56, 189, 248, 0.28)"/>

        <!-- Sparkle burst particles (animated on click/happy) -->
        <g class="rb-sparkles" id="rb-sparkles">
          <path class="rb-spark s1" d="M24 52 L27 45 L30 52 L37 55 L30 58 L27 65 L24 58 L17 55 Z" fill="#fde047"/>
          <path class="rb-spark s2" d="M150 42 L152 36 L154 42 L160 44 L154 46 L152 52 L150 46 L144 44 Z" fill="#38bdf8"/>
          <circle class="rb-spark s3" cx="34" cy="96" r="3.2" fill="#a78bfa"/>
          <circle class="rb-spark s4" cx="152" cy="94" r="2.8" fill="#67e8f9"/>
        </g>

        <!-- Whole Floating Robot Group -->
        <g class="rb-float" id="rb-float">
          <!-- Jet Thruster Flame -->
          <g class="rb-thruster">
            <path class="rb-flame-o" d="M77 148 Q90 184 103 148 Z" fill="url(#rb-flame-outer)"/>
            <path class="rb-flame-i" d="M82 148 Q90 172 98 148 Z" fill="url(#rb-flame-inner)"/>
            <ellipse cx="90" cy="147" rx="12" ry="4" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.5"/>
          </g>

          <!-- Left Arm (gentle bob) -->
          <g class="rb-arm-left">
            <rect x="44" y="106" width="15" height="30" rx="7.5" transform="rotate(16 51 121)" fill="url(#rb-body-grad)" stroke="#8faee3" stroke-width="1.4"/>
            <circle cx="46" cy="133" r="6" fill="#e0edff" stroke="#8faee3" stroke-width="1.3"/>
          </g>

          <!-- Right Arm (interactive waving hand!) -->
          <g class="rb-arm-right" id="rb-arm-right">
            <rect x="122" y="104" width="15" height="31" rx="7.5" transform="rotate(-24 129 119)" fill="url(#rb-body-grad)" stroke="#8faee3" stroke-width="1.4"/>
            <!-- Cute waving palm + fingers -->
            <g transform="translate(136, 98) rotate(-20)">
              <circle cx="0" cy="0" r="7.2" fill="#eef5ff" stroke="#8faee3" stroke-width="1.3"/>
              <circle cx="-4" cy="-6" r="2.3" fill="#ffffff" stroke="#8faee3" stroke-width="1"/>
              <circle cx="0.5" cy="-7.5" r="2.4" fill="#ffffff" stroke="#8faee3" stroke-width="1"/>
              <circle cx="5" cy="-5.5" r="2.2" fill="#ffffff" stroke="#8faee3" stroke-width="1"/>
            </g>
          </g>

          <!-- Chibi Rounded Torso -->
          <g class="rb-torso">
            <rect x="61" y="100" width="58" height="48" rx="22" fill="url(#rb-body-grad)" stroke="#8faee3" stroke-width="1.6"/>
            <!-- Soft top gloss on torso -->
            <path d="M73 107 Q90 103 107 107" stroke="rgba(255,255,255,0.85)" stroke-width="3" stroke-linecap="round" fill="none"/>
            <!-- Glowing Chest Core Shield -->
            <rect x="78" y="114" width="24" height="20" rx="8" fill="#0f172a" stroke="#60a5fa" stroke-width="1.4"/>
            <path d="M84 121 L90 129 L96 121" fill="none" stroke="url(#rb-core-grad)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
          </g>

          <!-- Neck shadow -->
          <rect x="79" y="94" width="22" height="10" rx="5" fill="#1e293b"/>

          <!-- Head Group (tracks cursor subtly) -->
          <g class="rb-head" id="rb-head">
            <!-- Bouncy Antenna -->
            <g class="rb-antenna" id="rb-antenna">
              <line x1="90" y1="30" x2="90" y2="17" stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round"/>
              <circle class="rb-orb" cx="90" cy="14" r="6.8" fill="url(#rb-orb-grad)" filter="url(#rb-glow-gold)"/>
              <circle cx="88" cy="12" r="2" fill="#ffffff" opacity="0.9"/>
            </g>

            <!-- Cute Ear-Pods -->
            <rect x="33" y="55" width="11" height="24" rx="5.5" fill="url(#rb-visor-rim)" stroke="#e0edff" stroke-width="1.5"/>
            <rect x="136" y="55" width="11" height="24" rx="5.5" fill="url(#rb-visor-rim)" stroke="#e0edff" stroke-width="1.5"/>

            <!-- Main Rounded Helmet Head -->
            <rect x="41" y="29" width="98" height="72" rx="34" fill="url(#rb-head-grad)" stroke="#8faee3" stroke-width="1.8"/>
            <!-- Specular top forehead highlight -->
            <ellipse cx="74" cy="40" rx="22" ry="5.5" fill="rgba(255,255,255,0.88)" transform="rotate(-6 74 40)"/>

            <!-- Sapphire Visor Screen -->
            <rect x="52" y="42" width="76" height="48" rx="21" fill="url(#rb-visor-grad)" stroke="url(#rb-visor-rim)" stroke-width="2.2"/>
            <!-- Glass diagonal sheen -->
            <path d="M62 47 L78 47 L64 84 L56 84 Z" fill="rgba(255,255,255,0.06)"/>

            <!-- Expressive LED Face (tracks cursor smoothly) -->
            <g class="rb-face" id="rb-face">
              <!-- Rosy Blush Cheeks -->
              <ellipse class="rb-blush" cx="65" cy="74" rx="6.5" ry="3.4" fill="#fb7185" opacity="0.28"/>
              <ellipse class="rb-blush" cx="115" cy="74" rx="6.5" ry="3.4" fill="#fb7185" opacity="0.28"/>

              <!-- Left Eye -->
              <g class="rb-eye-left" id="rb-eye-left">
                <!-- Normal glowing eye -->
                <g class="eye-normal">
                  <ellipse cx="73" cy="63" rx="6.8" ry="8.2" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="73" cy="63" rx="5.2" ry="6.6" fill="#67e8f9"/>
                  <circle cx="71" cy="59.5" r="2.3" fill="#ffffff"/>
                  <circle cx="75.5" cy="66" r="1.1" fill="#ffffff" opacity="0.85"/>
                </g>
                <!-- Happy arc eye ( ^ ) -->
                <path class="eye-happy" d="M65.5 65.5 Q73 55 80.5 65.5" fill="none" stroke="#67e8f9" stroke-width="3.6" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
              </g>

              <!-- Right Eye -->
              <g class="rb-eye-right" id="rb-eye-right">
                <!-- Normal glowing eye -->
                <g class="eye-normal">
                  <ellipse cx="107" cy="63" rx="6.8" ry="8.2" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="107" cy="63" rx="5.2" ry="6.6" fill="#67e8f9"/>
                  <circle cx="105" cy="59.5" r="2.3" fill="#ffffff"/>
                  <circle cx="109.5" cy="66" r="1.1" fill="#ffffff" opacity="0.85"/>
                </g>
                <!-- Wink eye ( < ) -->
                <path class="eye-wink" d="M113 58 L103 63.5 L113 68.5" fill="none" stroke="#67e8f9" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
                <!-- Happy arc eye ( ^ ) -->
                <path class="eye-happy" d="M99.5 65.5 Q107 55 114.5 65.5" fill="none" stroke="#67e8f9" stroke-width="3.6" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
              </g>

              <!-- Cute Mouth -->
              <g class="rb-mouth">
                <!-- Normal gentle smile -->
                <path class="mouth-normal" d="M83 74.5 Q90 80.5 97 74.5" fill="none" stroke="#67e8f9" stroke-width="2.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <!-- Big cheerful open smile (when winking/happy) -->
                <path class="mouth-happy" d="M81.5 73 Q90 84.5 98.5 73 Z" fill="#67e8f9" filter="url(#rb-glow-cyan)"/>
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

      // Welcome wave & wink right after mounting!
      setTimeout(() => this.triggerWave('wink'), 450);
    }

    this.refreshContext();
  },

  async refreshContext() {
    try {
      const [profile, streak, quest] = await Promise.all([
        typeof getSetting === 'function' ? getSetting('user_profile') : null,
        typeof getSetting === 'function' ? getSetting('streak_count', 0) : 0,
        typeof getSetting === 'function' ? getSetting('daily_quest_state') : null
      ]);

      const rawName = (profile?.name || '').trim();
      const firstName = rawName && rawName !== 'Pelajar English Master'
        ? rawName.split(/\s+/)[0]
        : 'Sobat English';

      const greetingTitle = document.getElementById('hero-greeting-title');
      if (greetingTitle) {
        greetingTitle.textContent = `Hai, ${firstName}!`;
      }

      const hour = new Date().getHours();
      const timeGreet = hour < 11 ? 'Good morning!' : (hour < 15 ? 'Good afternoon!' : (hour < 19 ? 'Good evening!' : 'Semangat belajar malam!'));

      const missions = Array.isArray(quest?.missions) ? quest.missions : [];
      const doneCount = missions.filter(m => (m.current || 0) >= (m.target || 1)).length;

      const quotes = [
        `${timeGreet} Siap belajar hari ini?`
      ];

      if (missions.length > 0 && doneCount === missions.length) {
        quotes.push('Semua tantangan hari ini beres! Keren banget!');
      } else if (doneCount > 0) {
        quotes.push(`${doneCount} dari ${missions.length} tantangan selesai! Sedikit lagi!`);
      } else {
        quotes.push('Yuk selesaikan tantangan harianmu hari ini!');
      }

      if (streak >= 3) {
        quotes.push(`Streak kamu sudah ${streak} hari berturut-turut! Pertahankan!`);
      }

      quotes.push(
        'Tip: Klik kosakata atau balik flashcard untuk dengar pengucapan native.',
        'Practice 10 minutes a day beats 2 hours once a week!',
        'Coba tonton 1 video Listening hari ini untuk melatih telinga.',
        'Every expert was once a beginner. Keep going!'
      );

      this._contextQuotes = quotes;
      this._quoteIdx = 0;
      this.setSpeech(quotes[0], false);
    } catch (e) {}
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

  triggerWave(mood = 'wink') {
    const svg = this._els.svg;
    if (!svg) return;
    clearTimeout(this._moodTimer);

    svg.classList.remove('is-waving', 'is-winking', 'is-happy', 'is-jumping');
    void svg.offsetWidth;

    svg.classList.add('is-waving');
    if (mood === 'happy') {
      svg.classList.add('is-happy', 'is-jumping');
    } else {
      svg.classList.add('is-winking');
    }

    this._moodTimer = setTimeout(() => {
      svg.classList.remove('is-waving', 'is-winking', 'is-happy', 'is-jumping');
    }, 1700);
  },

  onInteract() {
    this._tapCount++;
    const mood = this._tapCount % 2 === 0 ? 'happy' : 'wink';
    this.triggerWave(mood);

    if (this._contextQuotes.length > 0) {
      this._quoteIdx = (this._quoteIdx + 1) % this._contextQuotes.length;
      this.setSpeech(this._contextQuotes[this._quoteIdx], true);
    }
  },

  _bindEvents() {
    const stage = this._els.stage;
    const bubbleBox = this._els.bubbleBox;

    if (stage) {
      stage.addEventListener('click', () => this.onInteract());
      stage.addEventListener('mouseenter', () => {
        if (!this._els.svg?.classList.contains('is-waving')) {
          this.triggerWave('wink');
        }
      });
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
        if (svg && !document.hidden && !svg.classList.contains('is-happy') && !svg.classList.contains('is-winking')) {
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
