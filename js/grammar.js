/**
 * English Master - Grammar Page
 * Handles grammar list, detail, and mini quiz
 */

let grammarState = {
  searchQuery: '',
  currentGrammarId: null,
  quizState: null
};

async function renderGrammar() {
  const level = APP_STATE.currentLevel;
  const grammarList = getGrammarForLevel(level);
  const container = document.getElementById('grammar-list');
  if (!container) return;

  const allProgress = await getAllGrammarProgress();
  const progressMap = {};
  allProgress.forEach(p => { progressMap[p.grammar_id] = p; });

  const query = grammarState.searchQuery.toLowerCase();
  let filtered = grammarList;
  if (query) {
    filtered = grammarList.filter(g => g.title.toLowerCase().includes(query));
  }

  // Stats
  const total = grammarList.length;
  const studied = grammarList.filter(g => {
    const p = progressMap[g.id];
    return p && p.status !== 'not_started';
  }).length;
  const mastered = grammarList.filter(g => {
    const p = progressMap[g.id];
    return p && p.status === 'mastered';
  }).length;

  const statsEl = document.getElementById('grammar-stats');
  if (statsEl) {
    statsEl.innerHTML = `
      <span class="badge badge-gray">${total} topik</span>
      <span class="badge badge-yellow">${studied} dipelajari</span>
      <span class="badge badge-teal">✅ ${mastered} dikuasai</span>
    `;
  }

  // Update progress bar
  const pct = total > 0 ? Math.round((studied / total) * 100) : 0;
  const progressEl = document.getElementById('grammar-overall-progress');
  if (progressEl) {
    progressEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <span class="text-sm text-secondary">Progress Grammar</span>
        <span class="text-sm font-bold">${pct}%</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar teal" style="width:${pct}%"></div>
      </div>
    `;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-title">Grammar tidak ditemukan</div>
        <div class="empty-state-desc">Coba cari dengan kata kunci lain</div>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(g => {
    const prog = progressMap[g.id];
    const status = prog ? prog.status : 'not_started';
    return `
      <div class="grammar-card" onclick="handleGrammarCardClick(event, '${g.id}')">
        <div class="grammar-info">
          <div class="grammar-title">${g.title}</div>
          <div class="grammar-level">
            <span class="badge badge-${getLevelColor(g.level)} badge-sm">${getLevelName(g.level)}</span>
            ${prog && prog.quiz_score > 0 ? `<span style="margin-left:6px;font-size:11px;color:var(--text-muted)">Quiz: ${prog.quiz_score}%</span>` : ''}
          </div>
        </div>
        <div class="grammar-checklist" onclick="toggleGrammarMastery(event, '${g.id}')">
          <span class="chk-box ${status === 'mastered' ? 'checked' : ''}">✓</span>
        </div>
      </div>
    `;
  }).join('');
}

function searchGrammar(query) {
  grammarState.searchQuery = query;
  renderGrammar();
}

// ─── Grammar Detail Page ──────────────────────────────────────────────────────
async function openGrammarDetail(grammarId) {
  const grammar = APP_DATA.grammar.find(g => g.id === grammarId);
  if (!grammar) return;

  grammarState.currentGrammarId = grammarId;

  // Mark as learning
  const existing = await getGrammarProgress(grammarId) || {};
  if (!existing.studied) {
    await saveGrammarProgress({
      ...existing,
      grammar_id: grammarId,
      level: grammar.level,
      status: 'learning',
      studied: true,
      last_study: new Date().toISOString()
    });
  }

  const modal = document.getElementById('grammar-detail-modal');
  const content = document.getElementById('grammar-detail-content');
  if (!modal || !content) return;

  const prog = await getGrammarProgress(grammarId) || {};

  content.innerHTML = `
    <div class="grammar-detail-top-bar" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;padding-bottom:12px;border-bottom:1px solid var(--border)">
      <button class="btn btn-ghost btn-sm" style="padding:6px 12px" onclick="closeModal('grammar-detail-modal');renderGrammar()">
        ← Kembali
      </button>
      <span style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">Materi Grammar</span>
    </div>

    <div style="margin-bottom:22px">
      <h2 style="font-family:var(--font-display);font-size:24px;font-weight:800;color:var(--text-primary);margin-bottom:10px">
        ${grammar.title}
      </h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <span class="badge badge-${getLevelColor(grammar.level)}">${getLevelName(grammar.level)}</span>
        ${prog.quiz_score ? `<span class="badge badge-green">Quiz: ${prog.quiz_score}%</span>` : ''}
        <span class="badge ${prog.status === 'mastered' ? 'badge-teal' : prog.status === 'learning' ? 'badge-yellow' : 'badge-gray'}">${getMasteryLabel(prog.status || 'not_started')}</span>
      </div>
    </div>

    <div class="detail-section">
      <h3>Penjelasan</h3>
      <p class="text-secondary" style="line-height:1.8;font-size:14px">${grammar.explanation}</p>
    </div>

    <div class="detail-section">
      <h3>Formula</h3>
      <div class="formula-box">${grammar.formula.replace(/\n/g, '<br>')}</div>
    </div>

    ${grammar.summaryTable ? `
    <div class="detail-section">
      <h3>Ringkasan Cepat</h3>
      <div class="grammar-summary-table">
        ${grammar.summaryTable}
      </div>
    </div>
    ` : ''}

    <div class="detail-section">
      <h3>Penggunaan</h3>
      <p class="text-secondary" style="font-size:14px;line-height:1.7">${grammar.usage}</p>
    </div>

    ${grammar.tips ? `
    <div class="detail-section">
      <h3>Tips Cepat Hafal</h3>
      <div class="grammar-tips-box">
        ${grammar.tips}
      </div>
    </div>
    ` : ''}

    <div class="detail-section">
      <h3>✅ Contoh Kalimat</h3>
      ${grammar.examples.map(ex => `<div class="example-item">${ex}</div>`).join('')}
    </div>

    ${grammar.conversations ? `
    <div class="detail-section">
      <h3>Contoh Percakapan</h3>
      <div class="grammar-conversation">
        ${grammar.conversations.map(c => `
          <div class="conv-turn">
            <span class="conv-name">${c.speaker}:</span>
            <span class="conv-text">${c.text}</span>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <div class="detail-section">
      <h3>❌ Kesalahan Umum</h3>
      ${grammar.mistakes.map(m => `<div class="mistake-item">${m}</div>`).join('')}
    </div>

    ${grammar.fillIn && grammar.fillIn.length > 0 ? `
    <div class="detail-section">
      <h3>Latihan Fill-in</h3>
      <p class="text-secondary" style="font-size:13px;margin-bottom:12px">Ketik jawaban yang benar pada kotak isian. Tekan Enter atau klik "Cek" untuk memeriksa.</p>
      <div id="fillin-list">
        ${grammar.fillIn.map((item, idx) => `
          <div class="fillin-item" id="fillin-${idx}">
            <div class="fillin-sentence">${item.sentence.replace('___', `<input class="fillin-input" id="fi-${idx}" placeholder="..." onkeydown="if(event.key==='Enter')checkFillIn(${idx},'${item.answer.replace(/'/g, "\\'")}')">`)}</div>
            <div style="display:flex;gap:8px;margin-top:8px;align-items:center">
              <button class="btn btn-secondary btn-sm" onclick="checkFillIn(${idx},'${item.answer.replace(/'/g, "\\'")}')">Cek ✓</button>
              <button class="btn btn-ghost btn-sm" onclick="showFillInAnswer(${idx},'${item.answer.replace(/'/g, "\\'")}')">Lihat Jawaban</button>
              <span id="fi-result-${idx}" style="font-size:13px;font-weight:700"></span>
            </div>
            ${item.hint ? `<div class="fillin-hint">Petunjuk: ${item.hint}</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <div style="margin-top:24px;display:flex;flex-direction:column;gap:10px">
      <button class="btn btn-primary btn-block" onclick="startGrammarQuiz('${grammarId}')">
        Mulai Mini Quiz (${grammar.quiz ? grammar.quiz.length : 0} soal)
      </button>
    </div>
  `;

  openModal('grammar-detail-modal');
}

function checkFillIn(idx, correctAnswer) {
  const input = document.getElementById(`fi-${idx}`);
  const resultEl = document.getElementById(`fi-result-${idx}`);
  const itemEl = document.getElementById(`fillin-${idx}`);
  if (!input || !resultEl) return;

  const userAnswer = input.value.trim().toLowerCase();
  const correct = correctAnswer.trim().toLowerCase();

  if (userAnswer === correct) {
    resultEl.textContent = '✓ Benar!';
    resultEl.style.color = 'var(--green)';
    itemEl.style.borderColor = 'var(--green)';
    input.style.borderColor = 'var(--green)';
    input.style.background = 'var(--green-soft)';
  } else {
    resultEl.textContent = '✕ Salah';
    resultEl.style.color = 'var(--red)';
    itemEl.style.borderColor = 'var(--red)';
    input.style.borderColor = 'var(--red)';
    input.style.background = 'var(--red-soft)';
  }
}

function showFillInAnswer(idx, correctAnswer) {
  const input = document.getElementById(`fi-${idx}`);
  const resultEl = document.getElementById(`fi-result-${idx}`);
  const itemEl = document.getElementById(`fillin-${idx}`);
  if (!input) return;
  input.value = correctAnswer;
  if (resultEl) {
    resultEl.textContent = 'Jawaban ditampilkan';
    resultEl.style.color = 'var(--text-muted)';
  }
  input.style.borderColor = 'var(--accent)';
  input.style.background = 'var(--accent-soft)';
}

// ─── Grammar Quiz ─────────────────────────────────────────────────────────────
async function startGrammarQuiz(grammarId) {
  const grammar = APP_DATA.grammar.find(g => g.id === grammarId);
  if (!grammar || !grammar.quiz) return;

  grammarState.quizState = {
    grammarId,
    questions: grammar.quiz,
    currentQ: 0,
    correct: 0,
    wrong: 0,
    answered: false
  };

  renderGrammarQuiz();
}

function renderGrammarQuiz() {
  const qs = grammarState.quizState;
  const content = document.getElementById('grammar-detail-content');
  if (!content || !qs) return;

  if (qs.currentQ >= qs.questions.length) {
    // Quiz finished
    finishGrammarQuiz();
    return;
  }

  const q = qs.questions[qs.currentQ];
  const pct = Math.round((qs.currentQ / qs.questions.length) * 100);
  const grammar = APP_DATA.grammar.find(g => g.id === qs.grammarId);

  content.innerHTML = `
    <div style="margin-bottom:16px">
      <button class="btn btn-secondary btn-sm" onclick="openGrammarDetail('${qs.grammarId}')">← Kembali</button>
    </div>

    <div class="quiz-progress">
      <span class="quiz-counter">Soal ${qs.currentQ + 1} / ${qs.questions.length}</span>
      <span class="quiz-score-badge">✓${qs.correct} ✕${qs.wrong}</span>
    </div>
    <div class="progress-bar-container mb-md">
      <div class="progress-bar purple" style="width:${pct}%"></div>
    </div>

    <div class="quiz-card">
      <div style="text-align:center;margin-bottom:8px">
        <span class="badge badge-purple">${grammar?.title || 'Grammar'}</span>
      </div>
      <div class="quiz-question">${q.q}</div>
      <div class="quiz-options">
        ${q.opts.map((opt, i) => `
          <button class="quiz-option" id="gq-opt-${i}" onclick="answerGrammarQuiz(${i})">
            <span class="quiz-opt-circle">${String.fromCharCode(65 + i)}</span>
            <span>${opt}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function answerGrammarQuiz(selectedIdx) {
  const qs = grammarState.quizState;
  if (!qs || qs.answered) return;

  qs.answered = true;
  const q = qs.questions[qs.currentQ];
  const isCorrect = selectedIdx === q.answer;

  // Highlight correct/wrong
  document.querySelectorAll('.quiz-option').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add('correct');
    if (i === selectedIdx && !isCorrect) btn.classList.add('wrong');
  });

  if (isCorrect) qs.correct++;
  else qs.wrong++;

  // Auto advance
  setTimeout(() => {
    qs.currentQ++;
    qs.answered = false;
    renderGrammarQuiz();
  }, 1200);
}

async function finishGrammarQuiz() {
  const qs = grammarState.quizState;
  const content = document.getElementById('grammar-detail-content');
  if (!content) return;

  const total = qs.questions.length;
  const pct = Math.round((qs.correct / total) * 100);
  const grammar = APP_DATA.grammar.find(g => g.id === qs.grammarId);

  // Save progress
  const existing = await getGrammarProgress(qs.grammarId) || {};
  const newStatus = pct >= 80 ? 'mastered' : 'learning';
  await saveGrammarProgress({
    ...existing,
    grammar_id: qs.grammarId,
    level: grammar?.level || APP_STATE.currentLevel,
    studied: true,
    status: newStatus,
    quiz_score: pct,
    mistake_count: (existing.mistake_count || 0) + qs.wrong,
    last_study: new Date().toISOString()
  });

  const emoji = pct >= 80 ? '✅' : pct >= 60 ? '✔' : '❌';
  const msg = pct >= 80 ? 'Luar biasa! Grammar dikuasai!' : pct >= 60 ? 'Bagus! Terus berlatih.' : 'Perlu lebih banyak latihan.';

  content.innerHTML = `
    <div class="empty-state animate-bounce-in">
      <div class="empty-state-icon">${emoji}</div>
      <div class="empty-state-title">Quiz Selesai!</div>
      <div style="text-align:center;margin:16px 0">
        <div style="font-size:48px;font-weight:800;background:var(--gradient-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${pct}%</div>
        <div class="text-secondary text-sm">${qs.correct} benar dari ${total} soal</div>
        <div class="text-muted text-xs mt-sm">${msg}</div>
        ${newStatus === 'mastered' ? '<div class="badge badge-teal mt-sm" style="margin:8px auto">✅ Grammar Dikuasai!</div>' : ''}
      </div>
      <div class="progress-bar-container" style="width:100%;margin-bottom:16px">
        <div class="progress-bar ${pct >= 80 ? 'teal' : pct >= 60 ? 'purple' : 'red'}" style="width:${pct}%"></div>
      </div>
      <button class="btn btn-primary btn-block" onclick="startGrammarQuiz('${qs.grammarId}')">Ulangi Quiz</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="openGrammarDetail('${qs.grammarId}')">Review Materi</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="closeModal('grammar-detail-modal');renderGrammar()">← Kembali ke Daftar</button>
    </div>
  `;

  grammarState.quizState = null;
}

function handleGrammarCardClick(event, id) {
  if (event.target.closest('.grammar-checklist')) {
    return;
  }
  openGrammarDetail(id);
}

async function toggleGrammarMastery(event, id) {
  event.stopPropagation();
  const existing = await getGrammarProgress(id) || {
    grammar_id: id,
    status: 'not_started',
    quiz_score: 0,
    review_count: 0
  };

  if (existing.status === 'mastered') {
    existing.status = 'learning';
  } else {
    existing.status = 'mastered';
  }

  await saveGrammarProgress(existing);
  showToast(existing.status === 'mastered' ? 'Topik ditandai dikuasai! ✅' : 'Status topik diatur ulang 📖', 'success');
  renderGrammar();
}

