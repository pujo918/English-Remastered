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

  // Audio settings
  if (window.AudioEngine) {
    await AudioEngine.init();
    renderAudioSettingsUI();
  }

  // Cloud Sync & Push Notifications (non-blocking so Settings never hangs on spinner)
  if (window.CloudSync) {
    renderCloudSyncSettings();
    CloudSync.init()
      .then(async () => {
        await renderCloudSyncSettings();
        await renderPushNotificationSettings();
      })
      .catch(() => {});
  }

  // App version / stats
  await renderAppStats();
}

// ─── Cloud Sync UI (Google + Email w/ Mandatory Verification) ────────────────
async function renderCloudSyncSettings() {
  const card = document.getElementById('cloud-sync-card');
  if (!card || !window.CloudSync || typeof buildCloudAuthPanelHtml !== 'function') return;

  const isSignedIn = Boolean(CloudSync.user);
  card.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px">
        <svg viewBox="0 0 24 24" width="20" height="20" stroke="var(--primary)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
        <h2 style="font-size:16px;font-weight:800;color:var(--text);margin:0">Akun &amp; Cloud Sync</h2>
      </div>
      <span class="badge ${isSignedIn ? 'badge-teal' : 'badge-purple'}" style="font-size:10.5px">${isSignedIn ? 'Tersambung' : 'Belum Masuk'}</span>
    </div>
    ${buildCloudAuthPanelHtml('settings-auth')}
  `;
}

// ─── Push Notification Settings UI (Anti-Double) ─────────────────────────────
async function renderPushNotificationSettings() {
  const card = document.getElementById('push-notif-card');
  if (!card || !window.CloudSync) return;

  const st = await CloudSync.getPushStatus();
  const modeLabel = st.isApp ? 'Aplikasi Terinstall (PWA)' : 'Browser';
  const hours = [7, 8, 9, 12, 17, 18, 19, 20, 21, 22];

  if (!st.supported) {
    card.innerHTML = `<div class="text-sm text-muted">Browser ini belum mendukung Push Notification. Gunakan Chrome/Edge atau install aplikasi (PWA).</div>`;
    return;
  }

  card.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px">
      <div>
        <div style="font-size:14px;font-weight:700;color:var(--text)">Pengingat Harian (Anti-Dobel)</div>
        <div class="text-xs text-muted" style="margin-top:2px">Mode saat ini: <strong>${modeLabel}</strong> · Tetap masuk walau browser ditutup. Jika aplikasi sudah terinstall, notifikasi hanya dikirim dari aplikasi (tidak dobel).</div>
      </div>
      <div class="toggle ${st.enabled ? 'on' : ''}" id="push-notif-toggle" onclick="togglePushNotifications()"></div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:10px;border-top:1px solid var(--border-soft)">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="text-xs text-soft" style="font-weight:700">Jam Pengingat:</span>
        <select id="push-hour-select" class="profile-input" style="width:auto;padding:6px 10px;font-size:12.5px" onchange="changePushReminderHour(this.value)">
          ${hours.map(h => `<option value="${h}" ${Number(st.hour) === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" onclick="handleTestPushNotification()">Tes Notifikasi</button>
    </div>
  `;
}

async function togglePushNotifications() {
  const st = await CloudSync.getPushStatus();
  const hour = Number(document.getElementById('push-hour-select')?.value || st.hour || 20);
  try {
    if (st.enabled) {
      await CloudSync.disablePushNotifications();
      showToast('Notifikasi pengingat dinonaktifkan.', 'info');
    } else {
      const res = await CloudSync.enablePushNotifications(hour);
      if (res?.skippedBecauseAppInstalled) {
        showToast('Notifikasi sudah aktif di Aplikasi Terinstall pada perangkat ini (tidak didobel).', 'info');
      } else {
        showToast(`Notifikasi aktif untuk jam ${String(hour).padStart(2, '0')}:00!`, 'success');
      }
    }
    await renderPushNotificationSettings();
  } catch (err) {
    showToast(err.message || 'Gagal mengatur notifikasi', 'error');
  }
}

async function changePushReminderHour(val) {
  await CloudSync.updateReminderHour(Number(val));
  showToast(`Jam pengingat diubah ke ${String(val).padStart(2, '0')}:00`, 'success');
}

async function handleTestPushNotification() {
  try {
    await CloudSync.sendTestNotification();
    showToast('Notifikasi tes dikirim!', 'success');
  } catch (err) {
    showToast(err.message || 'Aktifkan notifikasi terlebih dahulu.', 'warning');
  }
}

function renderAudioSettingsUI() {
  const s = window.AudioEngine?.settings || { accent: 'us', rate: 1.0, autoPlay: false };
  document.querySelectorAll('#settings-accent-group .audio-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.accent === s.accent);
  });
  document.querySelectorAll('#settings-rate-group .audio-chip').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.rate) === Number(s.rate));
  });
  const autoToggle = document.getElementById('audio-autoplay-toggle');
  if (autoToggle) autoToggle.classList.toggle('on', Boolean(s.autoPlay));
}

async function setAudioAccentSetting(accent) {
  if (!window.AudioEngine) return;
  await AudioEngine.saveSettings({ accent });
  renderAudioSettingsUI();
  showToast(`Aksen diubah ke ${accent.toUpperCase()}`, 'success');
}

async function setAudioRateSetting(rate) {
  if (!window.AudioEngine) return;
  await AudioEngine.saveSettings({ rate });
  renderAudioSettingsUI();
  showToast(`Kecepatan audio diubah ke ${rate}x`, 'success');
}

async function toggleAudioAutoPlaySetting() {
  if (!window.AudioEngine) return;
  const next = !AudioEngine.settings.autoPlay;
  await AudioEngine.saveSettings({ autoPlay: next });
  renderAudioSettingsUI();
  showToast(next ? 'Auto-play flashcard diaktifkan' : 'Auto-play flashcard dinonaktifkan', 'info');
}

async function renderAppStats() {
  const container = document.getElementById('app-stats');
  if (!container) return;

  const [allVocab, allGrammar, allReading, allListening, streakCount] = await Promise.all([
    getAllVocabProgress(),
    getAllGrammarProgress(),
    getAllReadingProgress(),
    typeof getAllListeningProgress === 'function' ? getAllListeningProgress() : Promise.resolve([]),
    getSetting('streak_count', 0)
  ]);

  let totalXp = 0;
  let unlockedAch = 0;
  let totalAch = 0;
  if (typeof evaluateUserStatsAndAchievements === 'function') {
    try {
      const ev = await evaluateUserStatsAndAchievements(APP_STATE.currentLevel);
      totalXp = ev?.totalXp || 0;
      unlockedAch = ev?.totalUnlockedAllLevels ?? ev?.unlockedCount ?? 0;
      totalAch = ev?.totalAchievementsAllLevels ?? ev?.totalCount ?? 0;
    } catch (e) {}
  }

  const vocabLearned = allVocab.filter(v => v.status !== 'not_started').length;
  const vocabMastered = allVocab.filter(v => v.status === 'mastered').length;
  const grammarDone = allGrammar.filter(g => g.status !== 'not_started').length;
  const readingDone = allReading.filter(r => r.completed).length;
  const listeningDone = (allListening || []).filter(l => l.completed).length;
  const listeningTotal = (window.LISTENING_DATA || []).length;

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
      <div class="stat-card">
        <div class="stat-value">${listeningDone}</div>
        <div class="stat-label">Listening Selesai</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${streakCount || 0}</div>
        <div class="stat-label">Hari Streak</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${unlockedAch}${totalAch ? '/' + totalAch : ''}</div>
        <div class="stat-label">Achievements</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totalXp}</div>
        <div class="stat-label">Total XP</div>
      </div>
    </div>

    <div class="detail-section" style="margin-top:12px">
      <h3>Total Database Materi</h3>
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
        <div style="display:flex;justify-content:space-between">
          <span class="text-secondary text-sm">Listening</span>
          <span class="text-sm font-bold">${listeningTotal} video</span>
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
    showToast('Data cadangan berhasil diekspor!', 'success');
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
      if (window.CloudSync && CloudSync.user && navigator.onLine) {
        await CloudSync.pushToCloud({ silent: true });
      }
      showToast('Data berhasil diimpor & disinkronkan! Memuat ulang...', 'success');
      setTimeout(() => window.location.reload(), 1200);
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
  const btn = document.getElementById('btn-confirm-reset');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Mereset...';
  }
  try {
    // 1. Wipe Cloud data (user_sync_state, user_profiles, uploaded avatar/cover) if signed in
    if (window.CloudSync && CloudSync.user && navigator.onLine) {
      await CloudSync.resetCloudData();
    }
    // 2. Wipe ALL local IndexedDB data (progress, streak, heatmap, achievements, listening, profile, bio, PP, BG)
    await resetAllProgress();
    closeModal('reset-confirm-modal');
    showToast('Seluruh progres, streak, achievements & profil berhasil direset total!', 'success');
    setTimeout(() => window.location.reload(), 1100);
  } catch (err) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Reset Semuanya';
    }
    showToast('Gagal mereset data: ' + err.message, 'error');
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
