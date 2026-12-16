// ─── App Base URL Helper ──────────────────────────────────────────────────────
function getAppBase() {
  let path = window.location.pathname;
  if (path.endsWith('/')) {
    path = path.slice(0, -1);
  }
  const parts = path.split('/');
  const last = parts[parts.length - 1];
  if (last.includes('.') || ['vocabulary', 'grammar', 'reading', 'weakness', 'profile', 'listening', 'settings'].includes(last)) {
    parts.pop();
  }
  return parts.join('/') + '/';
}

const DB_NAME = 'EnglishMasterDB';
const DB_VERSION = 1;

const STORES = {
  VOCAB_PROGRESS: 'vocab_progress',
  GRAMMAR_PROGRESS: 'grammar_progress',
  READING_PROGRESS: 'reading_progress',
  SETTINGS: 'settings',
  VOCAB_CACHE: 'vocab_cache',
  IDIOM_CACHE: 'idiom_cache',
  SLANG_CACHE: 'slang_cache',
  GRAMMAR_CACHE: 'grammar_cache',
  READING_CACHE: 'reading_cache'
};

let db = null;

async function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };

    request.onupgradeneeded = (e) => {
      const database = e.target.result;

      // Vocabulary progress store
      if (!database.objectStoreNames.contains(STORES.VOCAB_PROGRESS)) {
        const store = database.createObjectStore(STORES.VOCAB_PROGRESS, { keyPath: 'word_id' });
        store.createIndex('level', 'level', { unique: false });
        store.createIndex('mastery_score', 'mastery_score', { unique: false });
        store.createIndex('wrong_count', 'wrong_count', { unique: false });
      }

      // Grammar progress store
      if (!database.objectStoreNames.contains(STORES.GRAMMAR_PROGRESS)) {
        const store = database.createObjectStore(STORES.GRAMMAR_PROGRESS, { keyPath: 'grammar_id' });
        store.createIndex('level', 'level', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }

      // Reading progress store
      if (!database.objectStoreNames.contains(STORES.READING_PROGRESS)) {
        const store = database.createObjectStore(STORES.READING_PROGRESS, { keyPath: 'reading_id' });
        store.createIndex('level', 'level', { unique: false });
        store.createIndex('completed', 'completed', { unique: false });
      }

      // Settings store
      if (!database.objectStoreNames.contains(STORES.SETTINGS)) {
        database.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }

      // Cache stores for CSV data
      const cacheStores = [
        STORES.VOCAB_CACHE,
        STORES.IDIOM_CACHE,
        STORES.SLANG_CACHE,
        STORES.GRAMMAR_CACHE,
        STORES.READING_CACHE
      ];

      cacheStores.forEach(storeName => {
        if (!database.objectStoreNames.contains(storeName)) {
          database.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        }
      });
    };
  });
}

function getStore(storeName, mode = 'readonly') {
  const tx = db.transaction([storeName], mode);
  return tx.objectStore(storeName);
}

// ─── Generic DB Operations ───────────────────────────────────────────────────

