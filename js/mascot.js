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
      <svg class="mascot-svg" viewBox="0 0 190 196" width="156" height="162" xmlns="http://www.w3.org/2000/svg" aria-label="Maskot Robot English Master">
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
          <radialGradient id="rb-orb-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fef9c3"/>
            <stop offset="48%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#ea580c"/>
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
          <filter id="rb-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="rb-glow-gold" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- Ambient floor shadow pulse -->
        <ellipse class="rb-shadow" cx="92" cy="186" rx="30" ry="6.5" fill="rgba(56, 189, 248, 0.3)"/>

        <!-- Sparkle burst particles (animated on click/happy) -->
        <g class="rb-sparkles" id="rb-sparkles">
          <path class="rb-spark s1" d="M22 46 L25 38 L28 46 L36 49 L28 52 L25 60 L22 52 L14 49 Z" fill="#fde047"/>
          <path class="rb-spark s2" d="M162 34 L164.5 27 L167 34 L174 36.5 L167 39 L164.5 46 L162 39 L155 36.5 Z" fill="#38bdf8"/>
          <circle class="rb-spark s3" cx="28" cy="100" r="3.4" fill="#a78bfa"/>
          <circle class="rb-spark s4" cx="166" cy="102" r="3" fill="#67e8f9"/>
        </g>

        <!-- Whole Floating Robot Group -->
        <g class="rb-float" id="rb-float">
          <!-- Jet Thruster Flame -->
          <g class="rb-thruster">
            <path class="rb-flame-o" d="M77 154 Q92 192 107 154 Z" fill="url(#rb-flame-outer)"/>
            <path class="rb-flame-i" d="M83 154 Q92 178 101 154 Z" fill="url(#rb-flame-inner)"/>
            <!-- Sleek thruster nozzle -->
            <path d="M76 149 L80 156 L104 156 L108 149 Z" fill="#1e293b" stroke="#1e3a6d" stroke-width="2" stroke-linejoin="round"/>
            <line x1="82" y1="154" x2="102" y2="154" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          </g>

          <!-- Left Arm (natural resting pose, attached cleanly at left shoulder) -->
          <g class="rb-arm-left">
            <!-- Shoulder joint -->
            <circle cx="60" cy="116" r="7.5" fill="#1e293b" stroke="#1e3a6d" stroke-width="2"/>
            <!-- Curved robotic arm going down-left -->
            <path d="M58 117 Q46 126 42 139" fill="none" stroke="#1e3a6d" stroke-width="15.5" stroke-linecap="round"/>
            <path d="M58 117 Q46 126 42 139" fill="none" stroke="url(#rb-body-grad)" stroke-width="10.5" stroke-linecap="round"/>
            <!-- Cyan wrist cuff -->
            <circle cx="44" cy="134" r="5.5" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="1.8"/>
            <!-- Rounded left hand at the end of the arm -->
            <circle cx="41" cy="141" r="6.8" fill="#ffffff" stroke="#1e3a6d" stroke-width="2.2"/>
          </g>

          <!-- Right Arm (main long articulated arm raised UP to wave hello!) -->
          <g class="rb-arm-right" id="rb-arm-right">
            <!-- Shoulder joint -->
            <circle cx="124" cy="116" r="7.5" fill="#1e293b" stroke="#1e3a6d" stroke-width="2"/>
            <!-- Main arm: shoulder (125,116) -> elbow (144,108) -> wrist (153,84) -->
            <path d="M125 116 Q145 110 153 84" fill="none" stroke="#1e3a6d" stroke-width="16" stroke-linecap="round"/>
            <path d="M125 116 Q145 110 153 84" fill="none" stroke="url(#rb-body-grad)" stroke-width="11" stroke-linecap="round"/>
            <!-- Cyan wrist cuff -->
            <rect x="145" y="84" width="13" height="6.5" rx="3.2" transform="rotate(16 151.5 87.2)" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="1.8"/>
            <!-- Cute gloved waving hand at the TIP of the forearm -->
            <g transform="translate(155, 76) rotate(14)">
              <!-- Palm -->
              <rect x="-8" y="-7" width="16" height="14" rx="7" fill="#ffffff" stroke="#1e3a6d" stroke-width="2.2"/>
              <!-- Thumb -->
              <rect x="-12" y="-3" width="7" height="5" rx="2.5" transform="rotate(-24 -8.5 -0.5)" fill="#ffffff" stroke="#1e3a6d" stroke-width="2"/>
              <!-- 3 cute rounded fingers -->
              <rect x="-5.5" y="-14" width="4.4" height="9" rx="2.2" fill="#ffffff" stroke="#1e3a6d" stroke-width="1.8"/>
              <rect x="-0.5" y="-15.5" width="4.4" height="10.5" rx="2.2" fill="#ffffff" stroke="#1e3a6d" stroke-width="1.8"/>
              <rect x="4.2" y="-13.5" width="4.2" height="8.5" rx="2.1" fill="#ffffff" stroke="#1e3a6d" stroke-width="1.8"/>
              <!-- Palm highlight dot -->
              <circle cx="0" cy="0" r="2.8" fill="#38bdf8" opacity="0.75"/>
            </g>
          </g>

          <!-- Iconic Tapered Chibi Torso -->
          <g class="rb-torso">
            <!-- Dark tech collar -->
            <rect x="74" y="96" width="36" height="12" rx="6" fill="#0f172a" stroke="#1e3a6d" stroke-width="2"/>
            <!-- Main sculpted chest/body -->
            <path d="M62 112 C62 103 72 101 92 101 C112 101 122 103 122 112 L117 139 C115 148 106 151 92 151 C78 151 69 148 67 139 Z" fill="url(#rb-body-grad)" stroke="#1e3a6d" stroke-width="2.6" stroke-linejoin="round"/>
            <!-- Crisp shoulder highlight -->
            <path d="M72 107 Q92 103 112 107" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.9"/>
            <!-- Iconic Glowing Chest Core Panel -->
            <path d="M77 115 L107 115 L103 137 Q92 142 81 137 Z" fill="#0b1733" stroke="#1e3a6d" stroke-width="2" stroke-linejoin="round"/>
            <!-- Glowing V / Open-Book Emblem inside chest -->
            <path d="M84 122 L92 131 L100 122" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
            <circle cx="92" cy="121" r="2" fill="#fde047"/>
          </g>

          <!-- Iconic Head Group (tracks cursor subtly) -->
          <g class="rb-head" id="rb-head">
            <!-- Bouncy Antenna with glowing golden orb -->
            <g class="rb-antenna" id="rb-antenna">
              <path d="M87 28 L97 28 L94 23 L90 23 Z" fill="#1e3a6d"/>
              <line x1="92" y1="24" x2="92" y2="14" stroke="#1e3a6d" stroke-width="4.5" stroke-linecap="round"/>
              <line x1="92" y1="24" x2="92" y2="14" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round"/>
              <circle class="rb-orb" cx="92" cy="11" r="7" fill="url(#rb-orb-grad)" stroke="#b45309" stroke-width="1.6" filter="url(#rb-glow-gold)"/>
              <circle cx="89.5" cy="8.8" r="2.2" fill="#ffffff"/>
            </g>

            <!-- Iconic Glowing Headphone Ear-Pods -->
            <g class="rb-ears">
              <rect x="30" y="51" width="13" height="28" rx="6.5" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="2.4"/>
              <line x1="35" y1="58" x2="35" y2="72" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round"/>
              <rect x="141" y="51" width="13" height="28" rx="6.5" fill="url(#rb-accent-blue)" stroke="#1e3a6d" stroke-width="2.4"/>
              <line x1="149" y1="58" x2="149" y2="72" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round"/>
            </g>

            <!-- Sculpted Rounded Helmet Head with crisp dark-navy outline -->
            <rect x="40" y="27" width="104" height="74" rx="34" fill="url(#rb-head-grad)" stroke="#1e3a6d" stroke-width="2.8"/>
            <!-- Sleek blue accent brow stripe on top of helmet -->
            <path d="M74 31 Q92 27 110 31" fill="none" stroke="url(#rb-accent-blue)" stroke-width="3.6" stroke-linecap="round"/>
            <!-- Crisp white glossy forehead highlight -->
            <ellipse cx="70" cy="39" rx="16" ry="4.2" fill="#ffffff" opacity="0.92" transform="rotate(-10 70 39)"/>

            <!-- Bold Sapphire Visor Screen -->
            <rect x="51" y="40" width="82" height="51" rx="22" fill="url(#rb-visor-grad)" stroke="url(#rb-accent-blue)" stroke-width="2.8"/>
            <!-- Inner visor dark bezel -->
            <rect x="54" y="43" width="76" height="45" rx="19" fill="none" stroke="rgba(103, 232, 249, 0.25)" stroke-width="1.2"/>
            <!-- Crisp glass sheen -->
            <path d="M62 45 L79 45 L64 85 L55 85 Z" fill="rgba(255,255,255,0.07)"/>

            <!-- Super Expressive LED Face (tracks cursor smoothly) -->
            <g class="rb-face" id="rb-face">
              <!-- Cute Rosy Blush Cheeks -->
              <ellipse class="rb-blush" cx="65" cy="75" rx="6.8" ry="3.5" fill="#fb7185" opacity="0.32"/>
              <ellipse class="rb-blush" cx="119" cy="75" rx="6.8" ry="3.5" fill="#fb7185" opacity="0.32"/>

              <!-- Left Eye -->
              <g class="rb-eye-left" id="rb-eye-left">
                <g class="eye-normal">
                  <ellipse cx="74" cy="63" rx="7.4" ry="8.8" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="74" cy="63" rx="5.8" ry="7.2" fill="#67e8f9"/>
                  <circle cx="71.6" cy="59.2" r="2.6" fill="#ffffff"/>
                  <circle cx="76.5" cy="66.2" r="1.2" fill="#ffffff" opacity="0.9"/>
                </g>
                <path class="eye-happy" d="M66 66 Q74 54.5 82 66" fill="none" stroke="#67e8f9" stroke-width="3.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
              </g>

              <!-- Right Eye -->
              <g class="rb-eye-right" id="rb-eye-right">
                <g class="eye-normal">
                  <ellipse cx="110" cy="63" rx="7.4" ry="8.8" fill="#38bdf8" filter="url(#rb-glow-cyan)"/>
                  <ellipse cx="110" cy="63" rx="5.8" ry="7.2" fill="#67e8f9"/>
                  <circle cx="107.6" cy="59.2" r="2.6" fill="#ffffff"/>
                  <circle cx="112.5" cy="66.2" r="1.2" fill="#ffffff" opacity="0.9"/>
                </g>
                <path class="eye-wink" d="M116.5 57.5 L105.5 63.5 L116.5 69" fill="none" stroke="#67e8f9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#rb-glow-cyan)"/>
                <path class="eye-happy" d="M102 66 Q110 54.5 118 66" fill="none" stroke="#67e8f9" stroke-width="3.8" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
              </g>

              <!-- Cute Mouth -->
              <g class="rb-mouth">
                <path class="mouth-normal" d="M84.5 75.5 Q92 82 99.5 75.5" fill="none" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" filter="url(#rb-glow-cyan)"/>
                <path class="mouth-happy" d="M83 73.5 Q92 86 101 73.5 Z" fill="#67e8f9" filter="url(#rb-glow-cyan)"/>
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
