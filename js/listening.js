/**
 * English Master - Listening Page (YouTube Embed + Comprehension Quiz)
 * Curated real-world YouTube videos matched to Beginner, English, and TOEFL levels.
 */

let listeningState = {
  searchQuery: '',
  currentId: null,
  quizState: null
};

function getListeningForLevel(level) {
  return (window.LISTENING_DATA || [])
    .filter(item => item.level === level)
    .sort((a, b) => (a.order || 999) - (b.order || 999));
}

function searchListening(q) {
  listeningState.searchQuery = q || '';
  renderListening();
}

async function renderListening() {
  const level = APP_STATE.currentLevel;
  const list = getListeningForLevel(level);
  const container = document.getElementById('listening-list');
  const statsEl = document.getElementById('listening-stats');
  const eyebrow = document.getElementById('listening-level-eyebrow');
  if (!container) return;

  if (eyebrow) {
    eyebrow.textContent = `LISTENING · LEVEL ${getLevelName(level).toUpperCase()}`;
  }

  const allProgress = await getAllListeningProgress();
  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.listening_id] = p; });

  const total = list.length;
  const completedCount = list.filter(v => progressMap[v.id]?.completed).length;
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  if (statsEl) {
    statsEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <span class="text-sm text-secondary">Progress Listening — ${completedCount}/${total} video selesai</span>
        <span class="text-sm font-bold">${pct}%</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar purple" style="width:${pct}%"></div>
      </div>
    `;
  }

  const query = listeningState.searchQuery.trim().toLowerCase();
  const filtered = query
    ? list.filter(v =>
        v.title.toLowerCase().includes(query) ||
        v.category.toLowerCase().includes(query) ||
        v.channel.toLowerCase().includes(query) ||
        v.summary.toLowerCase().includes(query)
      )
    : list;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-title">Video tidak ditemukan</div>
        <div class="empty-state-desc">Coba gunakan kata kunci lain atau ganti level di sidebar.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="listening-grid">
      ${filtered.map((v, idx) => {
        const prog = progressMap[v.id];
        const done = prog && prog.completed;
        const thumbUrl = `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`;
        const stepNum = v.order || (idx + 1);
        return `
          <div class="listening-card" onclick="openListeningDetail('${v.id}')">
            <div class="yt-thumb-wrap">
              <img src="${thumbUrl}" alt="${v.title.replace(/"/g, '&quot;')}" class="yt-thumb-img" loading="lazy">
              <span class="yt-order-pill">#${stepNum}${v.cefr ? ' · ' + v.cefr : ''}</span>
              <span class="yt-duration-pill">${v.duration}</span>
              <span class="yt-play-overlay">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              </span>
            </div>
            <div class="listening-card-body">
              <div class="listening-card-meta">
                <span class="badge badge-gray" style="font-size:10.5px;padding:2px 7px">${v.category}</span>
                <span class="text-xs text-muted">${v.channel}</span>
              </div>
              <div class="listening-card-title">${v.title}</div>
              <div class="listening-card-summary">${v.summary}</div>
              <div class="listening-card-foot">
                <span class="text-xs text-muted">${v.questions.length} soal pilihan ganda</span>
                ${done
                  ? `<span class="badge badge-teal" style="font-size:10.5px">Selesai · ${prog.score}%</span>`
                  : `<span class="text-xs" style="font-weight:700;color:var(--primary)">Tonton &amp; Kuis →</span>`
                }
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

