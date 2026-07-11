/**
 * English Master - Reading Page
 * Handles reading list, detail, vocabulary highlight, and quiz
 */

let readingState = {
  currentReadingId: null,
  quizState: null,
  startTime: null
};

let readingFilter = 'all'; // 'all' or 'bookmarked'

// ─── Reading Customization Settings State ───
let readingSettings = {
  fontSize: 'medium',
  lineHeight: 'medium',
  showHints: false
};

async function loadReadingSettings() {
  const saved = await getSetting('reading_settings');
  if (saved) {
    readingSettings = { ...readingSettings, ...saved };
  }
}

async function saveReadingSettings() {
  await setSetting('reading_settings', readingSettings);
}

// ─── Saved Vocabulary Actions ───
async function getSavedVocab() {
  return await getSetting('saved_reading_vocab', []);
}

async function saveWord(word, meaning, context) {
  const list = await getSavedVocab();
  if (!list.some(w => w.word.toLowerCase() === word.toLowerCase())) {
    list.push({
      word: word.trim(),
      meaning: meaning.trim(),
      context: context.trim(),
      date: new Date().toISOString()
    });
    await setSetting('saved_reading_vocab', list);
    showToast('Kosakata disimpan', 'success');
  }
}

async function deleteWord(word) {
  let list = await getSavedVocab();
  list = list.filter(w => w.word.toLowerCase() !== word.toLowerCase());
  await setSetting('saved_reading_vocab', list);
  showToast('Kosakata dihapus', 'success');
}

async function isWordSaved(word) {
  const list = await getSavedVocab();
  return list.some(w => w.word.toLowerCase() === word.toLowerCase());
}

// ─── Tab Switcher Logic ───
let activeReadingTab = 'readings';

function switchReadingTab(tab) {
  activeReadingTab = tab;
  
  const btnReadings = document.getElementById('btn-tab-readings');
  const btnVocab = document.getElementById('btn-tab-vocab');
  const readingList = document.getElementById('reading-list');
  const savedVocabSection = document.getElementById('saved-vocab-section');
  const statsEl = document.getElementById('reading-stats');

  if (tab === 'readings') {
    btnReadings?.classList.add('active');
    btnVocab?.classList.remove('active');
    readingList?.classList.remove('hidden');
    savedVocabSection?.classList.add('hidden');
    if (statsEl) statsEl.style.display = 'block';
    renderReading();
  } else {
    btnReadings?.classList.remove('active');
    btnVocab?.classList.add('active');
    readingList?.classList.add('hidden');
    savedVocabSection?.classList.remove('hidden');
    if (statsEl) statsEl.style.display = 'none';
    renderSavedVocab();
  }
}

function toggleBookmarkFilter() {
  readingFilter = readingFilter === 'bookmarked' ? 'all' : 'bookmarked';
  renderReading();
}

async function toggleBookmark(readingId, event) {
  if (event) event.stopPropagation();
  const reading = APP_DATA.reading.find(r => r.id === readingId);
  if (!reading) return;
  const prog = await getReadingProgress(readingId) || {
    reading_id: readingId,
    level: reading.level,
    completed: false,
    score: 0,
    wpm: 0,
    bookmarked: false
  };
  prog.bookmarked = !prog.bookmarked;
  await saveReadingProgress(prog);
  renderReading();
  showToast(prog.bookmarked ? 'Teks ditambahkan ke favorit' : 'Teks dihapus dari favorit', 'success');
  
  const detailModal = document.getElementById('reading-detail-modal');
  if (detailModal && detailModal.classList.contains('open') && readingState.currentReadingId === readingId) {
    openReadingDetail(readingId);
  }
}

