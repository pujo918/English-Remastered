/**
 * English Master - Main App Controller
 * Handles routing, navigation, level management, and global state
 */

// ─── Global App State ─────────────────────────────────────────────────────────
window.APP_STATE = {
  currentLevel: 'beginner',
  isTOEFLUnlocked: false,
  currentPage: 'home',
  isLoading: true
};

window.APP_DATA = {
  beginner: { vocab: [] },
  english: { vocab: [] },
  toefl: { vocab: [] },
  idioms: [],
  slang: [],
  grammar: [],
  reading: []
};

// ─── PWA Install Prompt ───────────────────────────────────────────────────────
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('install-banner')?.classList.remove('hidden');
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  document.getElementById('install-banner')?.classList.add('hidden');
});

// ─── Service Worker Registration ──────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(getAppBase() + 'sw.js');
      console.log('Service Worker registered');
    } catch (err) {
      console.warn('SW registration failed:', err);
    }
  });
}

// ─── Dynamic Sidebar Builder ──────────────────────────────────────────────────
const themeToggleSun = `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></svg>`;
const themeToggleMoon = `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

const NAV_ITEMS = [
  { href: "index.html", page: "home", label: "Home", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>` },
  { href: "vocabulary.html", page: "vocabulary", label: "Vocabulary", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>` },
  { href: "grammar.html", page: "grammar", label: "Grammar", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>` },
  { href: "reading.html", page: "reading", label: "Reading", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>` },
  { href: "listening.html", page: "listening", label: "Listening", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>` },
  { href: "weakness.html", page: "weakness", label: "Weakness", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>` },
  { href: "settings.html", page: "settings", label: "Settings", ico: `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>` }
];

function getTheme() {
  return document.documentElement.getAttribute('data-theme') || 'light';
}

function setTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  const ttIco = document.getElementById("ttIco");
  const ttText = document.getElementById("ttText");
  if (ttIco) ttIco.innerHTML = theme === "dark" ? themeToggleSun : themeToggleMoon;
  if (ttText) ttText.textContent = theme === "dark" ? "Mode Terang" : "Mode Gelap";
}

function buildSidebar() {
  const currentPage = getCurrentPage();
  const activeLevel = APP_STATE.currentLevel;
  const levelNames = { beginner: 'Beginner', english: 'English', toefl: 'TOEFL' };
  const toeflText = APP_STATE.isTOEFLUnlocked ? 'TOEFL' : 'TOEFL (Terkunci)';

  const navListHTML = NAV_ITEMS.map(it => {
    const isActive = (currentPage === it.page) ? " active" : "";
    return `<a class="nav-item${isActive}" href="./${it.href}">
      <span class="ico" style="display:flex;align-items:center;justify-content:center">${it.ico}</span>
      <span class="nav-text">${it.label}</span>
    </a>`;
  }).join('');

  const closeX = `
    <button id="sidebarCloseBtn" aria-label="Tutup menu" style="
      display:none;position:absolute;top:14px;right:14px;
      width:32px;height:32px;border-radius:50%;background:var(--surface-2);
      border:none;cursor:pointer;font-size:20px;font-weight:700;
      color:var(--text-soft);align-items:center;justify-content:center;
      line-height:1;transition:background var(--transition);
    ">×</button>
  `;

  const isProfileActive = currentPage === 'profile' ? ' active' : '';
  const sidebarHTML = `
    <aside class="sidebar" id="sidebar">
      ${closeX}
      <a class="brand sidebar-profile-brand${isProfileActive}" id="sidebar-profile-link" href="./profile.html" title="Buka Profil & Pencapaian">
        <span class="brand-logo sidebar-avatar-slot" id="sidebar-avatar-slot">EM</span>
        <span class="brand-text" style="min-width:0;flex:1">
          <strong id="sidebar-brand-name" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">English Master</strong>
          <span id="sidebar-brand-sub" style="display:block;font-size:11px;color:var(--text-muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Lihat Profil &amp; Progres</span>
        </span>
      </a>

      <!-- Interactive Level Selector Dropdown in Sidebar -->
      <div class="sidebar-level-container" style="padding: 0 8px 16px;">
        <select id="sidebar-level-select" onchange="onSidebarLevelChange(this.value)" style="
          width: 100%;
          background: var(--surface-2);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          color: var(--text);
          padding: 8px 10px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          outline: none;
          transition: border-color var(--transition);
        ">
          <option value="beginner" ${activeLevel === 'beginner' ? 'selected' : ''}>Beginner</option>
          <option value="english" ${activeLevel === 'english' ? 'selected' : ''}>English</option>
          <option value="toefl" ${activeLevel === 'toefl' ? 'selected' : ''}>${toeflText}</option>
        </select>
      </div>

      <div class="nav-label">BELAJAR</div>
      <nav class="nav-list" style="display:flex;flex-direction:column;gap:4px">
        ${navListHTML}
      </nav>
      
      <div class="sidebar-foot" style="margin-top:auto">
        <button class="theme-toggle" id="themeToggle" type="button" style="margin-bottom:8px">
          <span class="ico" id="ttIco" style="display:flex;align-items:center;justify-content:center">${getTheme() === "dark" ? themeToggleSun : themeToggleMoon}</span>
          <span class="nav-text" id="ttText">${getTheme() === "dark" ? "Mode Terang" : "Mode Gelap"}</span>
        </button>
        <div style="font-size:12px;color:var(--text-muted);padding:4px 10px 0;border-top:1px solid var(--border)">
          English Master v1.0.0
        </div>
      </div>
    </aside>
    <div class="scrim" id="scrim"></div>
    <button class="nav-open-btn" id="navOpenBtn" aria-label="Buka menu">›</button>
  `;

  document.body.insertAdjacentHTML("afterbegin", sidebarHTML);

  const sb = document.getElementById("sidebar");
  const sc = document.getElementById("scrim");
  const openBtn = document.getElementById("navOpenBtn");
  const closeBtn = document.getElementById("sidebarCloseBtn");
  const tt = document.getElementById("themeToggle");

  if (tt) {
    tt.addEventListener("click", () => {
      const current = getTheme();
      const next = current === 'dark' ? 'light' : 'dark';
      setTheme(next);
      setSetting('theme', next);
    });
  }

  function openSidebar() {
    sb.classList.add("open");
    sc.classList.add("show");
    if (openBtn) { openBtn.style.opacity = "0"; openBtn.style.pointerEvents = "none"; }
  }
  function closeSidebar() {
    sb.classList.remove("open");
    sc.classList.remove("show");
    if (openBtn) { openBtn.style.opacity = ""; openBtn.style.pointerEvents = ""; }
  }

  if (openBtn) openBtn.addEventListener("click", openSidebar);
  if (closeBtn) closeBtn.addEventListener("click", closeSidebar);
  if (sc) sc.addEventListener("click", closeSidebar);

  if (sb) {
    sb.querySelectorAll(".nav-item").forEach(link => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 860) closeSidebar();
      });
    });
  }

  function updateMobileUI() {
    const mobile = window.innerWidth <= 860;
    if (closeBtn) closeBtn.style.display = mobile ? "flex" : "none";
  }
  updateMobileUI();
  window.addEventListener("resize", updateMobileUI);

  // Hydrate sidebar profile preview (avatar + name) asynchronously
  hydrateSidebarProfile();
}

async function hydrateSidebarProfile() {
  try {
    if (typeof getSetting !== 'function') return;
    const prof = await getSetting('user_profile');
    const nameEl = document.getElementById('sidebar-brand-name');
    const subEl = document.getElementById('sidebar-brand-sub');
    const avatarSlot = document.getElementById('sidebar-avatar-slot');
    if (prof) {
      if (nameEl && prof.name) nameEl.textContent = prof.name;
      if (subEl) subEl.textContent = prof.headline || 'English Master · Profil';
      if (avatarSlot) {
        if (prof.avatar) {
          avatarSlot.innerHTML = `<img src="${prof.avatar}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block">`;
          avatarSlot.style.padding = '0';
          avatarSlot.style.overflow = 'hidden';
        } else if (prof.name) {
          const parts = prof.name.trim().split(/\s+/).filter(Boolean);
          const init = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].slice(0, 2).toUpperCase();
          avatarSlot.textContent = init || 'EM';
        }
      }
    }
    // Also hydrate compact Home Topbar avatar & greeting if on Home page
    const topAvatar = document.getElementById('home-topbar-avatar');
    const topGreet = document.getElementById('home-topbar-greet');
    if (prof) {
      const rawName = (prof.name || '').trim();
      const firstName = (rawName && rawName !== 'Pelajar English Master') ? rawName.split(/\s+/)[0] : 'Sobat English';
      if (topGreet) topGreet.textContent = `Hai, ${firstName}!`;
      if (topAvatar) {
        if (prof.avatar) {
          topAvatar.innerHTML = `<img src="${prof.avatar}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
        } else if (rawName) {
          const parts = rawName.split(/\s+/).filter(Boolean);
          const init = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].slice(0, 2).toUpperCase();
          topAvatar.textContent = init || 'EM';
        }
      }
    }
  } catch (e) {}
}
window.hydrateSidebarProfile = hydrateSidebarProfile;

