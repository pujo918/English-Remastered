/**
 * English Master - Weakness Analysis Page
 * Provides deep weakness analysis and weakness quiz
 */

let weaknessState = {
  activeTab: 'vocab',
  quizType: null,
  quizState: null
};

async function renderWeakness() {
  await switchWeaknessTab(weaknessState.activeTab);
}

async function switchWeaknessTab(tab) {
  weaknessState.activeTab = tab;

  document.querySelectorAll('.weakness-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  switch (tab) {
    case 'vocab':
      await renderVocabWeakness();
      break;
    case 'grammar':
      await renderGrammarWeakness();
      break;
    case 'reading':
      await renderReadingWeakness();
      break;
  }
}

// ─── Vocabulary Weakness ──────────────────────────────────────────────────────
async function renderVocabWeakness() {
  const container = document.getElementById('weakness-content');
  if (!container) return;

  const level = APP_STATE.currentLevel;
  const allVocab = await getAllVocabProgress();
  const weakWords = allVocab
    .filter(v => v.level === level && v.wrong_count > 0)
    .sort((a, b) => b.wrong_count - a.wrong_count || a.mastery_score - b.mastery_score);

  if (weakWords.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">✅</div>
        <div class="empty-state-title">Tidak ada kelemahan!</div>
        <div class="empty-state-desc">Mulai belajar vocabulary dengan flashcard untuk melihat analisis di sini.</div>
      </div>
    `;
    return;
  }

  const allVocabFlat = APP_DATA[level]?.vocab || [];

  const totalReviewed = allVocab.filter(v => v.level === level && v.review_count > 0).length;
  const avgScore = allVocab.length > 0
    ? (allVocab.reduce((s, v) => s + v.mastery_score, 0) / allVocab.length).toFixed(1)
    : 0;

  container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card">
        <div class="stat-value">${weakWords.length}</div>
        <div class="stat-label">Kata Bermasalah</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totalReviewed}</div>
        <div class="stat-label">Total Direview</div>
      </div>
    </div>

    <div style="margin-bottom:16px">
      <button class="btn btn-primary btn-block" onclick="startWeaknessQuiz('vocab')">
        Quiz Kelemahan Vocabulary
      </button>
    </div>

    <div class="section-title">
      <span>Kata Paling Sering Salah</span>
    </div>

    ${weakWords.map((w, i) => {
      const wordData = allVocabFlat.find(v => String(v.id) + '_' + v.level === w.word_id);
      const rankClass = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : 'rank-other';
      const accuracy = w.review_count > 0 ? Math.round((w.correct_count / w.review_count) * 100) : 0;
      return `
        <div class="weakness-item">
          <div class="weakness-rank ${rankClass}">${i + 1}</div>
          <div class="weakness-info">
            <div class="weakness-word">${wordData?.word || w.word_id}</div>
            <div class="weakness-stats">
              ${wordData?.meaning || ''} · 
              Salah <strong style="color:var(--accent-red)">${w.wrong_count}x</strong> · 
              Akurasi: ${accuracy}%
            </div>
            <div style="margin-top:6px">
              <div class="progress-bar-container" style="height:4px">
                <div class="progress-bar ${accuracy >= 70 ? 'teal' : accuracy >= 40 ? 'purple' : 'red'}" 
                     style="width:${accuracy}%"></div>
              </div>
            </div>
          </div>
          <div class="weakness-score" style="text-align:right">
            <div>${w.mastery_score}</div>
            <div style="font-size:10px;color:var(--text-muted)">score</div>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

// ─── Grammar Weakness ─────────────────────────────────────────────────────────
async function renderGrammarWeakness() {
  const container = document.getElementById('weakness-content');
  if (!container) return;

  const level = APP_STATE.currentLevel;
  const allGrammar = await getAllGrammarProgress();
  const weakGrammar = allGrammar
    .filter(g => g.level === level && g.mistake_count > 0)
    .sort((a, b) => b.mistake_count - a.mistake_count);

  if (weakGrammar.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <div class="empty-state-title">Belum ada data grammar</div>
        <div class="empty-state-desc">Selesaikan mini quiz grammar untuk melihat analisis kelemahan.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="margin-bottom:16px">
      <button class="btn btn-primary btn-block" onclick="startWeaknessQuiz('grammar')">
        Quiz Kelemahan Grammar
      </button>
    </div>

    <div class="section-title">
      <span>Grammar yang Sering Salah</span>
    </div>

    ${weakGrammar.map((g, i) => {
      const grammarData = APP_DATA.grammar.find(gr => gr.id === g.grammar_id);
      const rankClass = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : 'rank-other';
      return `
        <div class="weakness-item" style="cursor:pointer" onclick="openGrammarDetail('${g.grammar_id}')">
          <div class="weakness-rank ${rankClass}">${i + 1}</div>
          <div class="weakness-info">
            <div class="weakness-word">${grammarData?.title || g.grammar_id}</div>
            <div class="weakness-stats">
              Salah <strong style="color:var(--accent-red)">${g.mistake_count}x</strong> · 
              Score quiz: ${g.quiz_score || 0}% · 
              Level: ${getLevelName(g.level)}
            </div>
          </div>
          <div class="weakness-score">
            <span class="badge badge-red">${g.mistake_count}</span>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

// ─── Reading Weakness ─────────────────────────────────────────────────────────
async function renderReadingWeakness() {
  const container = document.getElementById('weakness-content');
  if (!container) return;

  const level = APP_STATE.currentLevel;
  const allReading = await getAllReadingProgress();
  const weakReading = allReading.filter(r => r.level === level && r.mistake_count > 0);

  if (weakReading.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <div class="empty-state-title">Belum ada data reading</div>
        <div class="empty-state-desc">Selesaikan quiz reading untuk melihat analisis kelemahan.</div>
      </div>
    `;
    return;
  }

  // Aggregate mistake types
  const typeCount = {};
  allReading.filter(r => r.level === level).forEach(r => {
    (r.mistake_types || []).forEach(t => {
      typeCount[t] = (typeCount[t] || 0) + 1;
    });
  });

  const typeLabels = {
    detail: 'Detail Questions',
    main_idea: 'Main Idea',
    vocabulary: 'Vocabulary in Context',
    inference: 'Inference'
  };

  const sortedTypes = Object.entries(typeCount).sort((a, b) => b[1] - a[1]);

  container.innerHTML = `
    <div style="margin-bottom:16px">
      <button class="btn btn-primary btn-block" onclick="startWeaknessQuiz('reading')">
        Quiz Kelemahan Reading
      </button>
    </div>

    <div class="section-title">
      <span>Tipe Soal yang Sering Salah</span>
    </div>

    ${sortedTypes.map(([type, count], i) => {
      const total = Object.values(typeCount).reduce((a, b) => a + b, 0);
      const pct = Math.round((count / total) * 100);
      return `
        <div class="weakness-item" style="flex-direction:column;align-items:stretch">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px">
            <span class="font-bold" style="font-size:15px">${typeLabels[type] || type}</span>
            <span class="badge badge-red">${count} salah</span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar red" style="width:${pct}%"></div>
          </div>
          <div class="text-xs text-muted mt-sm">${pct}% dari total kesalahan reading</div>
        </div>
      `;
    }).join('')}

    <div class="section-title mt-md">
      <span>Detail per Teks</span>
    </div>

    ${weakReading.sort((a, b) => b.mistake_count - a.mistake_count).map((r, i) => {
      const readingData = APP_DATA.reading.find(rd => rd.id === r.reading_id);
      return `
        <div class="weakness-item" style="cursor:pointer" onclick="openReadingDetail('${r.reading_id}')">
          <div class="weakness-rank ${i < 3 ? 'rank-' + (i+1) : 'rank-other'}">${i + 1}</div>
          <div class="weakness-info">
            <div class="weakness-word">${readingData?.title || r.reading_id}</div>
            <div class="weakness-stats">
              Salah ${r.mistake_count}x · Score: ${r.score}%
            </div>
          </div>
          <span class="badge badge-orange">${r.score}%</span>
        </div>
      `;
    }).join('')}
  `;
}

// ─── Weakness Quiz ────────────────────────────────────────────────────────────
async function startWeaknessQuiz(type) {
  weaknessState.quizType = type;

  let questions = [];

  if (type === 'vocab') {
    questions = await buildVocabWeaknessQuiz();
  } else if (type === 'grammar') {
    questions = await buildGrammarWeaknessQuiz();
  } else if (type === 'reading') {
    questions = await buildReadingWeaknessQuiz();
  } else if (type === 'mixed') {
    const vq = await buildVocabWeaknessQuiz(5);
    const gq = await buildGrammarWeaknessQuiz(3);
    const rq = await buildReadingWeaknessQuiz(3);
    questions = [...vq, ...gq, ...rq].sort(() => Math.random() - 0.5);
  }

  if (questions.length === 0) {
    showToast('Belum cukup data untuk quiz kelemahan. Belajar dulu!', 'warning');
    return;
  }

  weaknessState.quizState = {
    questions: questions.slice(0, 15),
    currentQ: 0,
    correct: 0,
    wrong: 0,
    answered: false
  };

  renderWeaknessQuiz();
}

async function buildVocabWeaknessQuiz(limit = 15) {
  const level = APP_STATE.currentLevel;
  const allVocab = await getAllVocabProgress();
  const weakWords = allVocab
    .filter(v => v.level === level && v.wrong_count > 0)
    .sort((a, b) => b.wrong_count - a.wrong_count)
    .slice(0, limit);

  const allVocabFlat = APP_DATA[level]?.vocab || [];

  const questions = [];
  weakWords.forEach(w => {
    const wordData = allVocabFlat.find(v => String(v.id) + '_' + v.level === w.word_id);
    if (!wordData) return;

    // Get 3 random wrong answers
    const others = allVocabFlat
      .filter(v => v.id !== wordData.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(v => v.meaning);

    const correctIdx = Math.floor(Math.random() * 4);
    const opts = [...others];
    opts.splice(correctIdx, 0, wordData.meaning);

    questions.push({
      type: 'vocab',
      q: `Apa arti dari kata "${wordData.word}"?`,
      opts,
      answer: correctIdx,
      wordId: w.word_id
    });
  });

  return questions;
}

async function buildGrammarWeaknessQuiz(limit = 15) {
  const level = APP_STATE.currentLevel;
  const allGrammar = await getAllGrammarProgress();
  const weakGrammar = allGrammar
    .filter(g => g.level === level && g.mistake_count > 0)
    .sort((a, b) => b.mistake_count - a.mistake_count)
    .slice(0, limit);

  const questions = [];
  weakGrammar.forEach(g => {
    const grammarData = APP_DATA.grammar.find(gr => gr.id === g.grammar_id);
    if (!grammarData || !grammarData.quiz) return;
    grammarData.quiz.forEach(q => {
      questions.push({ ...q, type: 'grammar', grammarId: g.grammar_id });
    });
  });

  return questions.sort(() => Math.random() - 0.5).slice(0, limit);
}

async function buildReadingWeaknessQuiz(limit = 10) {
  const level = APP_STATE.currentLevel;
  const allReading = await getAllReadingProgress();
  const weakReading = allReading
    .filter(r => r.level === level && r.mistake_count > 0)
    .sort((a, b) => b.mistake_count - a.mistake_count);

  const questions = [];
  weakReading.forEach(r => {
    const readingData = APP_DATA.reading.find(rd => rd.id === r.reading_id);
    if (!readingData) return;

    const mistakeTypes = new Set(r.mistake_types || []);
    readingData.questions.forEach(q => {
      if (mistakeTypes.has(q.type) || r.score < 60) {
        questions.push({ ...q, type: 'reading', readingId: r.reading_id });
      }
    });
  });

  return questions.sort(() => Math.random() - 0.5).slice(0, limit);
}

function renderWeaknessQuiz() {
  const qs = weaknessState.quizState;
  const container = document.getElementById('weakness-content');
  if (!container || !qs) return;

  if (qs.currentQ >= qs.questions.length) {
    finishWeaknessQuiz();
    return;
  }

  const q = qs.questions[qs.currentQ];
  const pct = Math.round((qs.currentQ / qs.questions.length) * 100);
  const typeLabel = { vocab: 'Vocabulary', grammar: 'Grammar', reading: 'Reading' }[q.type] || 'Quiz';

  container.innerHTML = `
    <div class="quiz-progress">
      <span class="quiz-counter">Soal ${qs.currentQ + 1} / ${qs.questions.length}</span>
      <span class="quiz-score-badge">✓${qs.correct} ✕${qs.wrong}</span>
    </div>
    <div class="progress-bar-container mb-md">
      <div class="progress-bar purple" style="width:${pct}%"></div>
    </div>

    <div class="quiz-card">
      <div style="text-align:center;margin-bottom:8px">
        <span class="badge badge-${q.type === 'vocab' ? 'purple' : q.type === 'grammar' ? 'teal' : 'orange'}">${typeLabel}</span>
        <span class="badge badge-red" style="margin-left:8px">Kelemahan</span>
      </div>
      <div class="quiz-question">${q.q}</div>
      <div class="quiz-options">
        ${q.opts.map((opt, i) => `
          <button class="quiz-option" id="wq-opt-${i}" onclick="answerWeaknessQuiz(${i})">
            <span class="quiz-opt-circle">${String.fromCharCode(65 + i)}</span>
            <span>${opt}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <button class="btn btn-secondary btn-block mt-md" onclick="cancelWeaknessQuiz()">✕ Batalkan Quiz</button>
  `;
}

async function answerWeaknessQuiz(selectedIdx) {
  const qs = weaknessState.quizState;
  if (!qs || qs.answered) return;

  qs.answered = true;
  const q = qs.questions[qs.currentQ];
  const isCorrect = selectedIdx === q.answer;

  document.querySelectorAll('.quiz-option').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add('correct');
    if (i === selectedIdx && !isCorrect) btn.classList.add('wrong');
  });

  const DAY = 86400000;
  const BOX_DAYS = [0, 1, 2, 4, 8, 16, 30];
  const MAX_BOX = 6;
  const MASTER_BOX = 5;

  if (isCorrect) {
    qs.correct++;
    // If vocab question, slightly improve mastery (aligned with Leitner Box 0-6)
    if (q.type === 'vocab' && q.wordId) {
      const existing = await getVocabProgress(q.wordId);
      if (existing) {
        const newScore = Math.min(MAX_BOX, (existing.mastery_score || 0) + 1);
        await saveVocabProgress({
          ...existing,
          seen: true,
          correct_count: (existing.correct_count || 0) + 1,
          review_count: (existing.review_count || 0) + 1,
          mastery_score: newScore,
          status: newScore >= MASTER_BOX ? 'mastered' : 'learning',
          last_incorrect: false,
          due: Date.now() + BOX_DAYS[newScore] * DAY,
          last_review: new Date().toISOString()
        });
      }
    }
  } else {
    qs.wrong++;
    // If vocab question, mark wrong (aligned with Leitner Box 0-6)
    if (q.type === 'vocab' && q.wordId) {
      const existing = await getVocabProgress(q.wordId);
      if (existing) {
        const newScore = Math.max(0, (existing.mastery_score || 0) - 1);
        await saveVocabProgress({
          ...existing,
          seen: true,
          wrong_count: (existing.wrong_count || 0) + 1,
          review_count: (existing.review_count || 0) + 1,
          mastery_score: newScore,
          status: newScore >= MASTER_BOX ? 'mastered' : 'learning',
          last_incorrect: true,
          due: Date.now() + BOX_DAYS[newScore] * DAY,
          last_review: new Date().toISOString()
        });
      }
    }
  }

  setTimeout(() => {
    qs.currentQ++;
    qs.answered = false;
    renderWeaknessQuiz();
  }, 1200);
}

function finishWeaknessQuiz() {
  const qs = weaknessState.quizState;
  const container = document.getElementById('weakness-content');
  if (!container) return;

  const total = qs.questions.length;
  const pct = Math.round((qs.correct / total) * 100);
  const emoji = pct >= 80 ? '✅' : pct >= 60 ? '✔' : '❌';

  container.innerHTML = `
    <div class="empty-state animate-bounce-in">
      <div class="empty-state-icon">${emoji}</div>
      <div class="empty-state-title">Quiz Kelemahan Selesai!</div>
      <div style="text-align:center;margin:16px 0">
        <div style="font-size:48px;font-weight:800;background:var(--gradient-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${pct}%</div>
        <div class="text-secondary text-sm">${qs.correct} benar dari ${total} soal kelemahan</div>
      </div>
      <div class="progress-bar-container" style="width:100%;margin-bottom:16px">
        <div class="progress-bar ${pct >= 70 ? 'teal' : pct >= 50 ? 'purple' : 'red'}" style="width:${pct}%"></div>
      </div>
      <button class="btn btn-primary btn-block" onclick="startWeaknessQuiz('${weaknessState.quizType}')">Ulangi</button>
      <button class="btn btn-secondary btn-block mt-sm" onclick="switchWeaknessTab('${weaknessState.activeTab}')">← Kembali ke Analisis</button>
    </div>
  `;

  weaknessState.quizState = null;
}

function cancelWeaknessQuiz() {
  weaknessState.quizState = null;
  switchWeaknessTab(weaknessState.activeTab);
}
