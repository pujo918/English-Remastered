/**
 * English Master - Profile Page (LinkedIn-style)
 * - Full-screen Lightbox for Cover (view-only) & Avatar (view + Ganti Foto Profil)
 * - Interactive Pan & Zoom Canvas Cropper for Avatar (1:1) & Cover (banner)
 * - Glossy glowing Bio text color presets
 * - Compact Quick Stats (4-col web / 2x2 mobile)
 * - GitHub-style Year-Selectable Activity Heatmap (ascending years, synced arrows)
 * - Per-Level Achievements + Unified Account XP
 */

const DEFAULT_PROFILE = {
  name: 'Pelajar English Master',
  headline: 'Membangun kebiasaan belajar Bahasa Inggris setiap hari',
  bio: 'Fokus meningkatkan kosakata, grammar, reading, dan listening secara konsisten.',
  bioStyle: 'default',
  avatar: null,
  cover: null
};

const BIO_STYLE_PRESETS = [
  { id: 'default', label: 'Netral', swatch: 'linear-gradient(135deg, #64748b, #94a3b8)' },
  { id: 'cyan', label: 'Neon Cyan', swatch: 'linear-gradient(135deg, #06b6d4, #38bdf8, #818cf8)' },
  { id: 'violet', label: 'Electric Violet', swatch: 'linear-gradient(135deg, #8b5cf6, #c084fc, #f472b6)' },
  { id: 'gold', label: 'Sunset Gold', swatch: 'linear-gradient(135deg, #f59e0b, #fbbf24, #fb7185)' },
  { id: 'emerald', label: 'Emerald Glow', swatch: 'linear-gradient(135deg, #10b981, #34d399, #2dd4bf)' },
  { id: 'rose', label: 'Rose Glow', swatch: 'linear-gradient(135deg, #f43f5e, #fb7185, #f59e0b)' }
];

const DEFAULT_COVER_BG = 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #0ea5e9 100%)';

let profileState = {
  profile: { ...DEFAULT_PROFILE },
  evalData: null,
  achFilter: 'all', // 'all' | 'unlocked' | 'locked'
  selectedYear: new Date().getFullYear()
};

// Interactive Cropper State
let cropState = {
  mode: 'avatar', // 'avatar' | 'cover'
  img: null,
  zoom: 1,
  baseScale: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  lastX: 0,
  lastY: 0,
  canvasW: 300,
  canvasH: 300
};

async function loadUserProfile() {
  const saved = await getSetting('user_profile');
  profileState.profile = { ...DEFAULT_PROFILE, ...(saved || {}) };
  return profileState.profile;
}

async function saveUserProfile(updates) {
  profileState.profile = { ...profileState.profile, ...updates };
  await setSetting('user_profile', profileState.profile);
  if (typeof hydrateSidebarProfile === 'function') {
    hydrateSidebarProfile();
  }
  // Sync profile (including PP & BG upload to user-media bucket) immediately if signed in
  if (window.CloudSync && CloudSync.user && navigator.onLine) {
    CloudSync.pushProfileToCloud(profileState.profile)
      .then(() => {
        if (typeof hydrateSidebarProfile === 'function') hydrateSidebarProfile();
        CloudSync.scheduleAutoSync();
      })
      .catch(() => {});
  }
}

function getInitials(name) {
  const parts = String(name || 'EM').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || 'EM').slice(0, 2).toUpperCase();
}