// ─── Initialization ───────────────────────────────────────────────────────────
async function initApp() {
  try {
    // Init DB
    await initDB();

    // Update daily streak count
    await updateStreak();

    // Load settings
    const savedLevel = await getSetting('currentLevel', 'beginner');
    const savedTheme = await getSetting('theme', 'light');
    APP_STATE.currentLevel = savedLevel;

    // Apply theme
    setTheme(savedTheme);

    // Build sidebar
    buildSidebar();

    // Load all data
    const data = await loadAllData();
    window.APP_DATA = data;

    // Check TOEFL unlock
    APP_STATE.isTOEFLUnlocked = await isTOEFLUnlocked();

    // Render current page
    const currentPage = getCurrentPage();
    APP_STATE.currentPage = currentPage;

    // Initialize page-specific logic
    await initCurrentPage(currentPage);

    // Initialize CloudSync silently in background (non-blocking, offline-safe)
    if (window.CloudSync) {
      CloudSync.init().catch(() => {});
    }
  } catch (err) {
    console.error('App init error:', err);
    showToast('Gagal memuat aplikasi. Coba refresh.', 'error');
  } finally {
    APP_STATE.isLoading = false;
    hideGlobalLoader();
  }
}

function getCurrentPage() {
  const path = window.location.pathname;
  const file = path.split('/').pop() || 'index.html';
  if (file.includes('vocabulary')) return 'vocabulary';
  if (file.includes('grammar')) return 'grammar';
  if (file.includes('reading')) return 'reading';
  if (file.includes('listening')) return 'listening';
  if (file.includes('weakness')) return 'weakness';
  if (file.includes('profile')) return 'profile';
  if (file.includes('settings')) return 'settings';
  return 'home';
}