async function renderReading() {
  await loadReadingSettings();
  const level = APP_STATE.currentLevel;
  const readings = getReadingForLevel(level);
  const container = document.getElementById('reading-list');
  if (!container) return;

  const allProgress = await getAllReadingProgress();
  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.reading_id] = p; });

  const total = readings.length;
  const completed = readings.filter(r => {
    const p = progressMap[r.id];
    return p && p.completed;
  }).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Update stats
  const statsEl = document.getElementById('reading-stats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <span class="text-sm text-secondary">Progress Reading — ${completed}/${total} selesai</span>
        <span class="text-sm font-bold">${pct}%</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar orange" style="width:${pct}%"></div>
      </div>
    `;
  }

  const colorMap = { beginner: 'var(--accent-teal)', english: 'var(--accent-purple)', toefl: 'var(--accent-yellow)' };
  const levelColor = colorMap[level] || 'var(--accent-purple)';

  // Filter bookmarked
  let filteredReadings = readings;
  if (readingFilter === 'bookmarked') {
    filteredReadings = readings.filter(r => {
      const p = progressMap[r.id];
      return p && p.bookmarked;
    });
  }

  const filterHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:8px">
      <span class="text-xs font-bold text-muted" style="text-transform:uppercase;letter-spacing:0.05em">Daftar Bacaan</span>
      <button class="btn-sm" id="btn-toggle-bookmark-filter" onclick="toggleBookmarkFilter()" style="display:flex;align-items:center;gap:6px;font-size:12px;padding:6px 12px;border-radius:var(--radius-sm);border:1px solid ${readingFilter === 'bookmarked' ? 'var(--accent)' : 'var(--border)'};background:${readingFilter === 'bookmarked' ? 'var(--accent-soft)' : 'var(--surface)'};color:${readingFilter === 'bookmarked' ? 'var(--accent)' : 'var(--text-soft)'};cursor:pointer;font-weight:600">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="${readingFilter === 'bookmarked' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        ${readingFilter === 'bookmarked' ? 'Tampilkan Semua' : 'Favorit Saya'}
      </button>
    </div>
  `;

  if (filteredReadings.length === 0) {
    if (readingFilter === 'bookmarked') {
      container.innerHTML = `
        ${filterHtml}
        <div class="empty-state" style="padding: 40px 20px;">
          <div class="empty-state-icon">⭐</div>
          <div class="empty-state-title" style="margin-top:10px">Belum ada bacaan favorit</div>
          <p class="text-xs text-muted" style="margin-top:4px; max-width: 280px; margin-left:auto; margin-right:auto">Klik ikon bintang pada cerita di daftar atau halaman bacaan untuk menyimpannya.</p>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📖</div>
          <div class="empty-state-title">Tidak ada reading untuk level ini</div>
        </div>
      `;
    }
    return;
  }

  container.innerHTML = filterHtml + filteredReadings.map(r => {
    const prog = progressMap[r.id];
    const completed = prog && prog.completed;
    const score = prog ? prog.score : null;
    const bookmarked = prog && prog.bookmarked;
    return `
      <div class="reading-card" onclick="openReadingDetail('${r.id}')">
        <div class="reading-card-inner">
          <div class="reading-level-bar" style="background:${levelColor}"></div>
          <div style="flex:1; min-width: 0;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span class="reading-card-title">${r.title}</span>
              ${bookmarked ? `
                <span style="color:var(--accent);display:inline-flex;align-items:center" title="Favorit">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                </span>` : ''}
            </div>
            <div class="reading-card-meta" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="badge badge-gray" style="font-size:10px;padding:1px 6px">${r.category}</span>
              <span style="color:var(--text-muted)">${r.questions.length} soal</span>
              ${prog && prog.wpm ? `<span class="badge badge-yellow" style="font-size:10px;padding:1px 6px">⚡ ${prog.wpm} WPM</span>` : ''}
              ${completed ? `<span class="badge badge-teal" style="font-size:10px;padding:1px 6px">✓ Selesai (${score}%)</span>` : ''}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="btn-icon" onclick="toggleBookmark('${r.id}', event)" style="background:none;border:none;color:${bookmarked ? 'var(--accent)' : 'var(--text-muted)'};cursor:pointer;padding:8px;display:flex;align-items:center;border-radius:50%">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="${bookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
            </button>
            <div class="reading-card-arrow" style="margin-left:0">›</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Reading Detail ───────────────────────────────────────────────────────────
async function openReadingDetail(readingId) {
  const reading = APP_DATA.reading.find(r => r.id === readingId);
  if (!reading) return;

  readingState.currentReadingId = readingId;
  readingState.startTime = Date.now(); // Record start time for WPM calculation

  const modal = document.getElementById('reading-detail-modal');
  const content = document.getElementById('reading-detail-content');
  if (!modal || !content) return;

  // Load reading settings
  await loadReadingSettings();

  const prog = await getReadingProgress(readingId) || {};
  const bookmarked = prog.bookmarked || false;

  // Extract highlights programmatically for vocabulary list
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = reading.content;
  const highlightElements = Array.from(tempDiv.querySelectorAll('.highlight'));
  
  const uniqueVocab = [];
  const seen = new Set();
  highlightElements.forEach(el => {
    const word = el.getAttribute('data-word') || el.textContent;
    const meaning = el.getAttribute('data-meaning') || '';
    const lower = word.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      uniqueVocab.push({ word, meaning });
    }
  });

  let vocabSheetHtml = '';
  if (uniqueVocab.length > 0) {
    vocabSheetHtml = `
      <div class="detail-section" style="margin-top:24px">
        <h3>Daftar Kosakata Sulit</h3>
        <p class="text-muted text-xs" style="margin-bottom:10px">Ketuk kosakata untuk melihat arti terjemahannya:</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:8px">
          ${uniqueVocab.map(v => `
            <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:8px 10px;font-size:12.5px;cursor:pointer" onclick="showVocabPopup('${v.word.replace(/'/g, "\\'")}', '${v.meaning.replace(/'/g, "\\'")}', this)">
              <div style="font-weight:700;color:var(--primary)">${v.word}</div>
              <div style="color:var(--text-soft);font-size:11.5px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${v.meaning}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  content.innerHTML = `
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
      <div style="flex:1">
        <h2 style="font-family:var(--font-display);font-size:20px;font-weight:800;color:var(--text);margin-bottom:8px">${reading.title}</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="badge badge-${getLevelColor(reading.level)}">${getLevelName(reading.level)}</span>
          <span class="badge badge-gray">${reading.category}</span>
          ${prog.completed ? `<span class="badge badge-teal">✅ Selesai ${prog.score}%</span>` : ''}
          ${prog.wpm ? `<span class="badge badge-yellow">⚡ ${prog.wpm} WPM</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:6px">
        <button class="btn-icon" onclick="toggleReadingSettingsPanel()" style="background:none;border:none;color:var(--text-soft);cursor:pointer;padding:8px;display:flex;align-items:center;border-radius:50%;border:1px solid var(--border)" title="Pengaturan Tampilan">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        <button class="btn-icon" onclick="toggleBookmark('${reading.id}', event)" style="background:none;border:none;color:${bookmarked ? 'var(--accent)' : 'var(--text-muted)'};cursor:pointer;padding:8px;display:flex;align-items:center;border-radius:50%;border:1px solid var(--border)" title="Favorit">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="${bookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.5">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        </button>
      </div>
    </div>

    <!-- Reading Settings Panel -->
    <div id="reading-settings-panel" class="reading-settings-panel hidden">
      <div class="reading-settings-row">
        <span class="reading-settings-label">Ukuran Huruf:</span>
        <div class="reading-settings-options">
          <button class="reading-settings-btn ${readingSettings.fontSize === 'small' ? 'active' : ''}" onclick="changeReadingFontSize('small', this)">Kecil</button>
          <button class="reading-settings-btn ${readingSettings.fontSize === 'medium' ? 'active' : ''}" onclick="changeReadingFontSize('medium', this)">Sedang</button>
          <button class="reading-settings-btn ${readingSettings.fontSize === 'large' ? 'active' : ''}" onclick="changeReadingFontSize('large', this)">Besar</button>
          <button class="reading-settings-btn ${readingSettings.fontSize === 'xlarge' ? 'active' : ''}" onclick="changeReadingFontSize('xlarge', this)">Sangat Besar</button>
        </div>
      </div>
      <div class="reading-settings-row">
        <span class="reading-settings-label">Jarak Baris:</span>
        <div class="reading-settings-options">
          <button class="reading-settings-btn ${readingSettings.lineHeight === 'small' ? 'active' : ''}" onclick="changeReadingLineHeight('small', this)">Rapat</button>
          <button class="reading-settings-btn ${readingSettings.lineHeight === 'medium' ? 'active' : ''}" onclick="changeReadingLineHeight('medium', this)">Sedang</button>
          <button class="reading-settings-btn ${readingSettings.lineHeight === 'large' ? 'active' : ''}" onclick="changeReadingLineHeight('large', this)">Renggang</button>
        </div>
      </div>
      <div class="reading-settings-row">
        <span class="reading-settings-label">Tampilkan Arti Langsung:</span>
        <div class="toggle ${readingSettings.showHints ? 'on' : ''}" id="btn-toggle-hints" onclick="toggleDirectHints()"></div>
      </div>
    </div>

    <div class="detail-section">
      <h3>Teks</h3>
      <div class="reading-content" style="line-height:1.9;font-size:14.5px;color:var(--text-soft)">
        ${reading.content}
      </div>
    </div>

    <div class="detail-section" style="margin-top:12px">
      <h3>Vocabulary Highlight</h3>
      <p class="text-muted text-xs">Ketuk kata yang digarisbawahi dalam teks untuk melihat artinya secara instan.</p>
    </div>

    ${vocabSheetHtml}

    <div style="margin-top:24px">
      <button class="btn btn-primary btn-block" onclick="startReadingQuiz('${readingId}')">
        Mulai Reading Quiz (${reading.questions.length} soal)
      </button>
      ${prog.completed ? `<button class="btn btn-secondary btn-block mt-sm" onclick="startReadingQuiz('${readingId}')">Ulangi Quiz</button>` : ''}
    </div>
  `;

  // Apply reading settings
  applyReadingSettings();

  // Add click handlers for highlights
  content.querySelectorAll('.highlight').forEach(el => {
    el.addEventListener('click', () => {
      const word = el.dataset.word;
      const meaning = el.dataset.meaning;
      showVocabPopup(word, meaning, el);
    });
  });

  openModal('reading-detail-modal');
}

function toggleReadingSettingsPanel() {
  const panel = document.getElementById('reading-settings-panel');
  panel?.classList.toggle('hidden');
}

async function changeReadingFontSize(size, btnEl) {
  readingSettings.fontSize = size;
  await saveReadingSettings();
  if (btnEl) {
    btnEl.parentNode.querySelectorAll('.reading-settings-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
  applyReadingSettings();
}

async function changeReadingLineHeight(height, btnEl) {
  readingSettings.lineHeight = height;
  await saveReadingSettings();
  if (btnEl) {
    btnEl.parentNode.querySelectorAll('.reading-settings-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
  applyReadingSettings();
}

async function toggleDirectHints() {
  readingSettings.showHints = !readingSettings.showHints;
  await saveReadingSettings();
  const toggleEl = document.getElementById('btn-toggle-hints');
  toggleEl?.classList.toggle('on', readingSettings.showHints);
  applyReadingSettings();
}

function applyReadingSettings() {
  const contentEl = document.querySelector('.reading-content');
  if (!contentEl) return;

  const sizeMap = { small: '14px', medium: '16.5px', large: '19px', xlarge: '22px' };
  const lineMap = { small: '1.5', medium: '1.9', large: '2.3' };

  contentEl.style.fontSize = sizeMap[readingSettings.fontSize] || '16.5px';
  contentEl.style.lineHeight = lineMap[readingSettings.lineHeight] || '1.9';

  contentEl.classList.toggle('show-hints', readingSettings.showHints);
}

async function showVocabPopup(word, meaning, targetEl) {
  // Remove existing popup
  document.querySelectorAll('.vocab-popup').forEach(p => p.remove());

  let context = 'Reading';
  const activeReadingId = readingState.currentReadingId;
  if (activeReadingId) {
    const reading = APP_DATA.reading.find(r => r.id === activeReadingId);
    if (reading) context = reading.title;
  }

  const saved = await isWordSaved(word);

  const popup = document.createElement('div');
  popup.className = 'vocab-popup';
  popup.style.cssText = `
    position: fixed;
    bottom: calc(var(--bottom-nav-height) + 16px);
    left: 50%;
    transform: translateX(-50%);
    background: var(--surface);
    border: 1.5px solid var(--primary);
    border-radius: var(--radius);
    padding: 14px 16px;
    min-width: 240px;
    max-width: 320px;
    box-shadow: var(--shadow-lg);
    z-index: 3000;
    animation: slide-up 0.3s ease;
  `;
  popup.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div style="flex:1">
        <div style="font-weight:800;color:var(--primary);margin-bottom:4px;font-size:15px">${word}</div>
        <div style="font-size:13px;color:var(--text-soft);line-height:1.4">${meaning}</div>
      </div>
      <button class="btn-save-vocab" style="background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:6px 8px;font-size:11px;font-weight:700;display:flex;align-items:center;gap:4px;cursor:pointer;color:var(--text-soft);margin-left:8px" onclick="handlePopupSaveClick('${word.replace(/'/g, "\\'")}', '${meaning.replace(/'/g, "\\'")}', '${context.replace(/'/g, "\\'")}', this, event)">
        <span>${saved ? '⭐' : '☆'}</span> ${saved ? 'Tersimpan' : 'Simpan'}
      </button>
    </div>
  `;
  document.body.appendChild(popup);

  popup.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', () => popup.remove(), { once: true });
  }, 100);
}

async function handlePopupSaveClick(word, meaning, context, btnEl, event) {
  if (event) event.stopPropagation();
  const saved = await isWordSaved(word);
  if (saved) {
    await deleteWord(word);
    if (btnEl) btnEl.innerHTML = `<span>☆</span> Simpan`;
  } else {
    await saveWord(word, meaning, context);
    if (btnEl) btnEl.innerHTML = `<span>⭐</span> Tersimpan`;
  }
  if (activeReadingTab === 'vocab') {
    renderSavedVocab();
  }
}

// ─── Reading Quiz ─────────────────────────────────────────────────────────────
async function startReadingQuiz(readingId) {
  const reading = APP_DATA.reading.find(r => r.id === readingId);
  if (!reading) return;

  // Calculate reading duration and WPM
  const elapsedMs = Date.now() - (readingState.startTime || Date.now());
  const elapsedSeconds = Math.max(5, Math.round(elapsedMs / 1000));
  const wordCount = reading.content.replace(/<[^>]*>/g, '').split(/\s+/).length;
  const minutes = elapsedSeconds / 60;
  const wpm = Math.round(wordCount / minutes);

  readingState.quizState = {
    readingId,
    questions: reading.questions,
    currentQ: 0,
    correct: 0,
    wrong: 0,
    mistakeTypes: [],
    answered: false,
    wpm: wpm
  };

  renderReadingQuiz();
}

function renderReadingQuiz() {
  const qs = readingState.quizState;
  const content = document.getElementById('reading-detail-content');
  if (!content || !qs) return;

  if (qs.currentQ >= qs.questions.length) {
    finishReadingQuiz();
    return;
  }

  const q = qs.questions[qs.currentQ];
  const pct = Math.round((qs.currentQ / qs.questions.length) * 100);
  const reading = APP_DATA.reading.find(r => r.id === qs.readingId);

  const typeLabels = {
    detail: 'Detail',
    main_idea: 'Main Idea',
    vocabulary: 'Vocabulary',
    inference: 'Inference'
  };

  content.innerHTML = `
    <div class="quiz-progress">
      <span class="quiz-counter">Soal ${qs.currentQ + 1} / ${qs.questions.length}</span>
      <span class="quiz-score-badge">✓${qs.correct} ✕${qs.wrong}</span>
    </div>
    <div class="progress-bar-container mb-md">
      <div class="progress-bar orange" style="width:${pct}%"></div>
    </div>

    <div class="quiz-card">
      <div style="text-align:center;margin-bottom:8px">
        <span class="badge badge-orange">${typeLabels[q.type] || q.type}</span>
      </div>
      <div class="quiz-question">${q.q}</div>
      <div class="quiz-options">
        ${q.opts.map((opt, i) => `
          <button class="quiz-option" id="rq-opt-${i}" onclick="answerReadingQuiz(${i})">
            <span style="width:24px;height:24px;border-radius:50%;background:var(--bg-primary);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">${String.fromCharCode(65 + i)}</span>
            ${opt}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function answerReadingQuiz(selectedIdx) {
  const qs = readingState.quizState;
  if (!qs || qs.answered) return;

  qs.answered = true;
  const q = qs.questions[qs.currentQ];
  const isCorrect = selectedIdx === q.answer;

  document.querySelectorAll('.quiz-option').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add('correct');
    if (i === selectedIdx && !isCorrect) btn.classList.add('wrong');
  });

  if (isCorrect) {
    qs.correct++;
  } else {
    qs.wrong++;
    qs.mistakeTypes.push(q.type);
  }

  setTimeout(() => {
    qs.currentQ++;
    qs.answered = false;
    renderReadingQuiz();
  }, 1200);
}

async function finishReadingQuiz() {
  const qs = readingState.quizState;
  const content = document.getElementById('reading-detail-content');
  if (!content) return;

  const total = qs.questions.length;
  const pct = Math.round((qs.correct / total) * 100);
  const reading = APP_DATA.reading.find(r => r.id === qs.readingId);

  // Save progress
  const existing = await getReadingProgress(qs.readingId) || {};
  await saveReadingProgress({
    ...existing,
    reading_id: qs.readingId,
    level: reading?.level || APP_STATE.currentLevel,
    completed: pct >= 60,
    score: pct,
    mistake_count: (existing.mistake_count || 0) + qs.wrong,
    mistake_types: [...(existing.mistake_types || []), ...qs.mistakeTypes],
    wpm: qs.wpm,
    last_attempt: new Date().toISOString()
  });

  const emoji = pct >= 80 ? '✅' : pct >= 60 ? '✔' : '❌';
  const msg = pct >= 80 ? 'Pemahaman sangat baik!' : pct >= 60 ? 'Bagus! Terus berlatih.' : 'Baca lagi teksnya ya!';

  // Analyze mistake types
  const mistakeBreakdown = {};
  qs.mistakeTypes.forEach(t => {
    mistakeBreakdown[t] = (mistakeBreakdown[t] || 0) + 1;
  });

  const typeLabels = { detail: 'Detail', main_idea: 'Main Idea', vocabulary: 'Vocabulary', inference: 'Inference' };

  content.innerHTML = `
    <div class="empty-state animate-bounce-in">
      <div class="empty-state-icon">${emoji}</div>
      <div class="empty-state-title">Quiz Selesai!</div>
      <div style="text-align:center;margin:16px 0">
        <div style="font-size:48px;font-weight:800;background:var(--gradient-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${pct}%</div>
        <div class="text-secondary text-sm">${qs.correct} benar dari ${total} soal</div>
        <div class="text-muted text-xs mt-sm">${msg}</div>
        <div class="badge badge-yellow" style="margin-top:10px;font-size:12px;padding:4px 10px">⚡ Kecepatan: ${qs.wpm} WPM</div>
      </div>

      ${qs.mistakeTypes.length > 0 ? `
        <div class="detail-section" style="width:100%;margin-bottom:16px">
          <h3>Kelemahan Quiz Ini</h3>
          ${Object.entries(mistakeBreakdown).map(([type, count]) => `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-color)">
              <span class="text-sm text-secondary">${typeLabels[type] || type}</span>
              <span class="badge badge-red">${count} salah</span>
            </div>
          `).join('')}
        </div>
      ` : '<div class="badge badge-teal" style="margin-bottom:16px">✅ Tidak ada kesalahan!</div>'}

      <div class="progress-bar-container" style="width:100%;margin-bottom:16px">
        <div class="progress-bar ${pct >= 80 ? 'teal' : pct >= 60 ? 'purple' : 'red'}" style="width:${pct}%"></div>
      </div>
      <button class="btn btn-primary btn-block" onclick="startReadingQuiz('${qs.readingId}')">Ulangi Quiz</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="openReadingDetail('${qs.readingId}')">Baca Lagi</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="closeModal('reading-detail-modal');renderReading()">← Kembali ke Daftar</button>
    </div>
  `;

  readingState.quizState = null;
}

// ─── Saved Vocab Rendering & Filter Methods ───
async function renderSavedVocab() {
  const container = document.getElementById('vocab-save-list');
  if (!container) return;

  const list = await getSavedVocab();
  const searchQuery = (document.getElementById('vocab-search')?.value || '').toLowerCase().trim();

  // Filter list based on search query
  const filteredList = list.filter(w => 
    w.word.toLowerCase().includes(searchQuery) || 
    w.meaning.toLowerCase().includes(searchQuery) ||
    w.context.toLowerCase().includes(searchQuery)
  );

  if (filteredList.length === 0) {
    if (searchQuery) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: var(--text-muted)">
          <div style="font-size:32px;margin-bottom:10px">🔍</div>
          <div>Tidak ada hasil untuk "${searchQuery}"</div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted)">
          <div style="font-size:46px;margin-bottom:14px">⭐</div>
          <h3 style="font-size:16px;font-weight:700;color:var(--text-soft);margin-bottom:6px">Belum ada kosakata disimpan</h3>
          <p style="font-size:13px;max-width:320px;margin:0 auto">Ketuk kosakata bergaris bawah di dalam cerita/artikel dan simpan kata yang ingin kamu pelajari lebih lanjut.</p>
        </div>
      `;
    }
    return;
  }

  // Sort list: newest first
  filteredList.sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = filteredList.map(w => {
    return `
      <div class="vocab-flip-card" onclick="this.classList.toggle('flipped')">
        <button class="vocab-delete-btn" onclick="handleDeleteSavedWordClick('${w.word.replace(/'/g, "\\'")}', event)" title="Hapus dari daftar">×</button>
        <div class="vocab-flip-card-inner">
          <!-- Front face: English Word & Context -->
          <div class="vocab-flip-card-front">
            <div class="vocab-flip-word">${w.word}</div>
            <div class="vocab-flip-context">${w.context}</div>
            <div style="font-size: 9px; color: var(--text-muted); margin-top: 6px; font-weight:500">Ketuk untuk arti</div>
          </div>
          <!-- Back face: Meaning -->
          <div class="vocab-flip-card-back">
            <div class="vocab-flip-meaning">${w.meaning}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function handleDeleteSavedWordClick(word, event) {
  if (event) event.stopPropagation(); // Prevent card from flipping when clicking delete
  await deleteWord(word);
  renderSavedVocab();
}

function filterSavedVocab() {
  renderSavedVocab();
}
