/**
 * English Master - Vocabulary Page
 * Handles vocabulary list, flashcard, idiom, slang tabs
 */

let vocabState = {
  activeTab: 'vocabulary',
  vocabMode: 'list',       // 'list' | 'flashcard'
  filter: 'all',
  searchQuery: '',
  limit: 60,
  flashcardIndex: 0,
  flashcardQueue: [],
  isFlashcardMode: false,
  listObserver: null,
  currentItemsList: []
};

function escapeJsArg(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/\r?\n/g, ' ');
}

function renderAudioIconOnlyBtn(text, type, id, extraClass = '') {
  const safe = escapeJsArg(text);
  const safeId = escapeJsArg(id);
  return `<button type="button" class="audio-btn ${extraClass}" title="Putar ulang suara" aria-label="Putar ulang suara" onclick="speakText(event, '${safe}', '${type}', '${safeId}')">${typeof AUDIO_SPEAKER_SVG !== 'undefined' ? AUDIO_SPEAKER_SVG : ''}</button>`;
}

async function setFlashcardAudioAccent(accent) {
  if (window.AudioEngine) {
    await AudioEngine.saveSettings({ accent });
    if (vocabState.vocabMode === 'flashcard') {
      await renderFlashcardMode(APP_STATE.currentLevel);
    }
  }
}

async function setFlashcardAudioRate(rate) {
  if (window.AudioEngine) {
    await AudioEngine.saveSettings({ rate });
    if (vocabState.vocabMode === 'flashcard') {
      await renderFlashcardMode(APP_STATE.currentLevel);
    }
  }
}

async function toggleFlashcardAutoPlay() {
  if (window.AudioEngine) {
    await AudioEngine.saveSettings({ autoPlay: !AudioEngine.settings.autoPlay });
    if (vocabState.vocabMode === 'flashcard') {
      await renderFlashcardMode(APP_STATE.currentLevel);
    }
  }
}

async function renderVocabulary() {
  await switchVocabTab(vocabState.activeTab);
}

// ─── Tab Switching ────────────────────────────────────────────────────────────
async function switchVocabTab(tab) {
  vocabState.activeTab = tab;
  vocabState.searchQuery = '';
  vocabState.currentPage = 0;

  // Update tab UI
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // Reset vocab mode saat pindah tab
  if (tab !== 'vocabulary') vocabState.vocabMode = 'list';

  // Sembunyikan/tampilkan sub-mode switcher
  const modeSwitcher = document.getElementById('vocab-mode-switcher');
  if (modeSwitcher) {
    modeSwitcher.style.display = tab === 'vocabulary' ? 'flex' : 'none';
  }

  // Sembunyikan/tampilkan filter chips (hanya saat list mode)
  const filters = document.getElementById('vocab-filters');
  if (filters) {
    filters.style.display = (tab === 'vocabulary' && vocabState.vocabMode === 'list') ? 'flex' : 'none';
  }

  // Reset infinite scroll limit
  vocabState.limit = 60;
  if (vocabState.listObserver) {
    vocabState.listObserver.disconnect();
    vocabState.listObserver = null;
  }

  // Render content
  switch (tab) {
    case 'vocabulary':
      if (vocabState.vocabMode === 'flashcard') {
        await startFlashcardMode(APP_STATE.currentLevel);
      } else {
        await renderVocabList();
      }
      break;
    case 'idiom':
      renderIdiomList();
      break;
    case 'slang':
      renderSlangList();
      break;
  }
}