async function initCurrentPage(page) {
  switch (page) {
    case 'home':
      if (typeof renderHome === 'function') await renderHome();
      break;
    case 'vocabulary':
      if (typeof renderVocabulary === 'function') await renderVocabulary();
      break;
    case 'grammar':
      if (typeof renderGrammar === 'function') await renderGrammar();
      const grammarHash = window.location.hash;
      if (grammarHash.startsWith('#g')) {
        const targetId = grammarHash.substring(1);
        if (typeof openGrammarDetail === 'function') {
          setTimeout(() => {
            openGrammarDetail(targetId);
          }, 150);
        }
      }
      break;
    case 'reading':
      if (typeof renderReading === 'function') await renderReading();
      const readingHash = window.location.hash;
      if (readingHash.startsWith('#r')) {
        const targetId = readingHash.substring(1);
        if (typeof openReadingDetail === 'function') {
          setTimeout(() => {
            openReadingDetail(targetId);
          }, 150);
        }
      }
      break;
    case 'listening':
      if (typeof renderListening === 'function') await renderListening();
      break;
    case 'weakness':
      if (typeof renderWeakness === 'function') await renderWeakness();
      break;
    case 'profile':
      if (typeof renderProfile === 'function') await renderProfile();
      break;
    case 'settings':
      if (typeof renderSettings === 'function') await renderSettings();
      break;
  }
}