async function dbGet(storeName, key) {
  return new Promise((resolve, reject) => {
    const req = getStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetAll(storeName) {
  return new Promise((resolve, reject) => {
    const req = getStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(storeName, data) {
  return new Promise((resolve, reject) => {
    const req = getStore(storeName, 'readwrite').put(data);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbPutAll(storeName, dataArray) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    dataArray.forEach(item => store.put(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClear(storeName) {
  return new Promise((resolve, reject) => {
    const req = getStore(storeName, 'readwrite').clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function dbDelete(storeName, key) {
  return new Promise((resolve, reject) => {
    const req = getStore(storeName, 'readwrite').delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ─── Settings ────────────────────────────────────────────────────────────────

async function getSetting(key, defaultValue = null) {
  const result = await dbGet(STORES.SETTINGS, key);
  return result ? result.value : defaultValue;
}

async function setSetting(key, value) {
  await dbPut(STORES.SETTINGS, { key, value });
  if (key === 'user_profile' && window.CloudSync) {
    CloudSync.scheduleAutoSync();
  }
}

// ─── Activity Heatmap Logger ─────────────────────────────────────────────────
async function logDailyActivity(category, amount = 1) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const log = (await getSetting('activity_log', {})) || {};
    if (!log[today]) {
      log[today] = { total: 0, vocab: 0, grammar: 0, reading: 0, listening: 0 };
    }
    log[today][category] = (log[today][category] || 0) + amount;
    log[today].total = (log[today].total || 0) + amount;
    await setSetting('activity_log', log);
    if (window.CloudSync) {
      CloudSync.scheduleAutoSync();
    }
  } catch (e) {
    console.warn('Failed to log daily activity:', e);
  }
}

async function getActivityLog() {
  return (await getSetting('activity_log', {})) || {};
}

// ─── Daily Quest Randomizer & Tracker Hook ───
async function generateDailyMissions() {
  const level = window.APP_STATE?.currentLevel || 'beginner';
  
  // 1. Vocab target
  let vocabTarget = 50;
  try {
    const allVocab = await getAllVocabProgress();
    const learnedCount = allVocab.filter(v => v.status !== 'not_started').length;
    if (learnedCount >= 1000) vocabTarget = 500;
    else if (learnedCount >= 500) vocabTarget = 300;
    else if (learnedCount >= 200) vocabTarget = 200;
    else if (learnedCount >= 50) vocabTarget = 100;
  } catch (e) {
    console.warn('Failed to calculate vocab progress for daily quests:', e);
  }

  // 2. Grammar target (excluding already mastered ones)
  let grammarMission = null;
  try {
    const allGrammar = await getAllGrammarProgress();
    const masteredIds = new Set(allGrammar.filter(g => g.status === 'mastered').map(g => g.grammar_id));
    
    const grammarPool = (window.APP_DATA?.grammar || []).filter(g => g.level === level && !masteredIds.has(g.id));
    
    let selectedGrammar = null;
    if (grammarPool.length > 0) {
      selectedGrammar = grammarPool[Math.floor(Math.random() * grammarPool.length)];
    } else {
      const anyUnmastered = (window.APP_DATA?.grammar || []).filter(g => !masteredIds.has(g.id));
      if (anyUnmastered.length > 0) {
        selectedGrammar = anyUnmastered[Math.floor(Math.random() * anyUnmastered.length)];
      }
    }

    if (selectedGrammar) {
      grammarMission = {
        type: 'grammar',
        text: `Pelajari grammar: ${selectedGrammar.title}`,
        target: 1,
        current: 0,
        targetId: selectedGrammar.id
      };
    } else {
      grammarMission = {
        type: 'grammar',
        text: 'Selesaikan 1 kuis grammar',
        target: 1,
        current: 0
      };
    }
  } catch (e) {
    console.warn('Failed to generate grammar daily quest:', e);
    grammarMission = { type: 'grammar', text: 'Selesaikan 1 kuis grammar', target: 1, current: 0 };
  }

  // 3. Reading target (excluding already completed ones)
  let readingMission = null;
  try {
    const allReading = await getAllReadingProgress();
    const completedIds = new Set(allReading.filter(r => r.completed).map(r => r.reading_id));
    
    const readingPool = (window.APP_DATA?.reading || []).filter(r => r.level === level && !completedIds.has(r.id));
    
    let selectedReading = null;
    if (readingPool.length > 0) {
      selectedReading = readingPool[Math.floor(Math.random() * readingPool.length)];
    } else {
      const anyUncompleted = (window.APP_DATA?.reading || []).filter(r => !completedIds.has(r.id));
      if (anyUncompleted.length > 0) {
        selectedReading = anyUncompleted[Math.floor(Math.random() * anyUncompleted.length)];
      }
    }

    if (selectedReading) {
      readingMission = {
        type: 'reading',
        text: `Baca teks: ${selectedReading.title}`,
        target: 1,
        current: 0,
        targetId: selectedReading.id
      };
    } else {
      readingMission = {
        type: 'reading',
        text: 'Selesaikan 1 kuis reading',
        target: 1,
        current: 0
      };
    }
  } catch (e) {
    console.warn('Failed to generate reading daily quest:', e);
    readingMission = { type: 'reading', text: 'Selesaikan 1 kuis reading', target: 1, current: 0 };
  }

  const vocabMission = { 
    type: 'vocab', 
    text: `Review/Pelajari ${vocabTarget} kosakata di flashcard`, 
    target: vocabTarget, 
    current: 0 
  };

  return [vocabMission, grammarMission, readingMission];
}

async function updateDailyQuestProgress(type, val = 1, targetId = null) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const level = window.APP_STATE?.currentLevel || 'beginner';
    let quest = await getSetting('daily_quest_state');
    if (!quest || quest.date !== today || quest.level !== level) {
      const missions = await generateDailyMissions();
      quest = {
        date: today,
        level: level,
        missions: missions
      };
      await setSetting('daily_quest_state', quest);
    }

    if (quest.missions && Array.isArray(quest.missions)) {
      let updated = false;
      quest.missions.forEach(m => {
        if (m.type === type) {
          if (m.targetId && m.targetId !== targetId) {
            return;
          }
          const prev = m.current;
          m.current = Math.min(m.target, m.current + val);
          if (m.current !== prev) {
            updated = true;
          }
        }
      });
      if (updated) {
        await setSetting('daily_quest_state', quest);
      }
    }
  } catch (e) {
    console.warn('Gagal memperbarui misi harian:', e);
  }
}

// ─── Vocabulary Progress ─────────────────────────────────────────────────────

async function getVocabProgress(wordId) {
  return await dbGet(STORES.VOCAB_PROGRESS, wordId);
}

async function getAllVocabProgress() {
  return await dbGetAll(STORES.VOCAB_PROGRESS);
}

async function saveVocabProgress(data) {
  try {
    const oldProgress = await getVocabProgress(data.word_id);
    
    // Check if newly studied or reviewed
    const prevReviews = oldProgress ? (oldProgress.review_count || 0) : 0;
    const nextReviews = data.review_count || 0;
    const isNewlyStudied = data.status && data.status !== 'not_started' && (!oldProgress || oldProgress.status === 'not_started');
    const isReviewed = nextReviews > prevReviews;
    if (isNewlyStudied || isReviewed) {
      await updateDailyQuestProgress('vocab', 1);
      await logDailyActivity('vocab', 1);
    }
    
    // Check if mastered
    if (data.status === 'mastered' && (!oldProgress || oldProgress.status !== 'mastered')) {
      await updateDailyQuestProgress('mastery', 1);
    }
    
    // Check if mistake corrected in weakness
    if (oldProgress && oldProgress.wrong_count > 0 && data.correct_count > oldProgress.correct_count) {
      await updateDailyQuestProgress('weakness', 1);
    }
  } catch (e) {
    console.warn('Error inside saveVocabProgress daily quest tracking:', e);
  }

  await dbPut(STORES.VOCAB_PROGRESS, {
    word_id: data.word_id,
    level: data.level,
    mastery_score: data.mastery_score || 0,
    review_count: data.review_count || 0,
    correct_count: data.correct_count || 0,
    wrong_count: data.wrong_count || 0,
    status: data.status || 'not_started', // not_started, learning, mastered
    seen: data.seen || false,
    due: data.due || 0,
    last_incorrect: data.last_incorrect || false,
    last_review: data.last_review || null
  });
}

async function updateVocabProgress(wordId, updates) {
  const existing = await getVocabProgress(wordId) || {
    word_id: wordId,
    mastery_score: 0,
    review_count: 0,
    correct_count: 0,
    wrong_count: 0,
    status: 'not_started',
    seen: false,
    due: 0,
    last_incorrect: false,
    last_review: null
  };
  const updated = { ...existing, ...updates, last_review: new Date().toISOString() };
  await saveVocabProgress(updated);
  return updated;
}

// ─── Grammar Progress ────────────────────────────────────────────────────────

async function getGrammarProgress(grammarId) {
  return await dbGet(STORES.GRAMMAR_PROGRESS, grammarId);
}

async function getAllGrammarProgress() {
  return await dbGetAll(STORES.GRAMMAR_PROGRESS);
}

async function saveGrammarProgress(data) {
  if (data.quiz_score > 0 || data.status === 'mastered') {
    await updateDailyQuestProgress('grammar', 1, data.grammar_id);
    await logDailyActivity('grammar', 10);
  } else if (data.studied) {
    await logDailyActivity('grammar', 2);
  }
  await dbPut(STORES.GRAMMAR_PROGRESS, {
    grammar_id: data.grammar_id,
    level: data.level,
    status: data.status || 'not_started', // not_started, learning, mastered
    studied: data.studied || false,
    quiz_score: data.quiz_score || 0,
    mistake_count: data.mistake_count || 0,
    last_study: data.last_study || null
  });
}

// ─── Reading Progress ────────────────────────────────────────────────────────

async function getReadingProgress(readingId) {
  return await dbGet(STORES.READING_PROGRESS, readingId);
}

async function getAllReadingProgress() {
  return await dbGetAll(STORES.READING_PROGRESS);
}

async function saveReadingProgress(data) {
  if (data.completed) {
    await updateDailyQuestProgress('reading', 1, data.reading_id);
    await logDailyActivity('reading', 15);
  }
  await dbPut(STORES.READING_PROGRESS, {
    reading_id: data.reading_id,
    level: data.level,
    completed: data.completed || false,
    score: data.score || 0,
    mistake_count: data.mistake_count || 0,
    mistake_types: data.mistake_types || [],
    wpm: data.wpm || 0,
    bookmarked: data.bookmarked || false,
    last_attempt: data.last_attempt || null
  });
}

// ─── Listening Progress ──────────────────────────────────────────────────────

async function getAllListeningProgress() {
  const map = (await getSetting('listening_progress_map', {})) || {};
  return Object.values(map);
}

async function getListeningProgress(listeningId) {
  const map = (await getSetting('listening_progress_map', {})) || {};
  return map[listeningId] || null;
}

async function saveListeningProgress(data) {
  const map = (await getSetting('listening_progress_map', {})) || {};
  map[data.listening_id] = {
    listening_id: data.listening_id,
    level: data.level,
    completed: Boolean(data.completed),
    score: data.score || 0,
    last_score: data.last_score || 0,
    mistake_count: data.mistake_count || 0,
    last_attempt: data.last_attempt || new Date().toISOString()
  };
  await setSetting('listening_progress_map', map);
  if (data.completed) {
    await logDailyActivity('listening', 15);
  } else {
    await logDailyActivity('listening', 3);
  }
}

// ─── Progress Calculation ────────────────────────────────────────────────────

async function calculateLevelProgress(level, totalVocab, totalGrammar, totalReading) {
  const allVocab = await getAllVocabProgress();
  const allGrammar = await getAllGrammarProgress();
  const allReading = await getAllReadingProgress();

  const vocabLearned = allVocab.filter(v => v.level === level && v.status !== 'not_started').length;
  const grammarLearned = allGrammar.filter(g => g.level === level && g.status !== 'not_started').length;
  const readingDone = allReading.filter(r => r.level === level && r.completed).length;

  const vocabPct = totalVocab > 0 ? Math.round((vocabLearned / totalVocab) * 100) : 0;
  const grammarPct = totalGrammar > 0 ? Math.round((grammarLearned / totalGrammar) * 100) : 0;
  const readingPct = totalReading > 0 ? Math.round((readingDone / totalReading) * 100) : 0;

  const avgPct = Math.round((vocabPct + grammarPct + readingPct) / 3);

  return { vocabPct, grammarPct, readingPct, avgPct, vocabLearned, grammarLearned, readingDone };
}

async function isTOEFLUnlocked() {
  const isDevMode = await getSetting('developer_mode', false);
  if (isDevMode) return true;

  const allVocab = await getAllVocabProgress();
  const allGrammar = await getAllGrammarProgress();
  const allReading = await getAllReadingProgress();

  const vocabEnglish = allVocab.filter(v => v.level === 'english' && v.status !== 'not_started').length;
  const grammarEnglish = allGrammar.filter(g => g.level === 'english' && g.status !== 'not_started').length;
  const readingEnglish = allReading.filter(r => r.level === 'english' && r.completed).length;

  // These totals come from the loaded data
  const totalVocabEnglish = window.APP_DATA?.english?.vocab?.length || 1;
  const totalGrammarEnglish = window.APP_DATA?.grammar?.filter(g => g.level === 'english').length || 1;
  const totalReadingEnglish = window.APP_DATA?.reading?.filter(r => r.level === 'english').length || 1;

  const vocabPct = Math.round((vocabEnglish / totalVocabEnglish) * 100);
  const grammarPct = Math.round((grammarEnglish / totalGrammarEnglish) * 100);
  const readingPct = Math.round((readingEnglish / totalReadingEnglish) * 100);
  const avgPct = Math.round((vocabPct + grammarPct + readingPct) / 3);

  return avgPct >= 75;
}

// ─── Data Export/Import ──────────────────────────────────────────────────────

async function exportAllData() {
  const vocabProgress = await getAllVocabProgress();
  const grammarProgress = await getAllGrammarProgress();
  const readingProgress = await getAllReadingProgress();
  const settings = await dbGetAll(STORES.SETTINGS);

  return JSON.stringify({
    version: 1,
    exported_at: new Date().toISOString(),
    vocab_progress: vocabProgress,
    grammar_progress: grammarProgress,
    reading_progress: readingProgress,
    settings: settings
  }, null, 2);
}

async function importAllData(jsonStr) {
  const data = JSON.parse(jsonStr);
  if (!data.version) throw new Error('Invalid backup file');

  if (data.vocab_progress) {
    await dbClear(STORES.VOCAB_PROGRESS);
    await dbPutAll(STORES.VOCAB_PROGRESS, data.vocab_progress);
  }
  if (data.grammar_progress) {
    await dbClear(STORES.GRAMMAR_PROGRESS);
    await dbPutAll(STORES.GRAMMAR_PROGRESS, data.grammar_progress);
  }
  if (data.reading_progress) {
    await dbClear(STORES.READING_PROGRESS);
    await dbPutAll(STORES.READING_PROGRESS, data.reading_progress);
  }
  if (data.settings) {
    await dbClear(STORES.SETTINGS);
    await dbPutAll(STORES.SETTINGS, data.settings);
  }
}

async function resetAllProgress() {
  // Preserve only UI theme so the screen doesn't flash abruptly
  const savedTheme = await getSetting('theme', 'dark');

  await dbClear(STORES.VOCAB_PROGRESS);
  await dbClear(STORES.GRAMMAR_PROGRESS);
  await dbClear(STORES.READING_PROGRESS);
  await dbClear(STORES.SETTINGS);

  // Restore clean theme preference only; everything else (streak, activity_log,
  // achievement_unlocks, listening_progress_map, daily_quest_state, user_profile,
  // currentLevel, developer_mode, audio_settings, etc.) is completely wiped
  await setSetting('theme', savedTheme);
  await setSetting('listening_progress_map', {});
  await setSetting('activity_log', {});
  await setSetting('achievement_unlocks', {});
  await setSetting('streak_count', 0);
  await setSetting('longest_streak', 0);
}