async function openListeningDetail(id) {
  const item = (window.LISTENING_DATA || []).find(v => v.id === id);
  if (!item) return;

  listeningState.currentId = id;
  listeningState.quizState = null;

  const content = document.getElementById('listening-detail-content');
  if (!content) return;

  const prog = await getListeningProgress(id);
  const ytWatchUrl = `https://www.youtube.com/watch?v=${item.youtubeId}`;
  const thumbUrl = `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`;

  content.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border)">
      <button class="btn btn-ghost btn-sm" onclick="closeListeningModal()">← Kembali</button>
      <a href="${ytWatchUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm" style="font-size:12px">
        Buka di YouTube ↗
      </a>
    </div>

    <div style="margin-bottom:14px">
      <h2 style="font-size:19px;font-weight:800;color:var(--text);margin-bottom:8px;line-height:1.35">${item.title}</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <span class="badge badge-${getLevelColor(item.level)}">${getLevelName(item.level)}</span>
        <span class="badge badge-gray">${item.channel}</span>
        <span class="badge badge-gray">${item.duration}</span>
        ${prog && prog.completed ? `<span class="badge badge-teal">Skor Terbaik: ${prog.score}%</span>` : ''}
      </div>
    </div>

    <div class="yt-embed-wrap mb-md" id="yt-player-host">
      <div class="yt-facade" onclick="mountYouTubePlayer('${item.youtubeId}', '${item.title.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;')}')">
        <img src="${thumbUrl}" alt="${item.title.replace(/"/g, '&quot;')}" class="yt-facade-img">
        <div class="yt-facade-play">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="#fff"><polygon points="6 4 20 12 6 20 6 4"/></svg>
        </div>
        <div class="yt-facade-hint">Ketuk untuk memutar video</div>
      </div>
    </div>

    <p class="text-secondary text-sm" style="line-height:1.65;margin-bottom:16px">${item.summary}</p>

    ${item.keyVocab && item.keyVocab.length > 0 ? `
      <div class="detail-section" style="margin-bottom:18px">
        <h3>Kosakata Kunci dalam Video</h3>
        <div class="listening-vocab-grid">
          ${item.keyVocab.map(kv => `
            <div class="listening-vocab-chip">
              <div style="font-weight:700;color:var(--primary);font-size:13px">${kv.word}</div>
              <div style="font-size:11.5px;color:var(--text-soft);margin-top:2px">${kv.meaning}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      <button class="btn btn-primary btn-block" onclick="startListeningQuiz('${item.id}')">
        Mulai Kuis Pilihan Ganda (${item.questions.length} Soal)
      </button>
    </div>
  `;

  openModal('listening-detail-modal');
}

function mountYouTubePlayer(youtubeId, title) {
  const host = document.getElementById('yt-player-host');
  if (!host) return;

  const rect = host.getBoundingClientRect();
  const w = Math.max(280, Math.round(rect.width || 340));
  const h = Math.round(w * 9 / 16);

  host.style.height = h + 'px';
  host.style.paddingBottom = '0';

  const originParam = (window.location.origin && window.location.origin.startsWith('http'))
    ? `&origin=${encodeURIComponent(window.location.origin)}`
    : '';
  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0&modestbranding=1${originParam}`;

  host.innerHTML = `
    <iframe
      src="${embedUrl}"
      title="${title}"
      width="${w}"
      height="${h}"
      frameborder="0"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen
      style="display:block;width:100%;height:100%;border:0;">
    </iframe>
  `;
}

// Keep mounted YouTube iframe fitted if viewport rotates or resizes
window.addEventListener('resize', () => {
  const host = document.getElementById('yt-player-host');
  if (!host || !host.querySelector('iframe')) return;
  const w = Math.max(280, Math.round(host.getBoundingClientRect().width || 340));
  const h = Math.round(w * 9 / 16);
  host.style.height = h + 'px';
  const iframe = host.querySelector('iframe');
  iframe.setAttribute('width', String(w));
  iframe.setAttribute('height', String(h));
});

function closeListeningModal() {
  // Clear iframe so YouTube audio stops immediately on close
  const content = document.getElementById('listening-detail-content');
  if (content) content.innerHTML = '';
  closeModal('listening-detail-modal');
  renderListening();
}

// Stop YouTube iframe playback when clicking overlay outside modal
document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'listening-detail-modal') {
    const content = document.getElementById('listening-detail-content');
    if (content) content.innerHTML = '';
  }
});

// ─── Listening Comprehension Quiz ────────────────────────────────────────────
function startListeningQuiz(id) {
  const item = (window.LISTENING_DATA || []).find(v => v.id === id);
  if (!item || !item.questions || item.questions.length === 0) return;

  listeningState.quizState = {
    id,
    questions: item.questions,
    currentQ: 0,
    correct: 0,
    wrong: 0,
    answered: false
  };

  renderListeningQuiz();
}