// ─── Level Selector ───────────────────────────────────────────────────────────
async function changeLevel(newLevel) {
  if (newLevel === 'toefl' && !APP_STATE.isTOEFLUnlocked) {
    showToast('TOEFL belum terbuka. Selesaikan 75% materi English terlebih dahulu.', 'warning');
    return;
  }

  APP_STATE.currentLevel = newLevel;
  await setSetting('currentLevel', newLevel);

  // Sync sidebar select dropdown
  const sidebarSelect = document.getElementById('sidebar-level-select');
  if (sidebarSelect) {
    sidebarSelect.value = newLevel;
  }

  // Refresh current page
  await initCurrentPage(APP_STATE.currentPage);
  closeModal('level-modal');
  showToast(`Level berhasil diubah ke ${getLevelName(newLevel)}`, 'success');
}

async function onSidebarLevelChange(val) {
  if (val === 'toefl' && !APP_STATE.isTOEFLUnlocked) {
    showToast('TOEFL belum terbuka. Selesaikan 75% materi English terlebih dahulu.', 'warning');
    const select = document.getElementById('sidebar-level-select');
    if (select) select.value = APP_STATE.currentLevel;
    return;
  }
  await changeLevel(val);
}
window.onSidebarLevelChange = onSidebarLevelChange;

function getLevelName(level) {
  const names = { beginner: 'Beginner', english: 'English', toefl: 'TOEFL' };
  return names[level] || level;
}

function getLevelColor(level) {
  const colors = { beginner: 'teal', english: 'purple', toefl: 'yellow' };
  return colors[level] || 'gray';
}

function openLevelModal() {
  const modal = document.getElementById('level-modal');
  if (modal) {
    modal.classList.add('open');
  }
}

// ─── Modal Utilities ──────────────────────────────────────────────────────────
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
    if (typeof AudioEngine !== 'undefined') AudioEngine.stop();
    if (window.location.pathname.includes('vocabulary') && typeof renderVocabList === 'function' && typeof vocabState !== 'undefined' && vocabState.activeTab === 'vocabulary' && vocabState.vocabMode === 'list') {
      renderVocabList();
    }
  }
});

// ─── Toast Notifications ──────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ─── Loading State ────────────────────────────────────────────────────────────
function hideGlobalLoader() {
  const loader = document.getElementById('global-loader');
  if (loader) {
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 400);
  }
}

// ─── Scroll to Top ────────────────────────────────────────────────────────────
window.addEventListener('scroll', () => {
  const btn = document.querySelector('.scroll-top-btn');
  if (btn) {
    if (window.scrollY > 300) btn.classList.add('visible');
    else btn.classList.remove('visible');
  }
});

// ─── Get Vocab for Current Level ─────────────────────────────────────────────
function getCurrentVocab() {
  const level = APP_STATE.currentLevel;
  return APP_DATA[level]?.vocab || [];
}

function getVocabByLevel(level) {
  return APP_DATA[level]?.vocab || [];
}

function getGrammarForLevel(level) {
  return APP_DATA.grammar.filter(g => g.level === level);
}

function getReadingForLevel(level) {
  return APP_DATA.reading.filter(r => r.level === level);
}

// ─── Progress Helpers ─────────────────────────────────────────────────────────
async function getFullProgress() {
  const level = APP_STATE.currentLevel;
  const vocabData = getCurrentVocab();
  const grammarData = getGrammarForLevel(level);
  const readingData = getReadingForLevel(level);

  return await calculateLevelProgress(
    level,
    vocabData.length,
    grammarData.length,
    readingData.length
  );
}

