/**
 * English Master - Settings Page
 */

async function renderSettings() {
  const savedTheme = await getSetting('theme', 'dark');
  const isDark = savedTheme === 'dark';

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.classList.toggle('on', isDark);
  }

  const themeLabel = document.getElementById('theme-label');
  if (themeLabel) {
    themeLabel.textContent = isDark ? 'Mode Gelap' : 'Mode Terang';
  }

  // Developer mode status
  const isDevMode = await getSetting('developer_mode', false);
  const devToggle = document.getElementById('dev-toggle');
  if (devToggle) {
    devToggle.classList.toggle('on', isDevMode);
  }

  // TOEFL status
  const toeflStatus = document.getElementById('toefl-status-text');
  if (toeflStatus) {
    APP_STATE.isTOEFLUnlocked = await isTOEFLUnlocked();
    toeflStatus.textContent = APP_STATE.isTOEFLUnlocked ? 'Terbuka' : 'Belum Terbuka';
    toeflStatus.style.color = APP_STATE.isTOEFLUnlocked ? 'var(--accent-teal)' : 'var(--text-muted)';
  }

  // App version / stats
  await renderAppStats();
}

async function renderAppStats() {
  const container = document.getElementById('app-stats');
  if (!container) return;

  const allVocab = await getAllVocabProgress();
  const allGrammar = await getAllGrammarProgress();
  const allReading = await getAllReadingProgress();

  const vocabTotal = APP_DATA.beginner.vocab.length + APP_DATA.english.vocab.length + APP_DATA.toefl.vocab.length;
  const vocabLearned = allVocab.filter(v => v.status !== 'not_started').length;
  const vocabMastered = allVocab.filter(v => v.status === 'mastered').length;
  const grammarDone = allGrammar.filter(g => g.status !== 'not_started').length;
  const readingDone = allReading.filter(r => r.completed).length;

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${vocabLearned}</div>
        <div class="stat-label">Kata Dipelajari</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="background:var(--gradient-success);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${vocabMastered}</div>
        <div class="stat-label">Kata Dikuasai</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${grammarDone}</div>
        <div class="stat-label">Grammar Selesai</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="background:var(--gradient-warning);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${readingDone}</div>
        <div class="stat-label">Reading Selesai</div>
      </div>
    </div>

    <div class="detail-section" style="margin-top:12px">
      <h3>Total Database</h3>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Vocabulary Beginner</span>
          <span class="text-sm font-bold">${APP_DATA.beginner.vocab.length} kata</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Vocabulary English</span>
          <span class="text-sm font-bold">${APP_DATA.english.vocab.length} kata</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Vocabulary TOEFL</span>
          <span class="text-sm font-bold">${APP_DATA.toefl.vocab.length} kata</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Idiom</span>
          <span class="text-sm font-bold">${APP_DATA.idioms.length} idiom</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Slang</span>
          <span class="text-sm font-bold">${APP_DATA.slang.length} slang</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Grammar</span>
          <span class="text-sm font-bold">${APP_DATA.grammar.length} topik</span>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Reading</span>
          <span class="text-sm font-bold">${APP_DATA.reading.length} teks</span>
        </div>
      </div>
    </div>
  `;
}

async function toggleTheme() {
  const current = await getSetting('theme', 'dark');
  const next = current === 'dark' ? 'light' : 'dark';
  await setSetting('theme', next);
  document.documentElement.setAttribute('data-theme', next);

  const toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.classList.toggle('on', next === 'dark');

  const label = document.getElementById('theme-label');
  if (label) label.textContent = next === 'dark' ? 'Mode Gelap' : 'Mode Terang';

  showToast(`Tema diubah ke ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'success');
}

async function exportData() {
  try {
    const json = await exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `english-master-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✅ Data berhasil diekspor!', 'success');
  } catch (err) {
    showToast('Gagal mengekspor data: ' + err.message, 'error');
  }
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      await importAllData(text);
      showToast('✅ Data berhasil diimpor! Memuat ulang...', 'success');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      showToast('Gagal mengimpor data: ' + err.message, 'error');
    }
  };
  input.click();
}

function confirmReset() {
  const modal = document.getElementById('reset-confirm-modal');
  if (modal) openModal('reset-confirm-modal');
}

async function executeReset() {
  try {
    await resetAllProgress();
    closeModal('reset-confirm-modal');
    showToast('✅ Progress berhasil direset!', 'success');
    await renderAppStats();
    setTimeout(() => window.location.reload(), 1500);
  } catch (err) {
    showToast('Gagal mereset progress: ' + err.message, 'error');
  }
}

async function toggleDeveloperMode() {
  const current = await getSetting('developer_mode', false);
  
  if (current) {
    await setSetting('developer_mode', false);
    const devToggle = document.getElementById('dev-toggle');
    if (devToggle) devToggle.classList.remove('on');
    showToast('Mode Developer dinonaktifkan', 'info');
    setTimeout(() => window.location.reload(), 1000);
  } else {
    const pw = prompt('Masukkan sandi developer:');
    if (pw === 'jo') {
      await setSetting('developer_mode', true);
      const devToggle = document.getElementById('dev-toggle');
      if (devToggle) devToggle.classList.add('on');
      showToast('Mode Developer aktif! Semua fitur terbuka.', 'success');
      setTimeout(() => window.location.reload(), 1000);
    } else {
      if (pw !== null) {
        showToast('Sandi salah!', 'error');
      }
    }
  }
}