// ─── Vocabulary List ──────────────────────────────────────────────────────────
async function renderVocabList() {
  const container = document.getElementById('vocab-content');
  if (!container) return;

  // Hentikan observer lama jika ada
  if (vocabState.listObserver) {
    vocabState.listObserver.disconnect();
    vocabState.listObserver = null;
  }

  const level = APP_STATE.currentLevel;
  const vocab = getVocabByLevel(level);
  const allProgress = await getAllVocabProgress();
  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.word_id] = p; });

  let filtered = vocab;

  // Filter status
  if (vocabState.filter === 'learned') {
    filtered = vocab.filter(v => {
      const p = progressMap[v.id + '_' + level];
      return p && p.seen;
    });
  } else if (vocabState.filter === 'mastered') {
    filtered = vocab.filter(v => {
      const p = progressMap[v.id + '_' + level];
      return p && p.mastery_score >= 5; // Box >= 5 dianggap mastered
    });
  }
  // Filter pencarian
  if (vocabState.searchQuery) {
    const q = vocabState.searchQuery.toLowerCase();
    filtered = filtered.filter(v =>
      v.word.toLowerCase().includes(q) ||
      v.meaning.toLowerCase().includes(q)
    );
  }

  // Sort by mastery score descending (most mastered first)
  filtered.sort((a, b) => {
    const progA = progressMap[a.id + '_' + level];
    const progB = progressMap[b.id + '_' + level];
    const scoreA = progA ? (progA.mastery_score || 0) : 0;
    const scoreB = progB ? (progB.mastery_score || 0) : 0;

    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    const seenA = progA ? (progA.seen ? 1 : 0) : 0;
    const seenB = progB ? (progB.seen ? 1 : 0) : 0;
    if (seenB !== seenA) {
      return seenB - seenA;
    }
    return vocab.indexOf(a) - vocab.indexOf(b);
  });

  vocabState.currentItemsList = filtered;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <div class="empty-state-title">Tidak ada kata ditemukan</div>
        <div class="empty-state-desc">Coba ubah filter atau kata kunci pencarian</div>
      </div>
    `;
    return;
  }

  const slice = filtered.slice(0, vocabState.limit);

  const totalMastered = filtered.filter(v => {
    const p = progressMap[v.id + '_' + level];
    return p && p.mastery_score >= 5;
  }).length;
  const totalLearned = filtered.filter(v => {
    const p = progressMap[v.id + '_' + level];
    return p && p.seen;
  }).length;

  const html = slice.map(v => {
    const key = v.id + '_' + level;
    const prog = progressMap[key];
    const box = prog ? (prog.mastery_score || 0) : 0;
    const isSeen = prog ? prog.seen : false;
    const masteryPercent = Math.min(100, Math.round((box / 6) * 100));

    const safeWord = escapeJsArg(v.word);
    return `
      <div class="vocab-card" onclick="speakText(event, '${safeWord}', 'vocab', '${key}')" id="word-${key}">
        <span class="lv ${level === 'beginner' ? 'N4' : level === 'english' ? 'N3' : 'N3'}" style="${level === 'toefl' ? 'background:var(--accent-soft);color:var(--accent)' : ''}">${level.toUpperCase()}</span>
        <div class="kanji" style="font-family:var(--font);font-size:24px;font-weight:800;color:var(--text);line-height:1.2">${v.word}</div>
        <div class="arti" style="font-size:14px;color:var(--text-soft);margin-top:10px;padding-top:10px;border-top:1px solid var(--border-soft);line-height:1.4">${v.meaning}</div>
        <div class="mastery" style="margin-top:10px;height:5px;border-radius:99px;background:var(--surface-2);overflow:hidden">
          <div style="height:100%;background:var(--green);width:${masteryPercent}%;transition:width 0.3s"></div>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="vocab-stats-row" style="margin-bottom:16px">
      <span><strong>${filtered.length}</strong> kata</span>
      <span class="vsr-dot">·</span>
      <span><strong>${totalLearned}</strong> dipelajari</span>
      <span class="vsr-dot">·</span>
      <span>✅ <strong>${totalMastered}</strong> dikuasai</span>
    </div>
    <div class="vocab-grid">
      ${html}
    </div>
    <div id="vocab-more-trigger" style="text-align:center;margin-top:18px"></div>
  `;

  // Setup infinite scroll
  const trigger = document.getElementById('vocab-more-trigger');
  if (trigger && filtered.length > slice.length) {
    trigger.innerHTML = `
      <div style="padding:16px;color:var(--text-muted);font-size:13px;display:flex;align-items:center;justify-content:center;gap:8px">
        <div class="spinner" style="width:20px;height:20px;border-width:2px;margin:0"></div>
        Memuat lebih banyak...
      </div>
    `;
    vocabState.listObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        vocabState.limit += 60;
        renderVocabList();
      }
    }, { rootMargin: '150px' });
    vocabState.listObserver.observe(trigger);
  } else if (filtered.length > 0) {
    trigger.innerHTML = `<div style="padding:16px;color:var(--text-muted);font-size:13px">Semua kosakata telah ditampilkan</div>`;
  }
}

/**
 * Render green underline bar sebagai indikator mastery
 * Menggantikan mastery dots
 */
function renderMasteryBar(score, status) {
  if (status === 'not_started' || score <= 0) return '';
  const pct = Math.min(100, Math.round((score / 8) * 100));
  const color = status === 'mastered'
    ? 'var(--accent-teal)'
    : score >= 4
      ? 'var(--accent-purple)'
      : 'var(--accent-orange)';
  return `
    <div class="mastery-underline-bar">
      <div class="mastery-underline-fill" style="width:${pct}%;background:${color}"></div>
    </div>
  `;
}

/**
 * Render status icon kecil di sisi kanan word card
 */
function renderStatusIcon(status) {
  if (status === 'mastered') return '<span class="status-icon status-mastered">✓</span>';
  if (status === 'learning') return '<span class="status-icon status-learning">◉</span>';
  return '';
}

function searchVocab(query) {
  vocabState.searchQuery = query;
  vocabState.limit = 60;
  if (vocabState.activeTab === 'vocabulary') renderVocabList();
  else if (vocabState.activeTab === 'idiom') renderIdiomList();
  else if (vocabState.activeTab === 'slang') renderSlangList();
}

function filterVocab(filter) {
  vocabState.filter = filter;
  vocabState.limit = 60;
  document.querySelectorAll('.filter-chip').forEach(c => {
    c.classList.toggle('active', c.dataset.filter === filter);
  });
  renderVocabList();
}

// ─── Word Detail Modal ────────────────────────────────────────────────────────
async function openWordDetail(wordId, level) {
  let list = vocabState.currentItemsList || [];
  let index = list.findIndex(v => String(v.id) === String(wordId));
  if (index === -1) {
    list = getVocabByLevel(level);
    index = list.findIndex(v => String(v.id) === String(wordId));
    vocabState.currentItemsList = list;
  }
  const word = list[index];
  if (!word) return;

  const key = wordId + '_' + level;
  const prog = await getVocabProgress(key) || {
    word_id: key,
    level,
    mastery_score: 0,
    review_count: 0,
    correct_count: 0,
    wrong_count: 0,
    status: 'not_started',
    seen: false,
    due: 0,
    last_incorrect: false
  };

  const modal = document.getElementById('word-detail-modal');
  const content = document.getElementById('word-detail-content');
  if (!modal || !content) return;

  const safeWord = escapeJsArg(word.word);
  content.innerHTML = `
    <div class="word-detail-header">
      <span class="word-detail-english" style="cursor:pointer" title="Klik untuk ulang suara" onclick="speakText(event, '${safeWord}', 'vocab', '${key}')">${word.word}</span>
      <div class="phonetic-text" id="word-detail-phonetic"></div>
      <div class="word-detail-meaning">${word.meaning}</div>
      <div style="margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">
        <span class="badge ${getMasteryBadgeClass(prog.status)}">${getMasteryLabel(prog.status)}</span>
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-mini">
        <div class="stat-mini-val">${prog.review_count}</div>
        <div class="stat-mini-lbl">Review</div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-val" style="color:var(--accent-teal)">${prog.correct_count}</div>
        <div class="stat-mini-lbl">Benar</div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-val" style="color:var(--accent-red)">${prog.wrong_count}</div>
        <div class="stat-mini-lbl">Salah</div>
      </div>
    </div>

    <div class="detail-section">
      <h3>Leitner Box Level</h3>
      <div style="display:flex;align-items:center;gap:12px">
        <div class="progress-bar-container" style="flex:1">
          <div class="progress-bar ${prog.mastery_score >= 5 ? 'teal' : 'purple'}" 
               style="width:${Math.min(100, Math.round((prog.mastery_score / 6) * 100))}%"></div>
        </div>
        <span style="font-weight:700;font-size:18px;color:var(--text-primary)">Box ${prog.mastery_score}/6</span>
      </div>
    </div>

    <div class="flashcard-container" style="margin: 16px 0">
      <div class="flashcard" id="detail-flashcard" data-word="${safeWord}" data-key="${key}" onclick="flipDetailCard()">
        <div class="flashcard-face flashcard-front">
          <div class="flashcard-word">${word.word}</div>
          <div class="flashcard-hint">Tap untuk lihat arti</div>
        </div>
        <div class="flashcard-face flashcard-back">
          <div class="flashcard-meaning">${word.meaning}</div>
          <div class="fc-audio-btn">
            ${renderAudioIconOnlyBtn(word.word, 'vocab', key)}
          </div>
          <div class="text-muted text-sm" style="margin-top:8px">Bagaimana tingkat kesulitanmu?</div>
        </div>
      </div>
    </div>

    <div class="flashcard-actions">
      <button class="srs-btn srs-hard" onclick="rateWord('${key}', '${level}', 'hard')">
        <span class="s-label">Sulit</span>
      </button>
      <button class="srs-btn srs-medium" onclick="rateWord('${key}', '${level}', 'medium')">
        <span class="s-label">Lumayan</span>
      </button>
      <button class="srs-btn srs-easy" onclick="rateWord('${key}', '${level}', 'easy')">
        <span class="s-label">Mudah</span>
      </button>
    </div>

    <div class="modal-nav-row" style="display:flex;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index > 0 ? '' : 'disabled'} onclick="${index > 0 ? "openWordDetail('" + list[index - 1].id + "', '" + level + "')" : ""}">
        ← Sebelumnya
      </button>
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index < list.length - 1 ? '' : 'disabled'} onclick="${index < list.length - 1 ? "openWordDetail('" + list[index + 1].id + "', '" + level + "')" : ""}">
        Berikutnya →
      </button>
    </div>
  `;

  openModal('word-detail-modal');

  // Instant zero-delay pronunciation on open/next/prev + prefetch adjacent words
  if (window.AudioEngine) {
    AudioEngine.speak(word.word, { type: 'vocab', id: key, force: true });
    if (list[index + 1]) AudioEngine.prefetch(list[index + 1].word, { type: 'vocab', id: list[index + 1].id + '_' + level });
    if (list[index - 1]) AudioEngine.prefetch(list[index - 1].word, { type: 'vocab', id: list[index - 1].id + '_' + level });

    AudioEngine.getPhonetic(word.word).then(ph => {
      const phEl = document.getElementById('word-detail-phonetic');
      if (phEl && ph) phEl.textContent = ph;
    }).catch(() => {});
  }
}

function flipDetailCard() {
  const card = document.getElementById('detail-flashcard');
  if (card) {
    card.classList.toggle('flipped');
    const isFlipped = card.classList.contains('flipped');
    const actions = card.closest('.modal-sheet').querySelector('.flashcard-actions');
    if (actions) {
      actions.classList.toggle('active', isFlipped);
    }
    if (isFlipped && window.AudioEngine) {
      const w = card.dataset.word;
      const k = card.dataset.key;
      const backBtn = card.querySelector('.flashcard-back .audio-btn');
      if (w) AudioEngine.speak(w, { type: 'vocab', id: k, btn: backBtn, force: true });
    }
  }
}

async function rateWord(wordKey, level, rating) {
  const card = document.getElementById('detail-flashcard');
  if (card && !card.classList.contains('flipped')) {
    showToast('Harap balik kartu terlebih dahulu untuk melihat arti!', 'warning');
    return;
  }

  const existing = await getVocabProgress(wordKey) || {
    word_id: wordKey,
    level,
    mastery_score: 0,
    review_count: 0,
    correct_count: 0,
    wrong_count: 0,
    status: 'not_started',
    seen: false,
    due: 0,
    last_incorrect: false
  };

  existing.seen = true;
  existing.review_count++;

  const DAY = 86400000;
  const BOX_DAYS = [0, 1, 2, 4, 8, 16, 30];
  const MAX_BOX = 6;
  const MASTER_BOX = 5;

  if (rating === 'hard') {
    existing.wrong_count++;
    existing.mastery_score = Math.max(0, existing.mastery_score - 1);
    existing.last_incorrect = true;
  } else if (rating === 'medium') {
    existing.correct_count++;
    existing.mastery_score = Math.min(MAX_BOX, existing.mastery_score + 1);
    existing.last_incorrect = false;
  } else { // easy
    existing.correct_count++;
    existing.mastery_score = Math.min(MAX_BOX, existing.mastery_score + 2);
    existing.last_incorrect = false;
  }

  existing.status = existing.mastery_score >= MASTER_BOX ? 'mastered' : 'learning';
  existing.due = Date.now() + BOX_DAYS[existing.mastery_score] * DAY;
  existing.last_review = new Date().toISOString();

  await saveVocabProgress(existing);

  const msgs = {
    hard: 'Sulit (Box Mundur)',
    medium: 'Lumayan (Maju 1 Box)',
    easy: '✅ Mudah (Maju 2 Box)'
  };
  showToast(msgs[rating], rating === 'hard' ? 'error' : rating === 'easy' ? 'success' : 'info');

  openWordDetail(wordKey.split('_')[0], level);
}

// ─── Vocab Mode Switcher ──────────────────────────────────────────────────────
async function switchVocabMode(mode) {
  vocabState.vocabMode = mode;

  // Update mode button UI
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  // Show/hide filter chips
  const filters = document.getElementById('vocab-filters');
  if (filters) {
    filters.style.display = mode === 'list' ? 'flex' : 'none';
  }

  if (mode === 'list') {
    await renderVocabList();
  } else {
    await startFlashcardMode(APP_STATE.currentLevel);
  }
}

// Spaced-repetition study queue builder
function buildStudyQueue(vocab, allProgress, level) {
  let pool = vocab.slice();
  const t = Date.now();
  const DAY = 86400000;

  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.word_id] = p; });

  return pool.map(v => {
    const s = progressMap[v.id + '_' + level];
    let prio;
    if (!s || !s.seen) {
      prio = 10000; // Tier 4: Unseen
    } else if (s.last_incorrect) {
      prio = 8000 + (s.wrong_count || 0) * 10; // Tier 3: Incorrect
    } else {
      const due = s.due || 0;
      const daysOverdue = Math.min(100, (t - due) / DAY);
      if (due <= t) {
        prio = 5000 + daysOverdue - (s.mastery_score || 0) * 10; // Tier 2: Due
      } else {
        prio = daysOverdue - (s.mastery_score || 0) * 10; // Tier 1: Not due
      }
    }
    return { v, prio, r: Math.random() };
  }).sort((a, b) => (b.prio - a.prio) || (a.r - b.r)).map(x => x.v);
}

// ─── Flashcard Mode ───────────────────────────────────────────────────────────
async function startFlashcardMode(level) {
  const vocab = getVocabByLevel(level);
  if (vocab.length === 0) {
    showToast('Tidak ada kata untuk level ini.', 'warning');
    return;
  }

  const allProgress = await getAllVocabProgress();
  const queue = buildStudyQueue(vocab, allProgress, level);

  vocabState.flashcardQueue = queue.slice(0, 30); // 30 kata per sesi
  vocabState.flashcardIndex = 0;
  vocabState.isFlashcardMode = true;

  await renderFlashcardMode(level);
}

async function renderFlashcardMode(level) {
  const container = document.getElementById('vocab-content');
  if (!container) return;

  const queue = vocabState.flashcardQueue;
  const idx = vocabState.flashcardIndex;
  const total = queue.length;

  if (idx >= total) {
    container.innerHTML = `
      <div class="empty-state animate-bounce-in">
        <div class="empty-state-icon">✅</div>
        <div class="empty-state-title">Sesi Selesai!</div>
        <div class="empty-state-desc">Kamu telah meninjau ${total} kata.</div>
        <button class="btn btn-primary mt-md" onclick="startFlashcardMode('${level}')">Ulangi Sesi</button>
      </div>
    `;
    return;
  }

  const word = queue[idx];
  
  // Calculate overall vocabulary progress percentage for this level
  const allProgress = await getAllVocabProgress();
  const levelVocab = getVocabByLevel(level);
  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.word_id] = p; });

  const totalVocab = levelVocab.length;
  const studiedVocab = levelVocab.filter(v => {
    const p = progressMap[v.id + '_' + level];
    return p && p.seen;
  }).length;

  const overallPct = totalVocab > 0 ? Math.round((studiedVocab / totalVocab) * 100) : 0;

  if (window.AudioEngine) await AudioEngine.init();
  const aSettings = window.AudioEngine?.settings || { accent: 'us', rate: 1.0, autoPlay: false };
  const fcWordKey = word.id + '_' + level;

  container.innerHTML = `
    <div class="fc-header">
      <div class="fc-counter">
        <span class="fc-current">${idx + 1}</span>
        <span class="fc-sep">/</span>
        <span class="fc-total">${total}</span>
      </div>
      <div class="fc-pct">${overallPct}%</div>
    </div>
    <div class="progress-bar-container" style="margin-bottom:14px">
      <div class="progress-bar purple" style="width:${overallPct}%"></div>
    </div>

    <div class="audio-toolbar">
      <div class="audio-toolbar-group">
        <span class="text-muted" style="font-weight:600">Aksen:</span>
        <button type="button" class="audio-chip ${aSettings.accent === 'us' ? 'active' : ''}" onclick="setFlashcardAudioAccent('us')">US</button>
        <button type="button" class="audio-chip ${aSettings.accent === 'uk' ? 'active' : ''}" onclick="setFlashcardAudioAccent('uk')">UK</button>
      </div>
      <div class="audio-toolbar-group">
        <span class="text-muted" style="font-weight:600">Speed:</span>
        <button type="button" class="audio-chip ${aSettings.rate === 0.75 ? 'active' : ''}" onclick="setFlashcardAudioRate(0.75)">0.75x</button>
        <button type="button" class="audio-chip ${aSettings.rate === 1 ? 'active' : ''}" onclick="setFlashcardAudioRate(1)">1x</button>
        <button type="button" class="audio-chip ${aSettings.rate === 1.25 ? 'active' : ''}" onclick="setFlashcardAudioRate(1.25)">1.25x</button>
      </div>
    </div>

    <div class="flashcard-container">
      <div class="flashcard" id="fc-card" onclick="flipFC()">
        <div class="flashcard-face flashcard-front">
          <div class="fc-level-badge">${word.level}</div>
          <div class="flashcard-word">${word.word}</div>
          <div class="phonetic-text" id="fc-phonetic"></div>
          <div class="flashcard-hint" style="margin-top:14px">Tap kartu untuk lihat arti</div>
        </div>
        <div class="flashcard-face flashcard-back">
          <div class="flashcard-meaning">${word.meaning}</div>
          <div class="fc-word-back">${word.word}</div>
          <div class="fc-audio-btn">
            ${renderAudioIconOnlyBtn(word.word, 'vocab', fcWordKey)}
          </div>
          <div class="text-muted text-sm" style="margin-top:10px">Seberapa mudah kata ini?</div>
        </div>
      </div>
    </div>

    <div class="flashcard-actions">
      <button class="srs-btn srs-hard" onclick="rateFC('${level}', 'hard')">
        <span class="s-label">Sulit</span>
      </button>
      <button class="srs-btn srs-medium" onclick="rateFC('${level}', 'medium')">
        <span class="s-label">Lumayan</span>
      </button>
      <button class="srs-btn srs-easy" onclick="rateFC('${level}', 'easy')">
        <span class="s-label">Mudah</span>
      </button>
    </div>
    <div class="fc-shortcuts-hint">Pintasan keyboard: <strong>Space</strong> balik kartu · <strong>R</strong> ulang suara · <strong>1 / 2 / 3</strong> nilai</div>
  `;

  // Prefetch current card + next 3 cards immediately so flipping has 0ms delay!
  if (window.AudioEngine) {
    AudioEngine.prefetch(word.word, { type: 'vocab', id: fcWordKey });
    for (let lookahead = 1; lookahead <= 3; lookahead++) {
      const nextWord = queue[idx + lookahead];
      if (nextWord) {
        AudioEngine.prefetch(nextWord.word, { type: 'vocab', id: nextWord.id + '_' + level });
      }
    }
    AudioEngine.getPhonetic(word.word).then(ph => {
      const el = document.getElementById('fc-phonetic');
      if (el && ph) el.textContent = ph;
    }).catch(() => {});
  }
}

function flipFC() {
  const card = document.getElementById('fc-card');
  if (card) {
    card.classList.toggle('flipped');
    const isFlipped = card.classList.contains('flipped');
    const actions = document.querySelector('.flashcard-actions');
    if (actions) {
      actions.classList.toggle('active', isFlipped);
    }
    // Auto-play immediately when flipped to the back (0ms delay via prefetch!)
    if (isFlipped && window.AudioEngine) {
      const word = vocabState.flashcardQueue[vocabState.flashcardIndex];
      if (word) {
        const backBtn = card.querySelector('.flashcard-back .audio-btn');
        AudioEngine.speak(word.word, {
          type: 'vocab',
          id: word.id + '_' + APP_STATE.currentLevel,
          btn: backBtn,
          force: true
        });
      }
    }
  }
}

async function rateFC(level, rating) {
  const card = document.getElementById('fc-card');
  if (card && !card.classList.contains('flipped')) {
    showToast('Harap balik kartu terlebih dahulu untuk melihat arti!', 'warning');
    return;
  }

  const word = vocabState.flashcardQueue[vocabState.flashcardIndex];
  if (!word) return;

  const key = word.id + '_' + level;
  const existing = await getVocabProgress(key) || {
    word_id: key,
    level,
    mastery_score: 0,
    review_count: 0,
    correct_count: 0,
    wrong_count: 0,
    status: 'not_started',
    seen: false,
    due: 0,
    last_incorrect: false
  };

  existing.seen = true;
  existing.review_count++;

  const DAY = 86400000;
  const BOX_DAYS = [0, 1, 2, 4, 8, 16, 30];
  const MAX_BOX = 6;
  const MASTER_BOX = 5;

  if (rating === 'hard') {
    existing.wrong_count++;
    existing.mastery_score = Math.max(0, existing.mastery_score - 1);
    existing.last_incorrect = true;
  } else if (rating === 'medium') {
    existing.correct_count++;
    existing.mastery_score = Math.min(MAX_BOX, existing.mastery_score + 1);
    existing.last_incorrect = false;
  } else { // easy
    existing.correct_count++;
    existing.mastery_score = Math.min(MAX_BOX, existing.mastery_score + 2);
    existing.last_incorrect = false;
  }

  existing.status = existing.mastery_score >= MASTER_BOX ? 'mastered' : 'learning';
  existing.due = Date.now() + BOX_DAYS[existing.mastery_score] * DAY;
  existing.last_review = new Date().toISOString();

  await saveVocabProgress(existing);

  vocabState.flashcardIndex++;
  await renderFlashcardMode(level);
}

async function skipFC(level) {
  vocabState.flashcardIndex++;
  await renderFlashcardMode(level);
}

function exitFlashcardMode() {
  vocabState.isFlashcardMode = false;
  vocabState.vocabMode = 'list';
  // Update mode button UI
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === 'list');
  });
  const filters = document.getElementById('vocab-filters');
  if (filters) filters.style.display = 'flex';
  renderVocabList();
}

// ─── Idiom List ───────────────────────────────────────────────────────────────
function renderIdiomList() {
  const container = document.getElementById('vocab-content');
  if (!container) return;

  const query = vocabState.searchQuery.toLowerCase();
  let idioms = APP_DATA.idioms;
  if (query) {
    idioms = idioms.filter(i => i.idiom.toLowerCase().includes(query) || i.meaning.toLowerCase().includes(query));
  }

  vocabState.currentItemsList = idioms;

  if (idioms.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <div class="empty-state-title">Tidak ada idiom ditemukan</div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="vocab-stats-row" style="margin-bottom:16px">
      <span><strong>${idioms.length}</strong> idiom</span>
    </div>
    <div class="single-column-list" style="display:flex;flex-direction:column;gap:12px">
      ${idioms.map(item => `
        <div class="vocab-card" onclick="openIdiomDetail('${item.id}')">
          <span class="lv N3" style="background:var(--violet-soft);color:var(--violet)">IDIOM</span>
          <div class="kanji" style="font-family:var(--font);font-size:20px;font-weight:800;color:var(--text);line-height:1.2">${item.idiom}</div>
          <div class="arti" style="font-size:14px;color:var(--text-soft);margin-top:10px;padding-top:10px;border-top:1px solid var(--border-soft);line-height:1.4">${item.meaning}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function openIdiomDetail(id) {
  let list = vocabState.currentItemsList || [];
  let index = list.findIndex(item => item.id === id);
  if (index === -1) {
    list = APP_DATA.idioms;
    index = list.findIndex(item => item.id === id);
    vocabState.currentItemsList = list;
  }
  const item = list[index];
  if (!item) return;

  const content = document.getElementById('word-detail-content');
  if (!content) return;

  content.innerHTML = `
    <div class="word-detail-header">
      <div style="display:flex;align-items:center;justify-content:center;gap:10px">
        <span class="word-detail-english" style="font-size:22px">${item.idiom}</span>
        ${renderAudioIconOnlyBtn(item.idiom, 'idiom', item.id, 'idiom-replay-btn')}
      </div>
      <div class="word-detail-meaning">${item.meaning}</div>
    </div>
    ${item.nuance ? `
      <div class="detail-section" style="margin-top:16px">
        <h3>Nuance / Konteks</h3>
        <p class="text-secondary text-sm" style="line-height:1.7">${item.nuance}</p>
      </div>
    ` : ''}

    <div class="modal-nav-row" style="display:flex;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index > 0 ? '' : 'disabled'} onclick="${index > 0 ? "openIdiomDetail('" + list[index - 1].id + "')" : ""}">
        ← Sebelumnya
      </button>
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index < list.length - 1 ? '' : 'disabled'} onclick="${index < list.length - 1 ? "openIdiomDetail('" + list[index + 1].id + "')" : ""}">
        Berikutnya →
      </button>
    </div>
  `;
  openModal('word-detail-modal');

  // Auto-play immediately when opened or navigated via Next/Prev + prefetch adjacent
  if (window.AudioEngine) {
    const replayBtn = content.querySelector('.idiom-replay-btn');
    AudioEngine.speak(item.idiom, { type: 'idiom', id: item.id, btn: replayBtn, force: true });
    if (list[index + 1]) AudioEngine.prefetch(list[index + 1].idiom, { type: 'idiom', id: list[index + 1].id });
    if (list[index - 1]) AudioEngine.prefetch(list[index - 1].idiom, { type: 'idiom', id: list[index - 1].id });
  }
}