// ─── Number Formatters ────────────────────────────────────────────────────────
function formatNumber(n) {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function getMasteryStatus(score) {
  if (score >= 5) return 'mastered';
  if (score >= 1) return 'learning';
  return 'not_started';
}

function getMasteryLabel(status) {
  const labels = {
    not_started: 'Belum Dipelajari',
    learning: 'Dipelajari',
    mastered: 'Dikuasai'
  };
  return labels[status] || 'Belum Dipelajari';
}

function getMasteryBadgeClass(status) {
  const classes = {
    not_started: 'badge-gray',
    learning: 'badge-yellow',
    mastered: 'badge-teal'
  };
  return classes[status] || 'badge-gray';
}

// ─── Home Render ──────────────────────────────────────────────────────────────
async function renderHome() {
  const level = APP_STATE.currentLevel;
  const progress = await getFullProgress();
  const allVocabProgress = await getAllVocabProgress();

  // Update level badge
  const levelBadge = document.getElementById('level-badge');
  if (levelBadge) {
    levelBadge.className = `level-badge ${level}`;
    levelBadge.innerHTML = `
      <span>${getLevelName(level)}</span>
      <span>▼</span>
    `;
  }

  // Update progress bars
  updateProgressBar('vocab-progress', progress.vocabPct, 'purple');
  updateProgressBar('grammar-progress', progress.grammarPct, 'teal');
  updateProgressBar('reading-progress', progress.readingPct, 'orange');

  // Update progress percents
  setTextContent('vocab-pct', progress.vocabPct + '%');
  setTextContent('grammar-pct', progress.grammarPct + '%');
  setTextContent('reading-pct', progress.readingPct + '%');

  // Update stats
  const learned = allVocabProgress.filter(v => v.status !== 'not_started').length;
  const mastered = allVocabProgress.filter(v => v.status === 'mastered').length;
  setTextContent('total-learned', formatNumber(learned));
  setTextContent('total-mastered', formatNumber(mastered));

  // TOEFL lock status
  const toeflItem = document.getElementById('toefl-level-item');
  if (toeflItem) {
    if (!APP_STATE.isTOEFLUnlocked) {
      toeflItem.classList.add('locked');
      document.getElementById('toefl-lock-icon')?.classList.remove('hidden');
    } else {
      toeflItem.classList.remove('locked');
      document.getElementById('toefl-lock-icon')?.classList.add('hidden');
    }
  }

  // Render Daily Streak
  await displayStreak();

  // Render Daily Quests
  await renderDailyQuests();

  // Render Visual Analytics (SVG Chart & stats)
  await renderStudyCharts();

  // Top weaknesses
  await renderTopWeaknesses();

  // Continue learning
  updateContinueLearning(level, progress);
}

function getLevelIcon(level) {
  return '';
}

function updateProgressBar(id, pct, color) {
  const bar = document.getElementById(id);
  if (bar) {
    bar.style.width = pct + '%';
    bar.className = `progress-bar ${color}`;
  }
}

function setTextContent(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

// ─── Daily Streak & Challenges Helpers ───
async function updateStreak() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const lastActive = await getSetting('streak_last_active');
    let count = await getSetting('streak_count', 0);

    if (!lastActive) {
      count = 1;
      await setSetting('streak_count', 1);
      await setSetting('streak_last_active', today);
    } else {
      const lastDate = new Date(lastActive);
      const todayDate = new Date(today);
      const diffTime = todayDate - lastDate;
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        count += 1;
        await setSetting('streak_count', count);
        await setSetting('streak_last_active', today);
        await setSetting('mascot_sulky_state', { date: today, missedDays: 0, forgiven: true });
      } else if (diffDays > 1) {
        // User skipped at least 1 full day -> trigger mascot sad (1 day) or angry (2+ days) sulky mode!
        count = 1;
        await setSetting('streak_count', 1);
        await setSetting('streak_last_active', today);
        await setSetting('mascot_sulky_state', {
          date: today,
          missedDays: diffDays - 1,
          forgiven: false
        });
      } else if (diffDays === 0) {
        await setSetting('streak_last_active', today);
      }
    }

    const longest = await getSetting('longest_streak', 0);
    if (count > longest) {
      await setSetting('longest_streak', count);
    }
  } catch (e) {
    console.warn('Gagal memproses streak:', e);
  }
}

async function displayStreak() {
  const count = await getSetting('streak_count', 0);
  const valEl = document.getElementById('streak-count-val');
  if (valEl) {
    valEl.textContent = `${count} Hari`;
  }
}