function getCoverStyle(profile) {
  if (profile.cover) {
    return `background-image: url('${profile.cover}'); background-size: cover; background-position: center;`;
  }
  return `background: ${DEFAULT_COVER_BG};`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function renderProfile({ skipCloudInit = false } = {}) {
  await loadUserProfile();
  profileState.evalData = await evaluateUserStatsAndAchievements(APP_STATE.currentLevel);

  renderProfileHeader();
  renderProfileQuickStats();
  renderActivityHeatmap();
  renderAchievementsSection();

  // Never block page load on CloudSync; refresh header once CloudSync is ready
  if (!skipCloudInit && window.CloudSync) {
    CloudSync.init()
      .then(() => {
        renderProfileHeader();
      })
      .catch(() => {});
  }
}

function renderProfileHeader() {
  const container = document.getElementById('profile-header-card');
  if (!container) return;

  const p = profileState.profile;
  const ev = profileState.evalData;
  const bioPresetClass = p.bioStyle && p.bioStyle !== 'default' ? `bio-glossy bio-preset-${p.bioStyle}` : '';

  const avatarHtml = p.avatar
    ? `<img src="${p.avatar}" alt="${escapeHtml(p.name)}" class="profile-avatar-img">`
    : `<div class="profile-avatar-fallback">${escapeHtml(getInitials(p.name))}</div>`;

  container.innerHTML = `
    <div class="profile-cover profile-cover-clickable" style="${getCoverStyle(p)}" onclick="openCoverLightbox()" title="Klik untuk lihat background layar penuh"></div>

    <div class="profile-body">
      <div class="profile-top-row">
        <div class="profile-avatar-wrap" onclick="openAvatarLightbox()" title="Klik untuk lihat foto profil layar penuh">
          ${avatarHtml}
        </div>

        <div class="profile-actions" style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" onclick="openProfileAuthModal()">
            ${window.CloudSync?.user ? 'Cloud Sync Aktif' : 'Masuk / Daftar'}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="openEditProfileModal()">
            Edit Profil
          </button>
        </div>
      </div>

      <div class="profile-identity">
        <div class="profile-name-row">
          <h1 class="profile-name">${escapeHtml(p.name)}</h1>
          <span class="profile-rank-pill">${ev.currentRank.iconSvg} ${ev.currentRank.name}</span>
          <span class="badge badge-${getLevelColor(APP_STATE.currentLevel)}">${getLevelName(APP_STATE.currentLevel)}</span>
        </div>
        <div class="profile-headline">${escapeHtml(p.headline)}</div>
        <p class="profile-bio ${bioPresetClass}">${escapeHtml(p.bio)}</p>
      </div>

      <div class="profile-xp-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12.5px;gap:8px;flex-wrap:wrap">
          <span style="font-weight:700;color:var(--text)">${ev.totalXp.toLocaleString('id-ID')} XP (Total Akun)</span>
          <span class="text-muted">${ev.nextRank ? `Menuju ${ev.nextRank.name} (${ev.nextRank.minXp.toLocaleString('id-ID')} XP)` : 'Rank Tertinggi Tercapai'}</span>
        </div>
        <div class="progress-bar-container" style="height:8px">
          <div class="progress-bar purple" style="width:${ev.rankProgressPct}%"></div>
        </div>
      </div>
    </div>
  `;
}

// ─── Full-Screen Lightboxes (Cover = view only; Avatar = view + Edit button) ─
function openCoverLightbox() {
  const p = profileState.profile;
  const box = document.getElementById('profile-lightbox-content');
  if (!box) return;

  const media = p.cover
    ? `<img src="${p.cover}" alt="Background Profil" class="lightbox-img-wide">`
    : `<div class="lightbox-cover-placeholder" style="background:${DEFAULT_COVER_BG}"><span>Background Default English Master</span></div>`;

  box.innerHTML = `
    <div class="lightbox-top">
      <span class="lightbox-title">Background Profil</span>
      <button type="button" class="lightbox-close-btn" onclick="closeModal('profile-lightbox-modal')" aria-label="Tutup">×</button>
    </div>
    <div class="lightbox-media-wrap">${media}</div>
    <div class="lightbox-foot">
      <span class="text-xs" style="color:rgba(255,255,255,0.72)">Ubah background melalui menu Edit Profil</span>
    </div>
  `;
  openModal('profile-lightbox-modal');
}

function openAvatarLightbox() {
  const p = profileState.profile;
  const box = document.getElementById('profile-lightbox-content');
  if (!box) return;

  const media = p.avatar
    ? `<img src="${p.avatar}" alt="${escapeHtml(p.name)}" class="lightbox-img-avatar">`
    : `<div class="lightbox-avatar-fallback">${escapeHtml(getInitials(p.name))}</div>`;

  box.innerHTML = `
    <div class="lightbox-top">
      <span class="lightbox-title">Foto Profil</span>
      <button type="button" class="lightbox-close-btn" onclick="closeModal('profile-lightbox-modal')" aria-label="Tutup">×</button>
    </div>
    <div class="lightbox-media-wrap">${media}</div>
    <div class="lightbox-foot">
      <button type="button" class="btn btn-primary btn-sm" onclick="closeModal('profile-lightbox-modal'); triggerAvatarUpload()">
        Ganti Foto Profil
      </button>
    </div>
  `;
  openModal('profile-lightbox-modal');
}

// ─── Compact Quick Stats (4-in-1 row desktop, 2x2 mobile) ────────────────────
function renderProfileQuickStats() {
  const container = document.getElementById('profile-quick-stats');
  if (!container) return;
  const s = profileState.evalData.stats;
  const ev = profileState.evalData;

  container.innerHTML = `
    <div class="compact-stat-card">
      <div class="compact-stat-val">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="#f97316" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
        <span>${s.streakCount}</span>
      </div>
      <div class="compact-stat-lbl">Streak</div>
    </div>
    <div class="compact-stat-card">
      <div class="compact-stat-val">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="#eab308" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
        <span>${s.longestStreak}</span>
      </div>
      <div class="compact-stat-lbl">Terpanjang</div>
    </div>
    <div class="compact-stat-card">
      <div class="compact-stat-val">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="#10b981" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <span>${s.activeDays}</span>
      </div>
      <div class="compact-stat-lbl">Hari Aktif</div>
    </div>
    <div class="compact-stat-card">
      <div class="compact-stat-val">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="#6366f1" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
        <span>${ev.allUnlockedCount}/${ev.allAchievementsCount}</span>
      </div>
      <div class="compact-stat-lbl">Achievements</div>
    </div>
  `;
}

// ─── Activity Heatmap (Ascending Years: Left = Prev, Right = Next) ───────────
function getAvailableHeatmapYears(log) {
  const currentYear = new Date().getFullYear();
  const yearsSet = new Set([currentYear - 1, currentYear, currentYear + 1, profileState.selectedYear]);
  Object.keys(log || {}).forEach(dateStr => {
    const y = parseInt(dateStr.slice(0, 4), 10);
    if (!isNaN(y) && y >= 2020 && y <= 2100) yearsSet.add(y);
  });
  return Array.from(yearsSet).sort((a, b) => a - b); // ascending: 2025, 2026, 2027 (left -> right)
}

function selectHeatmapYear(year) {
  profileState.selectedYear = Number(year);
  renderActivityHeatmap();
}

function shiftHeatmapYear(delta) {
  profileState.selectedYear = Number(profileState.selectedYear) + delta;
  renderActivityHeatmap();
}

function renderActivityHeatmap() {
  const container = document.getElementById('activity-heatmap-card');
  if (!container) return;

  const log = profileState.evalData.activityLog || {};
  const year = profileState.selectedYear;
  const availableYears = getAvailableHeatmapYears(log);

  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);

  const gridStart = new Date(jan1);
  gridStart.setDate(jan1.getDate() - jan1.getDay());

  const gridEnd = new Date(dec31);
  gridEnd.setDate(dec31.getDate() + (6 - dec31.getDay()));

  const totalDays = Math.round((gridEnd - gridStart) / 86400000) + 1;
  const weeks = Math.ceil(totalDays / 7);

  let totalActivitiesInYear = 0;
  const weekColumns = [];
  const monthLabelMap = {};
  let lastMonth = -1;

  for (let w = 0; w < weeks; w++) {
    const colDays = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(gridStart);
      cellDate.setDate(gridStart.getDate() + w * 7 + d);

      const inSelectedYear = cellDate.getFullYear() === year;
      const yyyy = cellDate.getFullYear();
      const mm = String(cellDate.getMonth() + 1).padStart(2, '0');
      const dd = String(cellDate.getDate()).padStart(2, '0');
      const iso = `${yyyy}-${mm}-${dd}`;

      const entry = inSelectedYear ? (log[iso] || null) : null;
      const count = entry ? (entry.total || 0) : 0;
      if (inSelectedYear) totalActivitiesInYear += count;

      if (inSelectedYear && cellDate.getMonth() !== lastMonth && (cellDate.getDate() <= 7 || w === 0)) {
        lastMonth = cellDate.getMonth();
        monthLabelMap[w] = cellDate.toLocaleDateString('id-ID', { month: 'short' });
      }

      let level = 0;
      if (count >= 150) level = 4;
      else if (count >= 75) level = 3;
      else if (count >= 30) level = 2;
      else if (count >= 1) level = 1;

      const dateLabel = cellDate.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      let detail = `${dateLabel}: ${count} aktivitas`;
      if (entry && count > 0) {
        const parts = [];
        if (entry.vocab) parts.push(`${entry.vocab} vocab`);
        if (entry.grammar) parts.push(`${entry.grammar} grammar`);
        if (entry.reading) parts.push(`${entry.reading} reading`);
        if (entry.listening) parts.push(`${entry.listening} listening`);
        if (parts.length > 0) detail += ` (${parts.join(', ')})`;
      }

      colDays.push({ inSelectedYear, level, detail });
    }
    weekColumns.push(colDays);
  }

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      <div>
        <h2 style="font-size:16px;font-weight:800;color:var(--text);margin:0">Activity Heatmap ${year}</h2>
        <div class="text-xs text-muted" style="margin-top:2px">${totalActivitiesInYear.toLocaleString('id-ID')} aktivitas belajar sepanjang tahun ${year}</div>
      </div>

      <div class="year-switcher">
        <button type="button" class="year-nav-btn" onclick="shiftHeatmapYear(-1)" title="Tahun sebelumnya" aria-label="Tahun sebelumnya">‹</button>
        ${availableYears.map(y => `
          <button type="button" class="year-pill ${y === year ? 'active' : ''}" onclick="selectHeatmapYear(${y})">${y}</button>
        `).join('')}
        <button type="button" class="year-nav-btn" onclick="shiftHeatmapYear(1)" title="Tahun berikutnya" aria-label="Tahun berikutnya">›</button>
      </div>
    </div>

    <div class="heatmap-scroll">
      <div class="heatmap-months">
        <div class="heatmap-day-spacer"></div>
        ${weekColumns.map((_, w) => `<div class="heatmap-month-cell">${monthLabelMap[w] || ''}</div>`).join('')}
      </div>
      <div class="heatmap-body">
        <div class="heatmap-day-labels">
          <span></span>
          <span>Sen</span>
          <span></span>
          <span>Rab</span>
          <span></span>
          <span>Jum</span>
          <span></span>
        </div>
        <div class="heatmap-grid">
          ${weekColumns.map(col => `
            <div class="heatmap-col">
              ${col.map(c => c.inSelectedYear
                ? `<div class="hm-cell hm-l${c.level}" title="${escapeHtml(c.detail)}"></div>`
                : `<div class="hm-cell hm-outside"></div>`
              ).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;margin-top:8px">
      <div class="heatmap-legend">
        <span>Kurang</span>
        <span class="hm-cell hm-l0" title="0 poin"></span>
        <span class="hm-cell hm-l1" title="1 – 29 poin"></span>
        <span class="hm-cell hm-l2" title="30 – 74 poin"></span>
        <span class="hm-cell hm-l3" title="75 – 149 poin"></span>
        <span class="hm-cell hm-l4" title="150+ poin"></span>
        <span>Banyak</span>
      </div>
    </div>
  `;
}

// ─── Per-Level Achievements Showcase ─────────────────────────────────────────
function setAchievementFilter(filter) {
  profileState.achFilter = filter;
  renderAchievementsSection();
}

function renderAchievementsSection() {
  const container = document.getElementById('profile-achievements-section');
  if (!container) return;

  const ev = profileState.evalData;
  const all = ev.achievements || [];
  const sorted = [...all].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || Number(Boolean(b.ultimate)) - Number(Boolean(a.ultimate)) || b.pct - a.pct);

  container.innerHTML = `
    <div style="margin-bottom:14px">
      <h2 style="font-size:16px;font-weight:800;color:var(--text);margin:0">Achievements</h2>
    </div>

    <div class="achievement-grid">
      ${sorted.map(a => `
        <div class="achievement-card ${a.unlocked ? 'unlocked' : 'locked'} ${a.ultimate ? 'ultimate' : ''}">
          <div class="ach-icon">${a.icon}</div>
          <div class="ach-info">
            <div class="ach-top">
              <div class="ach-title">${escapeHtml(a.title)}</div>
              <span class="ach-xp ${a.ultimate ? 'ach-xp-ultimate' : ''}">+${a.xp} XP</span>
            </div>
            <div class="ach-desc">${escapeHtml(a.desc)}</div>
            <div class="ach-progress-row">
              <div class="progress-bar-container" style="height:6px;flex:1">
                <div class="progress-bar ${a.unlocked ? 'teal' : a.ultimate ? 'orange' : 'purple'}" style="width:${a.pct}%"></div>
              </div>
              <span class="ach-count">${a.current}/${a.target}</span>
            </div>
            ${a.unlocked && a.unlockedAt ? `<div class="ach-date">Terbuka ${new Date(a.unlockedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// ─── Interactive Image Cropper (Pan + Zoom for Avatar 1:1 & Cover Banner) ────
function triggerAvatarUpload() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files?.[0];
    if (file) openImageCropper(file, 'avatar');
  };
  input.click();
}

function triggerCoverUpload() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files?.[0];
    if (file) openImageCropper(file, 'cover');
  };
  input.click();
}

function openImageCropper(file, mode) {
  const reader = new FileReader();
  reader.onerror = () => showToast('Gagal membaca file gambar', 'error');
  reader.onload = (ev) => {
    const img = new Image();
    img.onerror = () => showToast('File bukan gambar yang valid', 'error');
    img.onload = () => {
      const isAvatar = mode === 'avatar';
      const canvasW = isAvatar ? 280 : 340;
      const canvasH = isAvatar ? 280 : 120;

      const baseScale = Math.max(canvasW / img.width, canvasH / img.height);
      cropState = {
        mode,
        img,
        zoom: 1,
        baseScale,
        offsetX: 0,
        offsetY: 0,
        dragging: false,
        lastX: 0,
        lastY: 0,
        canvasW,
        canvasH
      };

      const titleEl = document.getElementById('crop-modal-title');
      if (titleEl) titleEl.textContent = isAvatar ? 'Sesuaikan Foto Profil' : 'Sesuaikan Background Cover';

      const slider = document.getElementById('crop-zoom-slider');
      const zoomLbl = document.getElementById('crop-zoom-label');
      if (slider) slider.value = '1';
      if (zoomLbl) zoomLbl.textContent = '1.0x';

      const canvas = document.getElementById('crop-canvas');
      if (canvas) {
        canvas.width = canvasW;
        canvas.height = canvasH;
        canvas.className = isAvatar ? 'crop-canvas-circle' : 'crop-canvas-cover';
        bindCropCanvasEvents(canvas);
        drawCropCanvas();
      }

      openModal('image-crop-modal');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function clampCropOffsets() {
  const { img, baseScale, zoom, canvasW, canvasH } = cropState;
  if (!img) return;
  const drawW = img.width * baseScale * zoom;
  const drawH = img.height * baseScale * zoom;
  const maxX = Math.max(0, (drawW - canvasW) / 2);
  const maxY = Math.max(0, (drawH - canvasH) / 2);
  cropState.offsetX = Math.max(-maxX, Math.min(maxX, cropState.offsetX));
  cropState.offsetY = Math.max(-maxY, Math.min(maxY, cropState.offsetY));
}

function drawCropCanvas() {
  const canvas = document.getElementById('crop-canvas');
  if (!canvas || !cropState.img) return;
  const ctx = canvas.getContext('2d');
  const { img, baseScale, zoom, canvasW, canvasH } = cropState;

  clampCropOffsets();
  const drawW = img.width * baseScale * zoom;
  const drawH = img.height * baseScale * zoom;
  const x = (canvasW - drawW) / 2 + cropState.offsetX;
  const y = (canvasH - drawH) / 2 + cropState.offsetY;

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.drawImage(img, x, y, drawW, drawH);
}

function bindCropCanvasEvents(canvas) {
  if (canvas._cropBound) return;
  canvas._cropBound = true;

  const getPoint = (e) => {
    if (e.touches && e.touches.length > 0) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  };

  const onStart = (e) => {
    e.preventDefault();
    const pt = getPoint(e);
    cropState.dragging = true;
    cropState.lastX = pt.x;
    cropState.lastY = pt.y;
  };

  const onMove = (e) => {
    if (!cropState.dragging) return;
    e.preventDefault();
    const pt = getPoint(e);
    cropState.offsetX += (pt.x - cropState.lastX);
    cropState.offsetY += (pt.y - cropState.lastY);
    cropState.lastX = pt.x;
    cropState.lastY = pt.y;
    drawCropCanvas();
  };

  const onEnd = () => {
    cropState.dragging = false;
  };

  canvas.addEventListener('mousedown', onStart);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onEnd);
  canvas.addEventListener('touchstart', onStart, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onEnd);
}

function onCropZoomChange(val) {
  cropState.zoom = Number(val) || 1;
  const zoomLbl = document.getElementById('crop-zoom-label');
  if (zoomLbl) zoomLbl.textContent = cropState.zoom.toFixed(1) + 'x';
  drawCropCanvas();
}

async function applyCroppedImage() {
  if (!cropState.img) return;
  const isAvatar = cropState.mode === 'avatar';
  const outW = isAvatar ? 360 : 1200;
  const outH = isAvatar ? 360 : 420;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');

  const scaleRatio = outW / cropState.canvasW;
  const drawW = cropState.img.width * cropState.baseScale * cropState.zoom * scaleRatio;
  const drawH = cropState.img.height * cropState.baseScale * cropState.zoom * scaleRatio;
  const x = (outW - drawW) / 2 + (cropState.offsetX * scaleRatio);
  const y = (outH - drawH) / 2 + (cropState.offsetY * scaleRatio);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(cropState.img, x, y, drawW, drawH);

  const dataUrl = outCanvas.toDataURL('image/jpeg', 0.85);
  if (isAvatar) {
    await saveUserProfile({ avatar: dataUrl });
    showToast('Foto profil berhasil diperbarui!', 'success');
  } else {
    await saveUserProfile({ cover: dataUrl });
    showToast('Background profil berhasil diperbarui!', 'success');
  }

  closeModal('image-crop-modal');
  renderProfileHeader();
}

// ─── Edit Profile Modal (Name, Headline, Bio + Glossy Bio Colors + Media) ───
function openEditProfileModal() {
  const p = profileState.profile;
  const content = document.getElementById('edit-profile-content');
  if (!content) return;

  content.innerHTML = `
    <div class="modal-title" style="margin-bottom:14px">Edit Profil</div>
    <div class="profile-form">
      <label class="profile-form-label">Nama Tampilan</label>
      <input type="text" id="pf-name" class="profile-input" maxlength="60" value="${escapeHtml(p.name)}" placeholder="Nama kamu">

      <label class="profile-form-label">Headline Belajar</label>
      <input type="text" id="pf-headline" class="profile-input" maxlength="100" value="${escapeHtml(p.headline)}" placeholder="Contoh: Target TOEFL 600+ · Belajar tiap malam">

      <label class="profile-form-label">Bio Singkat</label>
      <textarea id="pf-bio" class="profile-textarea" rows="3" maxlength="240" placeholder="Ceritakan tujuan belajarmu...">${escapeHtml(p.bio)}</textarea>

      <label class="profile-form-label">Warna Bio Glossy</label>
      <div class="cover-preset-row">
        ${BIO_STYLE_PRESETS.map(pr => `
          <button type="button" class="cover-preset-dot ${(p.bioStyle || 'default') === pr.id ? 'active' : ''}"
                  style="background:${pr.swatch}" title="${pr.label}"
                  onclick="selectBioStylePreset('${pr.id}', this)"></button>
        `).join('')}
      </div>

      <label class="profile-form-label" style="margin-top:4px">Foto &amp; Background (dengan Crop)</label>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-secondary btn-sm" onclick="triggerAvatarUpload()">Ganti Foto Profil</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="triggerCoverUpload()">Ganti Background Cover</button>
        ${p.avatar ? `<button type="button" class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="removeProfileAvatar()">Hapus Foto</button>` : ''}
        ${p.cover ? `<button type="button" class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="removeProfileCover()">Reset Cover</button>` : ''}
      </div>

      <div style="display:flex;gap:10px;margin-top:18px">
        <button type="button" class="btn btn-ghost" style="flex:1" onclick="closeModal('edit-profile-modal')">Batal</button>
        <button type="button" class="btn btn-primary" style="flex:1" onclick="submitEditProfile()">Simpan Perubahan</button>
      </div>
    </div>
  `;

  openModal('edit-profile-modal');
}

async function selectBioStylePreset(styleId, btnEl) {
  await saveUserProfile({ bioStyle: styleId });
  document.querySelectorAll('.cover-preset-dot').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderProfileHeader();
}

async function removeProfileAvatar() {
  await saveUserProfile({ avatar: null });
  renderProfileHeader();
  openEditProfileModal();
  showToast('Foto profil dihapus', 'info');
}

async function removeProfileCover() {
  await saveUserProfile({ cover: null });
  renderProfileHeader();
  openEditProfileModal();
  showToast('Background dikembalikan ke default', 'info');
}

async function submitEditProfile() {
  const name = (document.getElementById('pf-name')?.value || '').trim() || DEFAULT_PROFILE.name;
  const headline = (document.getElementById('pf-headline')?.value || '').trim();
  const bio = (document.getElementById('pf-bio')?.value || '').trim();

  await saveUserProfile({ name, headline, bio });
  closeModal('edit-profile-modal');
  renderProfileHeader();
  showToast('Profil berhasil disimpan!', 'success');
}

async function openProfileAuthModal() {
  if (window.CloudSync) await CloudSync.init();
  const container = document.getElementById('profile-cloud-auth-content');
  if (container && typeof buildCloudAuthPanelHtml === 'function') {
    container.innerHTML = buildCloudAuthPanelHtml('prof-auth');
  }
  openModal('cloud-auth-modal');
}

window.renderProfile = renderProfile;
window.openProfileAuthModal = openProfileAuthModal;
window.openCoverLightbox = openCoverLightbox;
window.openAvatarLightbox = openAvatarLightbox;
window.setAchievementFilter = setAchievementFilter;
window.selectHeatmapYear = selectHeatmapYear;
window.shiftHeatmapYear = shiftHeatmapYear;
window.triggerAvatarUpload = triggerAvatarUpload;
window.triggerCoverUpload = triggerCoverUpload;
window.onCropZoomChange = onCropZoomChange;
window.applyCroppedImage = applyCroppedImage;
window.openEditProfileModal = openEditProfileModal;
window.selectBioStylePreset = selectBioStylePreset;
window.removeProfileAvatar = removeProfileAvatar;
window.removeProfileCover = removeProfileCover;
window.submitEditProfile = submitEditProfile;