function renderListeningQuiz() {
  const qs = listeningState.quizState;
  const content = document.getElementById('listening-detail-content');
  if (!content || !qs) return;

  if (qs.currentQ >= qs.questions.length) {
    finishListeningQuiz();
    return;
  }

  const item = (window.LISTENING_DATA || []).find(v => v.id === qs.id);
  const q = qs.questions[qs.currentQ];
  const pct = Math.round((qs.currentQ / qs.questions.length) * 100);

  content.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <button class="btn btn-ghost btn-sm" onclick="openListeningDetail('${qs.id}')">← Kembali ke Video</button>
      <span class="text-xs text-muted" style="font-weight:700">${item?.channel || 'Listening'}</span>
    </div>

    <div class="quiz-progress">
      <span class="quiz-counter">Soal ${qs.currentQ + 1} / ${qs.questions.length}</span>
      <span class="quiz-score-badge">Benar: ${qs.correct} · Salah: ${qs.wrong}</span>
    </div>
    <div class="progress-bar-container mb-md">
      <div class="progress-bar purple" style="width:${pct}%"></div>
    </div>

    <div class="quiz-card">
      <div class="quiz-question">${q.q}</div>
      <div class="quiz-options">
        ${q.opts.map((opt, i) => `
          <button class="quiz-option" id="lq-opt-${i}" onclick="answerListeningQuiz(${i})">
            <span class="quiz-opt-circle">${String.fromCharCode(65 + i)}</span>
            <span>${opt}</span>
          </button>
        `).join('')}
      </div>
      <div id="lq-explanation" class="quiz-explanation-box hidden"></div>
      <div id="lq-next-wrap" style="margin-top:14px;display:none">
        <button class="btn btn-primary btn-block" onclick="nextListeningQuestion()">
          ${qs.currentQ + 1 < qs.questions.length ? 'Soal Berikutnya →' : 'Lihat Hasil Kuis →'}
        </button>
      </div>
    </div>
  `;
}

function answerListeningQuiz(selectedIdx) {
  const qs = listeningState.quizState;
  if (!qs || qs.answered) return;

  qs.answered = true;
  const q = qs.questions[qs.currentQ];
  const isCorrect = selectedIdx === q.answer;

  document.querySelectorAll('.quiz-option').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add('correct');
    if (i === selectedIdx && !isCorrect) btn.classList.add('wrong');
  });

  if (isCorrect) qs.correct++;
  else qs.wrong++;

  const expEl = document.getElementById('lq-explanation');
  if (expEl && q.explanation) {
    expEl.classList.remove('hidden');
    expEl.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
    expEl.innerHTML = `<strong>${isCorrect ? 'Tepat!' : 'Kurang tepat.'}</strong> ${q.explanation}`;
  }

  const nextWrap = document.getElementById('lq-next-wrap');
  if (nextWrap) nextWrap.style.display = 'block';
}

function nextListeningQuestion() {
  const qs = listeningState.quizState;
  if (!qs) return;
  qs.currentQ++;
  qs.answered = false;
  renderListeningQuiz();
}

async function finishListeningQuiz() {
  const qs = listeningState.quizState;
  const content = document.getElementById('listening-detail-content');
  if (!content || !qs) return;

  const item = (window.LISTENING_DATA || []).find(v => v.id === qs.id);
  const total = qs.questions.length;
  const pct = Math.round((qs.correct / total) * 100);
  const passed = pct >= 60;

  const existing = await getListeningProgress(qs.id) || {};
  const bestScore = Math.max(existing.score || 0, pct);

  await saveListeningProgress({
    ...existing,
    listening_id: qs.id,
    level: item?.level || APP_STATE.currentLevel,
    completed: existing.completed || passed,
    score: bestScore,
    last_score: pct,
    mistake_count: (existing.mistake_count || 0) + qs.wrong,
    last_attempt: new Date().toISOString()
  });

  const msg = pct >= 80
    ? 'Pemahaman listening sangat baik!'
    : pct >= 60
      ? 'Bagus! Coba tonton ulang bagian yang terlewat.'
      : 'Coba tonton ulang videonya dengan lebih fokus lalu ulangi kuis.';

  content.innerHTML = `
    <div class="empty-state animate-bounce-in">
      <div class="empty-state-title">Kuis Listening Selesai</div>
      <div style="text-align:center;margin:16px 0">
        <div style="font-size:48px;font-weight:800;background:var(--gradient-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${pct}%</div>
        <div class="text-secondary text-sm">${qs.correct} benar dari ${total} soal</div>
        <div class="text-muted text-xs mt-sm">${msg}</div>
        ${passed ? '<div class="badge badge-teal mt-sm" style="margin:10px auto">Video Selesai Dikuasai</div>' : ''}
      </div>
      <div class="progress-bar-container" style="width:100%;margin-bottom:16px">
        <div class="progress-bar ${pct >= 80 ? 'teal' : pct >= 60 ? 'purple' : 'red'}" style="width:${pct}%"></div>
      </div>
      <button class="btn btn-primary btn-block" onclick="startListeningQuiz('${qs.id}')">Ulangi Kuis</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="openListeningDetail('${qs.id}')">Tonton Ulang Video</button>
      <button class="btn btn-ghost btn-block mt-sm" onclick="closeListeningModal()">← Kembali ke Daftar</button>
    </div>
  `;

  listeningState.quizState = null;
}

window.renderListening = renderListening;
window.searchListening = searchListening;
window.openListeningDetail = openListeningDetail;
window.mountYouTubePlayer = mountYouTubePlayer;
window.closeListeningModal = closeListeningModal;
window.startListeningQuiz = startListeningQuiz;
window.answerListeningQuiz = answerListeningQuiz;
window.nextListeningQuestion = nextListeningQuestion;