async function renderDailyQuests() {
  const card = document.getElementById('daily-challenge-card');
  if (!card) return;

  const today = new Date().toISOString().split('T')[0];
  const level = APP_STATE.currentLevel;
  let quest = await getSetting('daily_quest_state');
  if (!quest || quest.date !== today || quest.level !== level) {
    quest = {
      date: today,
      level: level,
      missions: await generateDailyMissions()
    };
    await setSetting('daily_quest_state', quest);
  }

  const listContainer = card.querySelector('.quest-list');
  if (listContainer && quest.missions) {
    let completedCount = 0;
    listContainer.innerHTML = quest.missions.map(m => {
      const isCompleted = m.current >= m.target;
      if (isCompleted) completedCount++;

      let clickAttr = '';
      if (!isCompleted) {
        if (m.type === 'grammar' && m.targetId) {
          clickAttr = `onclick="window.location.href='grammar.html#${m.targetId}'"`;
        } else if (m.type === 'reading' && m.targetId) {
          clickAttr = `onclick="window.location.href='reading.html#${m.targetId}'"`;
        } else if (m.type === 'vocab') {
          clickAttr = `onclick="window.location.href='vocabulary.html'"`;
        } else if (m.type === 'weakness') {
          clickAttr = `onclick="window.location.href='weakness.html'"`;
        }
      }

      const ringClass = isCompleted
        ? 'ring-green'
        : (m.type === 'grammar' ? 'ring-purple' : (m.type === 'reading' ? 'ring-cyan' : 'ring-amber'));

      const iconSvg = isCompleted
        ? `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
        : m.type === 'grammar'
          ? `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`
          : m.type === 'reading'
            ? `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`
            : `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="13" height="16" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/></svg>`;

      const subText = isCompleted
        ? 'Tantangan selesai!'
        : m.type === 'vocab'
          ? `${m.current}/${m.target} kosakata · Flashcard`
          : m.type === 'grammar'
            ? 'Tata Bahasa · Belum Mulai'
            : m.type === 'reading'
              ? 'Reading · Belum Mulai'
              : `${m.current}/${m.target} progres`;

      return `
        <div class="home-quest-card ${isCompleted ? 'completed' : ''}" ${clickAttr} ${clickAttr ? 'title="Klik untuk langsung belajar"' : ''}>
          <span class="home-ring-ico ${ringClass}">${iconSvg}</span>
          <div class="home-quest-body">
            <div class="home-quest-title">${m.text}</div>
            <div class="home-quest-sub">${subText}</div>
          </div>
          <span class="home-quest-arrow">${isCompleted ? '✓' : '→'}</span>
        </div>
      `;
    }).join('');

    const pct = Math.round((completedCount / quest.missions.length) * 100);
    const bar = document.getElementById('daily-quest-bar');
    if (bar) bar.style.width = `${pct}%`;

    const summary = document.getElementById('daily-quest-summary');
    if (summary) {
      if (completedCount === quest.missions.length) {
        summary.innerHTML = `<span style="color:var(--green);font-weight:800">Semua Selesai!</span>`;
      } else {
        summary.textContent = `${completedCount} dari ${quest.missions.length} selesai`;
      }
    }
  }
}

async function renderStudyCharts() {
  const chartContainer = document.getElementById('wpm-chart-container');
  if (!chartContainer) return;

  const allReading = await getAllReadingProgress();
  const completedReading = allReading
    .filter(r => r.completed && r.wpm > 0 && r.last_attempt)
    .sort((a, b) => new Date(a.last_attempt) - new Date(b.last_attempt));

  const chartData = completedReading.slice(-7);

  // WPM Average
  let avgWpm = 0;
  if (chartData.length > 0) {
    avgWpm = Math.round(chartData.reduce((sum, item) => sum + item.wpm, 0) / chartData.length);
  }
  const avgEl = document.getElementById('wpm-average-val');
  if (avgEl) avgEl.textContent = `Avg: ${avgWpm} WPM`;

  if (chartData.length === 0) {
    chartContainer.innerHTML = `
      <div class="home-wpm-empty">
        <div class="home-wpm-gauge">
          <svg viewBox="0 0 64 44" width="54" height="38" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 38 A24 24 0 0 1 56 38" stroke="rgba(148,163,184,0.28)" stroke-width="5" stroke-linecap="round"/>
            <path d="M8 38 A24 24 0 0 1 20 17" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
            <path d="M32 36 L42 22" stroke="#93c5fd" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="32" cy="36" r="4" fill="#38bdf8"/>
          </svg>
        </div>
        <div class="home-wpm-empty-copy">
          <div class="home-wpm-empty-title">Belum ada data kuis membaca</div>
          <div class="home-wpm-empty-sub">Selesaikan kuis reading untuk melacak tren kecepatan membaca Anda.</div>
          <a href="./reading.html" class="home-wpm-cta">Mulai Kuis Reading →</a>
        </div>
      </div>
    `;
  } else {
    const wpms = chartData.map(d => d.wpm);
    const maxWpm = Math.max(...wpms, 150);
    const minWpm = Math.max(0, Math.min(...wpms, 50) - 20);
    const wpmRange = maxWpm - minWpm;

    const width = 320;
    const height = 120;
    const paddingX = 30;
    const paddingY = 15;
    const chartWidth = width - paddingX * 2;
    const chartHeight = height - paddingY * 2;

    const midWpm = Math.round(minWpm + wpmRange / 2);
    const midY = paddingY + chartHeight / 2;

    const points = chartData.map((d, i) => {
      const x = paddingX + (chartData.length > 1 ? i * (chartWidth / (chartData.length - 1)) : chartWidth / 2);
      const y = paddingY + chartHeight - ((d.wpm - minWpm) / (wpmRange || 1)) * chartHeight;
      return { 
        x, 
        y, 
        wpm: d.wpm, 
        date: new Date(d.last_attempt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) 
      };
    });

    let linePath = '';
    if (points.length > 0) {
      linePath = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
    }

    let areaPath = '';
    if (points.length > 0) {
      areaPath = `${linePath} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;
    }

    chartContainer.innerHTML = `
      <svg viewBox="0 0 320 120" style="width:100%;height:100%;display:block">
        <defs>
          <linearGradient id="line-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--primary)"/>
            <stop offset="100%" stop-color="var(--violet)"/>
          </linearGradient>
          <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/>
          </linearGradient>
        </defs>
        
        <!-- Grid horizontal lines -->
        <line x1="${paddingX}" y1="${paddingY}" x2="${width - paddingX}" y2="${paddingY}" class="chart-axis-line" />
        <text x="${paddingX - 6}" y="${paddingY + 3}" class="chart-text" text-anchor="end">${maxWpm}</text>
        
        <line x1="${paddingX}" y1="${midY}" x2="${width - paddingX}" y2="${midY}" class="chart-axis-line" />
        <text x="${paddingX - 6}" y="${midY + 3}" class="chart-text" text-anchor="end">${midWpm}</text>
        
        <line x1="${paddingX}" y1="${height - paddingY}" x2="${width - paddingX}" y2="${height - paddingY}" class="chart-axis-line" />
        <text x="${paddingX - 6}" y="${height - paddingY + 3}" class="chart-text" text-anchor="end">${minWpm}</text>
        
        <!-- Gradient Area -->
        ${areaPath ? `<path d="${areaPath}" class="chart-area" />` : ''}
        
        <!-- Trend Line -->
        ${linePath ? `<path d="${linePath}" class="chart-line" />` : ''}
        
        <!-- Markers -->
        ${points.map(p => `
          <g>
            <circle cx="${p.x}" cy="${p.y}" r="4" class="chart-point" />
            <text x="${p.x}" y="${p.y - 8}" class="chart-text" text-anchor="middle" style="fill:var(--text);font-weight:700">${p.wpm}</text>
            <text x="${p.x}" y="${height - paddingY + 12}" class="chart-text" text-anchor="middle">${p.date}</text>
          </g>
        `).join('')}
      </svg>
    `;
  }

  // Load summary accuracy and mistakes
  const allVocab = await getAllVocabProgress();
  const allGrammar = await getAllGrammarProgress();

  const vocabWrong = allVocab.reduce((sum, v) => sum + (v.wrong_count || 0), 0);
  const grammarWrong = allGrammar.reduce((sum, g) => sum + (g.mistake_count || 0), 0);
  const readingWrong = allReading.reduce((sum, r) => sum + (r.mistake_count || 0), 0);
  const totalMistakes = vocabWrong + grammarWrong + readingWrong;

  const completedGrammar = allGrammar.filter(g => g.quiz_score > 0);
  const completedReadingQuiz = allReading.filter(r => r.completed);

  let totalScoreSum = 0;
  let totalAttemptsCount = 0;

  completedGrammar.forEach(g => {
    totalScoreSum += g.quiz_score;
    totalAttemptsCount++;
  });

  completedReadingQuiz.forEach(r => {
    totalScoreSum += r.score;
    totalAttemptsCount++;
  });

  const averageAccuracy = totalAttemptsCount > 0 ? Math.round(totalScoreSum / totalAttemptsCount) : 0;

  setTextContent('summary-accuracy', `${averageAccuracy}%`);
  setTextContent('summary-mistakes', formatNumber(totalMistakes));
  setTextContent('summary-accuracy-sub', totalAttemptsCount > 0 ? `Dari ${totalAttemptsCount} sesi kuis` : 'Belum ada riwayat kuis');
  setTextContent('summary-mistakes-sub', totalMistakes > 0 ? 'Perlu latihan ulang' : 'Tidak ada kesalahan');
}

async function renderTopWeaknesses() {
  const container = document.getElementById('top-weakness-list');
  if (!container) return;

  const allVocab = await getAllVocabProgress();
  const weakWords = allVocab
    .filter(v => v.wrong_count > 0)
    .sort((a, b) => b.wrong_count - a.wrong_count)
    .slice(0, 3);

  if (weakWords.length === 0) {
    container.innerHTML = `
      <div class="home-empty-weakness">
        <svg viewBox="0 0 24 24" width="28" height="28" stroke="var(--text-muted)" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><circle cx="13" cy="10" r="2.5"/><path d="M15 12l2 2"/></svg>
        <div style="font-weight:700;font-size:13px;color:var(--text-soft);margin-top:6px">Belum ada data kelemahan</div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">Mulai belajar untuk melihat analisis kelemahanmu.</div>
      </div>
    `;
    return;
  }

  const allVocabFlat = [
    ...APP_DATA.beginner.vocab,
    ...APP_DATA.english.vocab,
    ...APP_DATA.toefl.vocab
  ];

  container.innerHTML = weakWords.map((w, i) => {
    const wordData = allVocabFlat.find(v => String(v.id) + '_' + v.level === w.word_id) || {};
    const rankClass = ['rank-1', 'rank-2', 'rank-3'][i] || 'rank-other';
    return `
      <div class="weakness-item">
        <div class="weakness-rank ${rankClass}">${i + 1}</div>
        <div class="weakness-info">
          <div class="weakness-word">${wordData.word || w.word_id}</div>
          <div class="weakness-stats">${wordData.meaning || ''} · Salah ${w.wrong_count}x</div>
        </div>
        <div class="weakness-score">${w.mastery_score}</div>
      </div>
    `;
  }).join('');
}

function updateContinueLearning(level, progress) {
  const card = document.getElementById('continue-card');
  if (!card) return;

  let label = 'Vocabulary';
  let url = 'vocabulary.html';
  if (progress.grammarPct < progress.vocabPct) { label = 'Grammar'; url = 'grammar.html'; }
  if (progress.readingPct < progress.grammarPct && progress.readingPct < progress.vocabPct) { label = 'Reading'; url = 'reading.html'; }

  card.onclick = () => { window.location.href = url; };
  const titleEl = card.querySelector('.continue-title');
  if (titleEl) titleEl.textContent = `Lanjutkan ${label} →`;
}

// ─── Install Banner ───────────────────────────────────────────────────────────
function triggerInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
      document.getElementById('install-banner')?.classList.add('hidden');
    });
  }
}

// ─── Start App ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', initApp);