// ─── Slang List ───────────────────────────────────────────────────────────────
function renderSlangList() {
  const container = document.getElementById('vocab-content');
  if (!container) return;

  const query = vocabState.searchQuery.toLowerCase();
  let slang = APP_DATA.slang;
  if (query) {
    slang = slang.filter(s => s.slang.toLowerCase().includes(query) || s.meaning.toLowerCase().includes(query));
  }

  vocabState.currentItemsList = slang;

  if (slang.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <div class="empty-state-title">Tidak ada slang ditemukan</div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="vocab-stats-row" style="margin-bottom:16px">
      <span><strong>${slang.length}</strong> slang kata</span>
    </div>
    <div class="single-column-list" style="display:flex;flex-direction:column;gap:12px">
      ${slang.map(item => `
        <div class="vocab-card" onclick="openSlangDetail('${item.id}')">
          <span class="lv N4" style="background:var(--accent-soft);color:#b45309">SLANG</span>
          <div class="kanji" style="font-family:var(--font);font-size:20px;font-weight:800;color:var(--text);line-height:1.2">${item.slang}</div>
          <div class="arti" style="font-size:14px;color:var(--text-soft);margin-top:10px;padding-top:10px;border-top:1px solid var(--border-soft);line-height:1.4">${item.meaning}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function openSlangDetail(id) {
  let list = vocabState.currentItemsList || [];
  let index = list.findIndex(item => item.id === id);
  if (index === -1) {
    list = APP_DATA.slang;
    index = list.findIndex(item => item.id === id);
    vocabState.currentItemsList = list;
  }
  const item = list[index];
  if (!item) return;

  const content = document.getElementById('word-detail-content');
  if (!content) return;

  content.innerHTML = `
    <div class="word-detail-header">
      <div style="display:flex;align-items:center;justify-content:center;gap:10px">
        <span class="word-detail-english" style="font-size:22px">${item.slang}</span>
        ${renderAudioIconOnlyBtn(item.slang, 'slang', item.id, 'slang-replay-btn')}
      </div>
      <div class="word-detail-meaning">${item.meaning}</div>
    </div>
    ${item.example ? `
      <div class="detail-section" style="margin-top:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
          <h3 style="margin:0">Contoh Kalimat</h3>
          ${renderAudioIconOnlyBtn(item.example, 'slang_ex', item.id, 'audio-btn-sm')}
        </div>
        <div class="example-item">${item.example}</div>
      </div>
    ` : ''}

    <div class="modal-nav-row" style="display:flex;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index > 0 ? '' : 'disabled'} onclick="${index > 0 ? "openSlangDetail('" + list[index - 1].id + "')" : ""}">
        ← Sebelumnya
      </button>
      <button class="btn btn-ghost" style="flex:1;gap:4px;" ${index < list.length - 1 ? '' : 'disabled'} onclick="${index < list.length - 1 ? "openSlangDetail('" + list[index + 1].id + "')" : ""}">
        Berikutnya →
      </button>
    </div>
  `;
  openModal('word-detail-modal');

  // Auto-play immediately when opened or navigated via Next/Prev + prefetch adjacent
  if (window.AudioEngine) {
    const replayBtn = content.querySelector('.slang-replay-btn');
    AudioEngine.speak(item.slang, { type: 'slang', id: item.id, btn: replayBtn, force: true });
    if (list[index + 1]) AudioEngine.prefetch(list[index + 1].slang, { type: 'slang', id: list[index + 1].id });
    if (list[index - 1]) AudioEngine.prefetch(list[index - 1].slang, { type: 'slang', id: list[index - 1].id });
  }
}

// ─── Flashcard Keyboard Shortcuts ─────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (vocabState.activeTab !== 'vocabulary' || vocabState.vocabMode !== 'flashcard') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;

  const word = vocabState.flashcardQueue[vocabState.flashcardIndex];
  if (!word) return;

  if (e.code === 'Space') {
    e.preventDefault();
    flipFC();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    if (window.AudioEngine) {
      AudioEngine.speak(word.word, { type: 'vocab', id: word.id + '_' + APP_STATE.currentLevel });
    }
  } else if (e.key === '1') {
    rateFC(APP_STATE.currentLevel, 'hard');
  } else if (e.key === '2') {
    rateFC(APP_STATE.currentLevel, 'medium');
  } else if (e.key === '3') {
    rateFC(APP_STATE.currentLevel, 'easy');
  }
});
