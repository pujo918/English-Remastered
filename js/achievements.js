/**
 * English Master - Per-Level Achievements & Unified Account XP Engine
 * - Achievements adapt to the active level (Beginner / English / TOEFL) + Global Account milestones
 * - Includes Ultimate/Platinum achievements for mastering 100% Vocab, Grammar, Reading, and Listening per level
 * - Total XP & Rank are unified across all levels in one account
 * - 100% custom vector SVG emblems (zero emojis)
 */

function makeBadgeSvg(bg1, bg2, innerSvg, isUltimate = false) {
  const uid = `${bg1.replace('#', '')}-${bg2.replace('#', '')}-${isUltimate ? 'u' : 'n'}`;
  const ring = isUltimate
    ? `<rect x="2" y="2" width="44" height="44" rx="14" fill="none" stroke="#fde047" stroke-width="2.2"/>`
    : `<rect x="5" y="5" width="38" height="38" rx="11" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>`;
  return `<svg viewBox="0 0 48 48" width="44" height="44" xmlns="http://www.w3.org/2000/svg" class="ach-svg-badge">
    <defs>
      <linearGradient id="g-${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#g-${uid})"/>
    ${ring}
    ${innerSvg}
  </svg>`;
}

const BADGE_ICONS = {
  flame: makeBadgeSvg('#f97316', '#ef4444', `<path d="M24 11c2 5-3 7-3 12 0 3 2 5 5 5 3 0 5-2.5 5-6 0-4-3-7-7-11zm-5 10c-2 2-3 4.5-3 7a8 8 0 0 0 16 0c0-2-.5-4-1.5-5.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="30" r="2.5" fill="#fde047"/>`),
  bolt: makeBadgeSvg('#f59e0b', '#ea580c', `<polygon points="26 10 15 26 23 26 22 38 33 22 25 22 26 10" fill="#fef08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`),
  trophy: makeBadgeSvg('#eab308', '#ca8a04', `<path d="M16 14h16v6a8 8 0 0 1-16 0v-6z" fill="#fef08a" stroke="#fff" stroke-width="2"/><path d="M16 16h-4a3 3 0 0 0 3 5h1M32 16h4a3 3 0 0 1-3 5h-1M24 28v5M19 35h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`),
  sprout: makeBadgeSvg('#10b981', '#059669', `<path d="M24 35V22" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M24 25c-6 0-10-4-10-10 6 0 10 4 10 10z" fill="#a7f3d0" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M24 22c5 0 9-3.5 9-8.5-5 0-9 3.5-9 8.5z" fill="#fde68a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`),
  book: makeBadgeSvg('#6366f1', '#4f46e5', `<rect x="13" y="13" width="22" height="24" rx="4" fill="#c7d2fe" stroke="#fff" stroke-width="2"/><path d="M18 13v24M22 20h8M22 25h6" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/>`),
  openBook: makeBadgeSvg('#8b5cf6', '#6d28d9', `<path d="M12 16c4 0 8 1.5 12 4 4-2.5 8-4 12-4v17c-4 0-8 1.5-12 4-4-2.5-8-4-12-4V16z" fill="#ddd6fe" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M24 20v17" stroke="#6d28d9" stroke-width="2"/>`),
  crownVocab: makeBadgeSvg('#7c3aed', '#d97706', `<path d="M11 32l3-15 10 7 10-7 3 15H11z" fill="#fef08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="12" r="2.4" fill="#fff"/>`, true),
  pen: makeBadgeSvg('#14b8a6', '#0d9488', `<path d="M16 32l3-9 12-12 6 6-12 12-9 3z" fill="#ccfbf1" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M28 14l6 6" stroke="#0f766e" stroke-width="2"/>`),
  target: makeBadgeSvg('#ec4899', '#db2777', `<circle cx="24" cy="24" r="12" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="24" cy="24" r="7" fill="none" stroke="#fbcfe8" stroke-width="2.4"/><circle cx="24" cy="24" r="3" fill="#fde047"/>`),
  crownGrammar: makeBadgeSvg('#0d9488', '#ca8a04', `<polygon points="24 11 37 18 24 25 11 18" fill="#fef08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M16 22v8c0 2 3.5 4 8 4s8-2 8-4v-8" fill="none" stroke="#fff" stroke-width="2.2"/>`, true),
  page: makeBadgeSvg('#fb923c', '#ea580c', `<rect x="13" y="12" width="22" height="25" rx="3" fill="#ffedd5" stroke="#fff" stroke-width="2"/><path d="M18 18h12M18 23h12M18 28h8" stroke="#c2410c" stroke-width="2.2" stroke-linecap="round"/>`),
  owl: makeBadgeSvg('#7c3aed', '#4c1d95', `<circle cx="24" cy="24" r="11" fill="#ede9fe" stroke="#fff" stroke-width="2"/><circle cx="20" cy="22" r="3" fill="#4c1d95"/><circle cx="28" cy="22" r="3" fill="#4c1d95"/><circle cx="20.8" cy="21.2" r="1" fill="#fff"/><circle cx="28.8" cy="21.2" r="1" fill="#fff"/><polygon points="24 25 21.5 29 26.5 29" fill="#f59e0b"/>`),
  rocket: makeBadgeSvg('#0ea5e9', '#2563eb', `<path d="M24 11c5 3 8 9 8 15l-4 4h-8l-4-4c0-6 3-12 8-15z" fill="#e0f2fe" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="21" r="2.6" fill="#0284c7"/><path d="M21 31l3 6 3-6" fill="#fde047"/>`),
  crownReading: makeBadgeSvg('#ea580c', '#eab308', `<path d="M12 15c4 0 8 1.5 12 4 4-2.5 8-4 12-4v18c-4 0-8 1.5-12 4-4-2.5-8-4-12-4V15z" fill="#fef08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><polygon points="24 10 26 14 30 14 27 17 28 21 24 19 20 21 21 17 18 14 22 14" fill="#fff"/>`, true),
  headphones: makeBadgeSvg('#06b6d4', '#0891b2', `<path d="M13 28v-5a11 11 0 0 1 22 0v5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="11" y="25" width="5" height="9" rx="2.5" fill="#cffafe" stroke="#fff" stroke-width="1.8"/><rect x="32" y="25" width="5" height="9" rx="2.5" fill="#cffafe" stroke="#fff" stroke-width="1.8"/>`),
  wave: makeBadgeSvg('#2563eb', '#4f46e5', `<path d="M12 24h4l3-8 4 16 4-12 3 4h6" fill="none" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  crownListening: makeBadgeSvg('#0284c7', '#eab308', `<path d="M13 28v-5a11 11 0 0 1 22 0v5" fill="none" stroke="#fef08a" stroke-width="2.8" stroke-linecap="round"/><rect x="11" y="25" width="5" height="9" rx="2.5" fill="#fef08a" stroke="#fff" stroke-width="1.8"/><rect x="32" y="25" width="5" height="9" rx="2.5" fill="#fef08a" stroke="#fff" stroke-width="1.8"/><polygon points="24 15 26 20 31 20 27 23 28 28 24 25 20 28 21 23 17 20 22 20" fill="#fff"/>`, true),
  calendar: makeBadgeSvg('#22c55e', '#15803d', `<rect x="12" y="14" width="24" height="22" rx="4" fill="#dcfce7" stroke="#fff" stroke-width="2"/><path d="M12 21h24M18 11v5M30 11v5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M19 28l3.5 3.5L29 25" fill="none" stroke="#15803d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  star: makeBadgeSvg('#f59e0b', '#b45309', `<polygon points="24 10 28 19 37 20 30 26 32 36 24 31 16 36 18 26 11 20 20 19" fill="#fef08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`)
};

const LEVEL_TOTAL_FALLBACKS = {
  beginner: { vocab: 1148, grammar: 12, reading: 30, listening: 40 },
  english: { vocab: 1801, grammar: 12, reading: 31, listening: 60 },
  toefl: { vocab: 1520, grammar: 12, reading: 30, listening: 30 }
};

function getLevelTotals(level) {
  const fb = LEVEL_TOTAL_FALLBACKS[level] || LEVEL_TOTAL_FALLBACKS.beginner;
  const vocab = window.APP_DATA?.[level]?.vocab?.length || fb.vocab;
  const grammar = (window.APP_DATA?.grammar || []).filter(g => g.level === level).length || fb.grammar;
  const reading = (window.APP_DATA?.reading || []).filter(r => r.level === level).length || fb.reading;
  const listening = (window.LISTENING_DATA || []).filter(l => l.level === level).length || fb.listening;
  return { vocab, grammar, reading, listening };
}

function buildLevelAchievements(level) {
  const label = { beginner: 'Beginner', english: 'English', toefl: 'TOEFL' }[level] || level;
  const totals = getLevelTotals(level);

  return [
    // Vocabulary (per level)
    {
      id: `${level}_vocab_10`,
      scope: level,
      category: 'vocab',
      icon: BADGE_ICONS.sprout,
      title: `Pemula Kosakata (${label})`,
      desc: `Pelajari 10 kosakata di level ${label}.`,
      xp: 75,
      target: 10,
      metric: (s) => s.byLevel[level].vocabLearned
    },
    {
      id: `${level}_vocab_100`,
      scope: level,
      category: 'vocab',
      icon: BADGE_ICONS.book,
      title: `Kolektor Kata (${label})`,
      desc: `Pelajari 100 kosakata di level ${label}.`,
      xp: 250,
      target: 100,
      metric: (s) => s.byLevel[level].vocabLearned
    },
    {
      id: `${level}_vocab_300`,
      scope: level,
      category: 'vocab',
      icon: BADGE_ICONS.openBook,
      title: `Kamus Berjalan (${label})`,
      desc: `Pelajari 300 kosakata di level ${label}.`,
      xp: 550,
      target: 300,
      metric: (s) => s.byLevel[level].vocabLearned
    },
    {
      id: `${level}_vocab_all_master`,
      scope: level,
      category: 'vocab',
      ultimate: true,
      icon: BADGE_ICONS.crownVocab,
      title: `Master Semua Vocab (${label})`,
      desc: `Kuasai (Box 5+) seluruh ${totals.vocab} kosakata di level ${label}!`,
      xp: 1500,
      target: totals.vocab,
      metric: (s) => s.byLevel[level].vocabMastered
    },

    // Grammar (per level)
    {
      id: `${level}_grammar_1`,
      scope: level,
      category: 'grammar',
      icon: BADGE_ICONS.pen,
      title: `Awal Grammar (${label})`,
      desc: `Pelajari 1 topik Grammar di level ${label}.`,
      xp: 75,
      target: 1,
      metric: (s) => s.byLevel[level].grammarStudied
    },
    {
      id: `${level}_grammar_perfect`,
      scope: level,
      category: 'grammar',
      icon: BADGE_ICONS.target,
      title: `Grammar 100% (${label})`,
      desc: `Raih nilai sempurna 100% di salah satu kuis Grammar ${label}.`,
      xp: 200,
      target: 1,
      metric: (s) => s.byLevel[level].grammarPerfect
    },
    {
      id: `${level}_grammar_all_master`,
      scope: level,
      category: 'grammar',
      ultimate: true,
      icon: BADGE_ICONS.crownGrammar,
      title: `Master Semua Grammar (${label})`,
      desc: `Kuasai seluruh ${totals.grammar} topik Grammar di level ${label}!`,
      xp: 1000,
      target: totals.grammar,
      metric: (s) => s.byLevel[level].grammarMastered
    },

    // Reading (per level)
    {
      id: `${level}_reading_1`,
      scope: level,
      category: 'reading',
      icon: BADGE_ICONS.page,
      title: `Pembaca Pertama (${label})`,
      desc: `Selesaikan 1 teks Reading beserta kuisnya di level ${label}.`,
      xp: 100,
      target: 1,
      metric: (s) => s.byLevel[level].readingCompleted
    },
    {
      id: `${level}_reading_10`,
      scope: level,
      category: 'reading',
      icon: BADGE_ICONS.owl,
      title: `Kutu Buku (${label})`,
      desc: `Selesaikan 10 teks Reading di level ${label}.`,
      xp: 350,
      target: 10,
      metric: (s) => s.byLevel[level].readingCompleted
    },
    {
      id: `${level}_speed_reader`,
      scope: level,
      category: 'reading',
      icon: BADGE_ICONS.rocket,
      title: `Speed Reader (${label})`,
      desc: `Capai kecepatan membaca minimal 180 WPM di Reading ${label}.`,
      xp: 250,
      target: 180,
      metric: (s) => s.byLevel[level].maxWpm
    },
    {
      id: `${level}_reading_all_master`,
      scope: level,
      category: 'reading',
      ultimate: true,
      icon: BADGE_ICONS.crownReading,
      title: `Master Semua Reading (${label})`,
      desc: `Selesaikan seluruh ${totals.reading} teks Reading di level ${label}!`,
      xp: 1200,
      target: totals.reading,
      metric: (s) => s.byLevel[level].readingCompleted
    },

    // Listening (per level)
    {
      id: `${level}_listening_1`,
      scope: level,
      category: 'listening',
      icon: BADGE_ICONS.headphones,
      title: `Pendengar Pertama (${label})`,
      desc: `Selesaikan 1 video Listening beserta kuisnya di level ${label}.`,
      xp: 100,
      target: 1,
      metric: (s) => s.byLevel[level].listeningCompleted
    },
    {
      id: `${level}_listening_10`,
      scope: level,
      category: 'listening',
      icon: BADGE_ICONS.wave,
      title: `Telinga Tajam (${label})`,
      desc: `Selesaikan 10 video Listening di level ${label}.`,
      xp: 400,
      target: 10,
      metric: (s) => s.byLevel[level].listeningCompleted
    },
    {
      id: `${level}_listening_all_master`,
      scope: level,
      category: 'listening',
      ultimate: true,
      icon: BADGE_ICONS.crownListening,
      title: `Master Semua Listening (${label})`,
      desc: `Selesaikan seluruh ${totals.listening} video Listening di level ${label}!`,
      xp: 1200,
      target: totals.listening,
      metric: (s) => s.byLevel[level].listeningCompleted
    }
  ];
}

const GLOBAL_ACHIEVEMENTS = [
  {
    id: 'streak_1',
    scope: 'global',
    category: 'streak',
    icon: BADGE_ICONS.flame,
    title: 'Langkah Pertama',
    desc: 'Mulai belajar hari pertamamu di English Master.',
    xp: 50,
    target: 1,
    metric: (s) => s.longestStreak
  },
  {
    id: 'streak_7',
    scope: 'global',
    category: 'streak',
    icon: BADGE_ICONS.bolt,
    title: 'Konsisten Seminggu',
    desc: 'Capai streak belajar 7 hari berturut-turut.',
    xp: 200,
    target: 7,
    metric: (s) => s.longestStreak
  },
  {
    id: 'streak_30',
    scope: 'global',
    category: 'streak',
    icon: BADGE_ICONS.trophy,
    title: 'Habit Master',
    desc: 'Pertahankan streak belajar selama 30 hari berturut-turut.',
    xp: 600,
    target: 30,
    metric: (s) => s.longestStreak
  },
  {
    id: 'active_7',
    scope: 'global',
    category: 'consistency',
    icon: BADGE_ICONS.calendar,
    title: 'Pekan Produktif',
    desc: 'Tercatat aktif belajar di 7 hari berbeda pada Heatmap.',
    xp: 150,
    target: 7,
    metric: (s) => s.activeDays
  },
  {
    id: 'active_30',
    scope: 'global',
    category: 'consistency',
    icon: BADGE_ICONS.star,
    title: 'Dedikasi Tinggi',
    desc: 'Tercatat aktif belajar di 30 hari berbeda pada Heatmap.',
    xp: 500,
    target: 30,
    metric: (s) => s.activeDays
  }
];

const USER_RANKS = [
  { name: 'Novice', minXp: 0, color: '#10b981' },
  { name: 'Learner', minXp: 300, color: '#3b82f6' },
  { name: 'Explorer', minXp: 900, color: '#8b5cf6' },
  { name: 'Scholar', minXp: 2000, color: '#6366f1' },
  { name: 'Fluent Seeker', minXp: 4000, color: '#f59e0b' },
  { name: 'Polyglot Rising', minXp: 7500, color: '#ea580c' },
  { name: 'English Master', minXp: 12000, color: '#eab308' }
];

function getRankIconSvg(color) {
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="${color}" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
}

async function evaluateUserStatsAndAchievements(activeLevel = null) {
  const currentLevel = activeLevel || window.APP_STATE?.currentLevel || 'beginner';

  const [allVocab, allGrammar, allReading, allListening, streakCount, longestStreakSetting, activityLog, savedUnlocks] = await Promise.all([
    getAllVocabProgress(),
    getAllGrammarProgress(),
    getAllReadingProgress(),
    typeof getAllListeningProgress === 'function' ? getAllListeningProgress() : Promise.resolve([]),
    getSetting('streak_count', 0),
    getSetting('longest_streak', 0),
    getActivityLog(),
    getSetting('achievement_unlocks', {})
  ]);

  const computeLevelStats = (lv) => {
    const vLv = allVocab.filter(v => v.level === lv);
    const gLv = allGrammar.filter(g => g.level === lv);
    const rLv = allReading.filter(r => r.level === lv);
    const lLv = (allListening || []).filter(l => l.level === lv);
    return {
      vocabLearned: vLv.filter(v => v.status !== 'not_started' || v.seen).length,
      vocabMastered: vLv.filter(v => v.status === 'mastered' || (v.mastery_score || 0) >= 5).length,
      grammarStudied: gLv.filter(g => g.status !== 'not_started' || g.studied).length,
      grammarMastered: gLv.filter(g => g.status === 'mastered').length,
      grammarPerfect: gLv.filter(g => (g.quiz_score || 0) >= 100).length,
      readingCompleted: rLv.filter(r => r.completed).length,
      listeningCompleted: lLv.filter(l => l.completed).length,
      maxWpm: rLv.reduce((m, r) => Math.max(m, r.wpm || 0), 0)
    };
  };

  const byLevel = {
    beginner: computeLevelStats('beginner'),
    english: computeLevelStats('english'),
    toefl: computeLevelStats('toefl')
  };

  const longestStreak = Math.max(streakCount || 0, longestStreakSetting || 0);
  const activeDays = Object.values(activityLog || {}).filter(d => (d.total || 0) > 0).length;

  const stats = {
    streakCount: streakCount || 0,
    longestStreak,
    activeDays,
    byLevel,
    // Account-wide totals
    totalVocabLearned: byLevel.beginner.vocabLearned + byLevel.english.vocabLearned + byLevel.toefl.vocabLearned,
    totalVocabMastered: byLevel.beginner.vocabMastered + byLevel.english.vocabMastered + byLevel.toefl.vocabMastered,
    totalGrammarMastered: byLevel.beginner.grammarMastered + byLevel.english.grammarMastered + byLevel.toefl.grammarMastered,
    totalReadingCompleted: byLevel.beginner.readingCompleted + byLevel.english.readingCompleted + byLevel.toefl.readingCompleted,
    totalListeningCompleted: byLevel.beginner.listeningCompleted + byLevel.english.listeningCompleted + byLevel.toefl.listeningCompleted
  };

  // Evaluate ALL achievements across ALL 3 levels + Global for unified Account XP!
  const allCatalog = [
    ...buildLevelAchievements('beginner'),
    ...buildLevelAchievements('english'),
    ...buildLevelAchievements('toefl'),
    ...GLOBAL_ACHIEVEMENTS
  ];

  const unlocks = { ...(savedUnlocks || {}) };
  let unlocksChanged = false;
  const todayIso = new Date().toISOString();

  const evaluatedAll = allCatalog.map(ach => {
    const rawVal = Math.max(0, ach.metric(stats) || 0);
    const unlocked = rawVal >= ach.target;
    if (unlocked && !unlocks[ach.id]) {
      unlocks[ach.id] = todayIso;
      unlocksChanged = true;
    }
    const pct = ach.target > 0 ? Math.min(100, Math.round((rawVal / ach.target) * 100)) : 0;
    return {
      ...ach,
      current: Math.min(rawVal, ach.target),
      rawCurrent: rawVal,
      pct,
      unlocked,
      unlockedAt: unlocks[ach.id] || null
    };
  });

  if (unlocksChanged) {
    await setSetting('achievement_unlocks', unlocks);
  }

  // Unified Account XP (all levels combined + all unlocked achievements across all levels!)
  const achievementXp = evaluatedAll.filter(a => a.unlocked).reduce((s, a) => s + a.xp, 0);
  const activityXp =
    (stats.totalVocabLearned * 2) +
    (stats.totalVocabMastered * 10) +
    (stats.totalGrammarMastered * 25) +
    (stats.totalReadingCompleted * 30) +
    (stats.totalListeningCompleted * 35);
  const totalXp = achievementXp + activityXp;

  // Visible achievements for the currently selected level (+ Global)
  const visibleAchievements = evaluatedAll.filter(a => a.scope === currentLevel || a.scope === 'global');

  let rankIdx = 0;
  for (let i = 0; i < USER_RANKS.length; i++) {
    if (totalXp >= USER_RANKS[i].minXp) rankIdx = i;
  }
  const currentRank = { ...USER_RANKS[rankIdx], iconSvg: getRankIconSvg(USER_RANKS[rankIdx].color) };
  const nextRank = USER_RANKS[rankIdx + 1]
    ? { ...USER_RANKS[rankIdx + 1], iconSvg: getRankIconSvg(USER_RANKS[rankIdx + 1].color) }
    : null;
  const rankProgressPct = nextRank
    ? Math.min(100, Math.round(((totalXp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) * 100))
    : 100;

  return {
    currentLevel,
    stats,
    activityLog: activityLog || {},
    achievements: visibleAchievements,
    allAchievementsCount: evaluatedAll.length,
    allUnlockedCount: evaluatedAll.filter(a => a.unlocked).length,
    unlockedCount: visibleAchievements.filter(a => a.unlocked).length,
    totalXp,
    currentRank,
    nextRank,
    rankProgressPct
  };
}

window.evaluateUserStatsAndAchievements = evaluateUserStatsAndAchievements;
