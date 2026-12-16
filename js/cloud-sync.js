/**
 * English Master - Hardened Cloud Sync, Profile Sync & Anti-Double Push (Supabase)
 * - Deadlock-free PKCE Auth (never calls DB inside onAuthStateChange lock)
 * - Strict Email Verification enforced both client-side & DB RLS (private.is_verified_user)
 * - Full Cross-Device Sync: Avatar & Cover (user-media bucket), Profile (user_profiles table),
 *   and smart merge of Vocab, Grammar, Reading, Listening, Heatmap, Achievements & Streak
 * - Anti-Double Push: Installed PWA App automatically supersedes browser push on the same device
 */

const SUPABASE_URL = 'https://tcynahxscnpxomrbvdzf.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KFI-kc9jj3r_4a5bnNpaSA_Io3G12iC';
const VAPID_PUBLIC_KEY = 'BI3yF06MmZDJiNp1EGqHbIw_W0bSSrhRwkP01TPYlA7OQoWqMkoXcbsYUadjVE2LvHdcGtqejmq4X3_b6Wx4ifo';
const SUPABASE_CDN_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';

function _withTimeout(promise, ms, fallbackValue = null) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(fallbackValue), ms);
    })
  ]).finally(() => clearTimeout(timer));
}

function _isVerifiedSessionUser(user) {
  if (!user) return false;
  // OAuth providers (Google) or confirmed email accounts always have email_confirmed_at / confirmed_at
  return Boolean(user.email_confirmed_at || user.confirmed_at || user.app_metadata?.provider === 'google');
}

function _validateStrongPassword(pw) {
  if (!pw || pw.length < 8) return 'Kata sandi minimal 8 karakter.';
  if (!/[a-z]/.test(pw)) return 'Kata sandi wajib mengandung minimal 1 huruf kecil (a-z).';
  if (!/[A-Z]/.test(pw)) return 'Kata sandi wajib mengandung minimal 1 huruf besar (A-Z).';
  if (!/[0-9]/.test(pw)) return 'Kata sandi wajib mengandung minimal 1 angka (0-9).';
  return null;
}

function _dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

const CloudSync = {
  client: null,
  user: null,
  _sdkPromise: null,
  _initPromise: null,
  _syncTimer: null,
  _isSyncing: false,
  _initialSyncDone: false,
  lastSyncAt: null,

  getDeviceId() {
    const key = 'em_device_id';
    let id = localStorage.getItem(key);
    if (!id) {
      id = 'dev_' + (crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2)));
      localStorage.setItem(key, id);
    }
    return id;
  },

  isStandaloneApp() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  },

  _loadSdk() {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      return Promise.resolve(window.supabase);
    }
    if (this._sdkPromise) return this._sdkPromise;

    this._sdkPromise = _withTimeout(
      new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = SUPABASE_CDN_URL;
        script.async = true;
        script.onload = () => resolve(window.supabase || null);
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      }),
      6000,
      null
    );
    return this._sdkPromise;
  },

  async init() {
    if (this.client) return this.client;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const sdk = await this._loadSdk();
      if (!sdk || typeof sdk.createClient !== 'function') {
        this._initPromise = null;
        return null;
      }

      this.client = sdk.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce'
        }
      });

      try {
        // Detect if returning from email verification or OAuth callback
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
        const hasAuthCallback = Boolean(
          urlParams.get('code') ||
          hashParams.get('access_token') ||
          urlParams.get('type') === 'signup' ||
          hashParams.get('type') === 'signup'
        );

        const sessionRes = await _withTimeout(this.client.auth.getSession(), 5000, { data: { session: null } });
        const rawUser = sessionRes?.data?.session?.user || null;

        if (rawUser && !_isVerifiedSessionUser(rawUser)) {
          // Strict enforcement: reject unverified sessions
          await this.client.auth.signOut().catch(() => {});
          this.user = null;
        } else {
          this.user = rawUser;
        }

        if (hasAuthCallback && this.user) {
          // Clean sensitive auth tokens/codes from browser URL bar
          try {
            const cleanUrl = window.location.origin + window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);
          } catch (e) {}
          if (typeof showToast === 'function') {
            showToast('Email terverifikasi! Menyinkronkan data Cloud kamu...', 'success', 4000);
          }
        }

        this.lastSyncAt = await getSetting('cloud_last_sync', null);

        // CRITICAL: onAuthStateChange callback MUST be synchronous!
        // Never await Supabase DB queries directly inside onAuthStateChange (causes v2 Web Lock deadlock).
        this.client.auth.onAuthStateChange((event, session) => {
          const nextUser = session?.user || null;
          if (nextUser && !_isVerifiedSessionUser(nextUser)) {
            this.user = null;
            return;
          }
          this.user = nextUser;

          if (event === 'SIGNED_IN' && this.user) {
            // Defer async sync outside the auth lock to prevent deadlocks
            setTimeout(() => {
              this._onSignedInDeferred(this.user).catch((e) => console.warn('Deferred sync error:', e));
            }, 50);
          } else if (event === 'SIGNED_OUT') {
            this._initialSyncDone = false;
            setTimeout(() => this._refreshAllVisibleUI(), 0);
          }
        });

        // If already signed in on page load, do a silent background sync once (non-blocking!)
        if (this.user && !this._initialSyncDone) {
          this._initialSyncDone = true;
          setTimeout(() => {
            this.smartSync({ silent: true })
              .then((changed) => {
                if (changed) this._refreshAllVisibleUI();
              })
              .catch(() => {});
            if (this.isStandaloneApp()) {
              this._enforceAntiDoubleForApp().catch(() => {});
            }
          }, 150);
        }
      } catch (e) {
        console.warn('CloudSync init warning:', e);
      }

      return this.client;
    })();

    return this._initPromise;
  },

  async _onSignedInDeferred(user) {
    if (!user) return;
    await this._handleAccountSwitchIfNeeded(user.id);
    await this._hydrateProfileFromOAuth(user);
    await this.smartSync({ silent: true });
    if (this.isStandaloneApp()) {
      this._enforceAntiDoubleForApp().catch(() => {});
    }
    this._refreshAllVisibleUI();
  },

  async _handleAccountSwitchIfNeeded(newUserId) {
    try {
      const prevUserId = localStorage.getItem('em_last_user_id');
      if (prevUserId && prevUserId !== newUserId) {
        // Different account signed in on this browser: clear previous user's local data first
        await dbClear(STORES.VOCAB_PROGRESS);
        await dbClear(STORES.GRAMMAR_PROGRESS);
        await dbClear(STORES.READING_PROGRESS);
        await dbClear(STORES.SETTINGS);
      }
      localStorage.setItem('em_last_user_id', newUserId);
    } catch (e) {}
  },

  _refreshAllVisibleUI() {
    try {
      if (typeof hydrateSidebarProfile === 'function') hydrateSidebarProfile();
      if (typeof renderCloudSyncSettings === 'function') renderCloudSyncSettings();
      if (typeof renderPushNotificationSettings === 'function') renderPushNotificationSettings();
      if (typeof renderAppStats === 'function') renderAppStats();
      if (typeof renderProfile === 'function') renderProfile({ skipCloudInit: true });
      if (typeof renderHome === 'function') renderHome();
    } catch (e) {}
  },

  async _hydrateProfileFromOAuth(user) {
    try {
      const meta = user?.user_metadata || {};
      const existing = await getSetting('user_profile');
      const isDefaultName = !existing || !existing.name || existing.name === 'Pelajar English Master';
      const updates = {};
      if (isDefaultName && (meta.full_name || meta.name)) {
        updates.name = meta.full_name || meta.name;
      }
      if ((!existing || !existing.avatar) && (meta.avatar_url || meta.picture)) {
        updates.avatar = meta.avatar_url || meta.picture;
      }
      if (Object.keys(updates).length > 0) {
        await setSetting('user_profile', { ...(existing || {}), ...updates });
      }
    } catch (e) {}
  },

  // ─── Authentication ────────────────────────────────────────────────────────
  async signInWithGoogle() {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');
    const redirectUrl = window.location.origin + window.location.pathname;
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: { access_type: 'offline', prompt: 'select_account' }
      }
    });
    if (error) throw error;
    return data;
  },

  async signUp(email, password) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      throw new Error('Format email tidak valid.');
    }
    const pwErr = _validateStrongPassword(password);
    if (pwErr) throw new Error(pwErr);

    const redirectUrl = window.location.origin + (typeof getAppBase === 'function' ? getAppBase() : '/') + 'profile.html';
    const { data, error } = await sb.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: redirectUrl }
    });
    if (error) throw error;
    // Supabase returns empty identities array if email is already registered (anti-enumeration)
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('Email ini sudah terdaftar. Silakan langsung Masuk atau klik Lupa Kata Sandi.');
    }
    return data;
  },

  async resendVerification(email) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud.');
    const redirectUrl = window.location.origin + (typeof getAppBase === 'function' ? getAppBase() : '/') + 'profile.html';
    const { error } = await sb.auth.resend({
      type: 'signup',
      email: String(email || '').trim().toLowerCase(),
      options: { emailRedirectTo: redirectUrl }
    });
    if (error) throw error;
    return true;
  },

  async sendPasswordReset(email) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud.');
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      throw new Error('Masukkan alamat email terlebih dahulu.');
    }
    const redirectUrl = window.location.origin + (typeof getAppBase === 'function' ? getAppBase() : '/') + 'settings.html';
    const { error } = await sb.auth.resetPasswordForEmail(cleanEmail, { redirectTo: redirectUrl });
    if (error) throw error;
    return true;
  },

  async signIn(email, password) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');
    const { data, error } = await sb.auth.signInWithPassword({
      email: String(email || '').trim().toLowerCase(),
      password
    });
    if (error) throw error;

    if (!_isVerifiedSessionUser(data.user)) {
      await sb.auth.signOut().catch(() => {});
      throw new Error('Email not confirmed');
    }

    this.user = data.user;
    this._initialSyncDone = true;
    await this._handleAccountSwitchIfNeeded(this.user.id);
    await this.smartSync({ silent: true });
    this._refreshAllVisibleUI();
    return data;
  },

  async signOut() {
    const sb = await this.init();
    if (!sb) return;
    await sb.auth.signOut();
    this.user = null;
    this._initialSyncDone = false;
  },

  // ─── Profile Media Upload (user-media Storage bucket) ──────────────────────
  async uploadProfileImage(kind, dataUrl) {
    if (!dataUrl || !String(dataUrl).startsWith('data:image/')) return dataUrl;
    const sb = await this.init();
    if (!sb || !this.user || !navigator.onLine) return dataUrl;

    try {
      const blob = _dataUrlToBlob(dataUrl);
      const ext = blob.type === 'image/webp' ? 'webp' : (blob.type === 'image/png' ? 'png' : 'jpg');
      const filePath = `${this.user.id}/${kind}.${ext}`;
      const { error } = await sb.storage
        .from('user-media')
        .upload(filePath, blob, {
          contentType: blob.type,
          upsert: true,
          cacheControl: '3600'
        });

      if (error) {
        console.warn('user-media upload fallback to base64:', error.message);
        return dataUrl;
      }

      const { data: pub } = sb.storage.from('user-media').getPublicUrl(filePath);
      if (pub?.publicUrl) {
        return `${pub.publicUrl}?v=${Date.now()}`;
      }
      return dataUrl;
    } catch (e) {
      return dataUrl;
    }
  },

  async pushProfileToCloud(profileObj) {
    const sb = await this.init();
    if (!sb || !this.user || !navigator.onLine) return false;
    try {
      const p = profileObj || (await getSetting('user_profile')) || {};
      let avatarUrl = p.avatar || null;
      let coverUrl = p.cover || null;

      // Migrate base64 images to Supabase Storage user-media bucket automatically
      if (avatarUrl && avatarUrl.startsWith('data:image/')) {
        const uploaded = await this.uploadProfileImage('avatar', avatarUrl);
        if (uploaded !== avatarUrl) {
          avatarUrl = uploaded;
          p.avatar = uploaded;
          await setSetting('user_profile', p);
        }
      }
      if (coverUrl && coverUrl.startsWith('data:image/')) {
        const uploaded = await this.uploadProfileImage('cover', coverUrl);
        if (uploaded !== coverUrl) {
          coverUrl = uploaded;
          p.cover = uploaded;
          await setSetting('user_profile', p);
        }
      }

      const allowedStyles = ['default', 'cyan', 'violet', 'gold', 'emerald', 'rose'];
      const payload = {
        user_id: this.user.id,
        display_name: String(p.name || 'Pelajar English Master').trim().slice(0, 80) || 'Pelajar English Master',
        headline: String(p.headline || '').slice(0, 160),
        bio: String(p.bio || '').slice(0, 500),
        bio_style: allowedStyles.includes(p.bioStyle) ? p.bioStyle : 'default',
        avatar_url: avatarUrl,
        cover_url: coverUrl
      };

      const { error } = await sb.from('user_profiles').upsert(payload, { onConflict: 'user_id' });
      if (error) throw error;
      return true;
    } catch (err) {
      console.warn('pushProfileToCloud error:', err);
      return false;
    }
  },

  // ─── Progress & Settings Sync ──────────────────────────────────────────────
  scheduleAutoSync() {
    if (!this.user || !navigator.onLine) return;
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(() => {
      this.pushToCloud({ silent: true }).catch(() => {});
    }, 2500);
  },

  async pushToCloud({ silent = false } = {}) {
    const sb = await this.init();
    if (!sb || !this.user || this._isSyncing) return false;
    this._isSyncing = true;

    try {
      // 1. Push normalized profile first (also migrates any base64 avatar/cover to user-media CDN)
      const localProfile = await getSetting('user_profile');
      if (localProfile) {
        await this.pushProfileToCloud(localProfile);
      }

      // 2. Push learning progress + lightweight settings
      const [vocabProgress, grammarProgress, readingProgress, settings, streakCount, activityLog] = await Promise.all([
        getAllVocabProgress(),
        getAllGrammarProgress(),
        getAllReadingProgress(),
        dbGetAll(STORES.SETTINGS),
        getSetting('streak_count', 0),
        getActivityLog()
      ]);

      // Exclude huge audio_dict_meta & redundant cloud_last_sync; keep user_profile lightweight (URLs)
      const cleanSettings = (settings || []).filter(
        (s) => s.key !== 'audio_dict_meta' && s.key !== 'cloud_last_sync'
      );

      const activeDates = Object.entries(activityLog || {})
        .filter(([, v]) => (v?.total || 0) > 0)
        .map(([d]) => d)
        .sort();
      const lastActiveDate = activeDates.length > 0 ? activeDates[activeDates.length - 1] : null;

      const nowIso = new Date().toISOString();
      const { error } = await sb.from('user_sync_state').upsert({
        user_id: this.user.id,
        vocab_progress: vocabProgress || [],
        grammar_progress: grammarProgress || [],
        reading_progress: readingProgress || [],
        settings: cleanSettings,
        last_active_date: lastActiveDate,
        streak_count: Math.max(0, Number(streakCount) || 0),
        updated_at: nowIso
      }, { onConflict: 'user_id' });

      if (error) throw error;

      this.lastSyncAt = nowIso;
      await setSetting('cloud_last_sync', nowIso);
      if (!silent && typeof showToast === 'function') {
        showToast('Profil & progres berhasil disimpan ke Cloud!', 'success');
      }
      return true;
    } catch (err) {
      console.warn('pushToCloud error:', err);
      if (!silent && typeof showToast === 'function') {
        showToast('Gagal sinkronisasi ke Cloud: ' + (err.message || err), 'error');
      }
      return false;
    } finally {
      this._isSyncing = false;
    }
  },

  async _applyProfileFromCloudRow(cloudProfileRow) {
    if (!cloudProfileRow) return false;
    const localProf = (await getSetting('user_profile')) || {};
    const mergedProfile = {
      ...localProf,
      name: cloudProfileRow.display_name || localProf.name || 'Pelajar English Master',
      headline: cloudProfileRow.headline ?? localProf.headline ?? 'Membangun kebiasaan belajar Bahasa Inggris setiap hari',
      bio: cloudProfileRow.bio ?? localProf.bio ?? 'Fokus meningkatkan kosakata, grammar, reading, dan listening secara konsisten.',
      bioStyle: cloudProfileRow.bio_style || localProf.bioStyle || 'default',
      avatar: cloudProfileRow.avatar_url || localProf.avatar || null,
      cover: cloudProfileRow.cover_url || localProf.cover || null
    };
    await setSetting('user_profile', mergedProfile);
    return true;
  },

  async _applySettingsSideEffects() {
    try {
      const theme = await getSetting('theme');
      if (theme) {
        localStorage.setItem('english-master_theme', JSON.stringify(theme));
        if (typeof setTheme === 'function') setTheme(theme);
      }
      const lvl = await getSetting('currentLevel');
      if (lvl && window.APP_STATE) {
        window.APP_STATE.currentLevel = lvl;
      }
    } catch (e) {}
  },

  async pullFromCloud({ silent = false } = {}) {
    const sb = await this.init();
    if (!sb || !this.user) return false;

    try {
      const [syncRes, profRes] = await Promise.all([
        sb.from('user_sync_state').select('*').eq('user_id', this.user.id).maybeSingle(),
        sb.from('user_profiles').select('*').eq('user_id', this.user.id).maybeSingle()
      ]);

      if (syncRes.error) throw syncRes.error;
      const data = syncRes.data;
      const cloudProfile = profRes.data;

      if (!data && !cloudProfile) {
        if (!silent && typeof showToast === 'function') {
          showToast('Belum ada data di Cloud. Mengunggah data lokal...', 'info');
        }
        return await this.pushToCloud({ silent });
      }

      if (data) {
        if (Array.isArray(data.vocab_progress)) {
          await dbClear(STORES.VOCAB_PROGRESS);
          if (data.vocab_progress.length > 0) await dbPutAll(STORES.VOCAB_PROGRESS, data.vocab_progress);
        }
        if (Array.isArray(data.grammar_progress)) {
          await dbClear(STORES.GRAMMAR_PROGRESS);
          if (data.grammar_progress.length > 0) await dbPutAll(STORES.GRAMMAR_PROGRESS, data.grammar_progress);
        }
        if (Array.isArray(data.reading_progress)) {
          await dbClear(STORES.READING_PROGRESS);
          if (data.reading_progress.length > 0) await dbPutAll(STORES.READING_PROGRESS, data.reading_progress);
        }
        if (Array.isArray(data.settings) && data.settings.length > 0) {
          await dbPutAll(STORES.SETTINGS, data.settings);
        }
      }

      // Dedicated user_profiles table is authoritative for PP, BG, Name, Headline, Bio
      if (cloudProfile) {
        await this._applyProfileFromCloudRow(cloudProfile);
      }

      await this._applySettingsSideEffects();

      this.lastSyncAt = (data?.updated_at || cloudProfile?.updated_at || new Date().toISOString());
      await setSetting('cloud_last_sync', this.lastSyncAt);

      this._refreshAllVisibleUI();

      if (!silent && typeof showToast === 'function') {
        showToast('Profil & progres berhasil dipulihkan dari Cloud!', 'success');
      }
      return true;
    } catch (err) {
      console.warn('pullFromCloud error:', err);
      if (!silent && typeof showToast === 'function') {
        showToast('Gagal mengambil data dari Cloud: ' + (err.message || err), 'error');
      }
      return false;
    }
  },

  async smartSync({ silent = true } = {}) {
    const sb = await this.init();
    if (!sb || !this.user || this._isSyncing) return false;

    try {
      const [syncRes, profRes] = await Promise.all([
        sb.from('user_sync_state').select('*').eq('user_id', this.user.id).maybeSingle(),
        sb.from('user_profiles').select('*').eq('user_id', this.user.id).maybeSingle()
      ]);

      const cloudSync = syncRes.data;
      const cloudProfile = profRes.data;

      // Brand-new cloud account -> push everything local up to Cloud
      if (!cloudSync && !cloudProfile) {
        await this.pushToCloud({ silent });
        return true;
      }

      // 1. Merge Vocab Progress (keep higher mastery / newer review)
      const localVocab = await getAllVocabProgress();
      const vocabMap = new Map();
      for (const item of (cloudSync?.vocab_progress || [])) {
        if (item?.word_id) vocabMap.set(item.word_id, item);
      }
      let localHadNewer = false;
      for (const item of localVocab) {
        if (!item?.word_id) continue;
        const existing = vocabMap.get(item.word_id);
        if (!existing) {
          vocabMap.set(item.word_id, item);
          localHadNewer = true;
        } else {
          const scoreA = item.mastery_score || 0;
          const scoreB = existing.mastery_score || 0;
          const timeA = new Date(item.last_review || 0).getTime();
          const timeB = new Date(existing.last_review || 0).getTime();
          if (scoreA > scoreB || (scoreA === scoreB && timeA > timeB)) {
            vocabMap.set(item.word_id, item);
            localHadNewer = true;
          }
        }
      }
      const mergedVocab = Array.from(vocabMap.values());
      await dbClear(STORES.VOCAB_PROGRESS);
      if (mergedVocab.length > 0) await dbPutAll(STORES.VOCAB_PROGRESS, mergedVocab);

      // 2. Merge Grammar Progress
      const localGrammar = await getAllGrammarProgress();
      const grammarMap = new Map();
      for (const item of (cloudSync?.grammar_progress || [])) {
        if (item?.grammar_id) grammarMap.set(item.grammar_id, item);
      }
      for (const item of localGrammar) {
        if (!item?.grammar_id) continue;
        const existing = grammarMap.get(item.grammar_id);
        if (!existing || (item.quiz_score || 0) > (existing.quiz_score || 0)) {
          grammarMap.set(item.grammar_id, item);
          localHadNewer = true;
        }
      }
      const mergedGrammar = Array.from(grammarMap.values());
      await dbClear(STORES.GRAMMAR_PROGRESS);
      if (mergedGrammar.length > 0) await dbPutAll(STORES.GRAMMAR_PROGRESS, mergedGrammar);

      // 3. Merge Reading Progress
      const localReading = await getAllReadingProgress();
      const readingMap = new Map();
      for (const item of (cloudSync?.reading_progress || [])) {
        if (item?.reading_id) readingMap.set(item.reading_id, item);
      }
      for (const item of localReading) {
        if (!item?.reading_id) continue;
        const existing = readingMap.get(item.reading_id);
        if (!existing || (item.completed && !existing.completed) || (item.score || 0) > (existing.score || 0)) {
          readingMap.set(item.reading_id, item);
          localHadNewer = true;
        }
      }
      const mergedReading = Array.from(readingMap.values());
      await dbClear(STORES.READING_PROGRESS);
      if (mergedReading.length > 0) await dbPutAll(STORES.READING_PROGRESS, mergedReading);

      // 4. Merge Settings (Cloud base + union of activity_log, listening_progress, achievement_unlocks, max streak)
      const localSettingsList = await dbGetAll(STORES.SETTINGS);
      const localSettingsMap = new Map((localSettingsList || []).map((s) => [s.key, s.value]));
      const cloudSettingsMap = new Map((cloudSync?.settings || []).map((s) => [s.key, s.value]));

      const mergedSettingsMap = new Map(localSettingsMap);
      for (const [k, v] of cloudSettingsMap.entries()) {
        if (k === 'activity_log' && typeof v === 'object' && v) {
          const loc = localSettingsMap.get('activity_log') || {};
          const combined = { ...v };
          for (const [dateKey, entry] of Object.entries(loc)) {
            if (!combined[dateKey]) {
              combined[dateKey] = entry;
              localHadNewer = true;
            } else {
              const c = combined[dateKey];
              combined[dateKey] = {
                vocab: Math.max(c.vocab || 0, entry.vocab || 0),
                grammar: Math.max(c.grammar || 0, entry.grammar || 0),
                reading: Math.max(c.reading || 0, entry.reading || 0),
                listening: Math.max(c.listening || 0, entry.listening || 0),
                total: Math.max(c.total || 0, entry.total || 0)
              };
            }
          }
          mergedSettingsMap.set(k, combined);
        } else if (k === 'listening_progress_map' && typeof v === 'object' && v) {
          const loc = localSettingsMap.get('listening_progress_map') || {};
          const combined = { ...v };
          for (const [vid, rec] of Object.entries(loc)) {
            if (!combined[vid] || (rec?.completed && !combined[vid]?.completed) || (rec?.score || 0) > (combined[vid]?.score || 0)) {
              combined[vid] = rec;
              localHadNewer = true;
            }
          }
          mergedSettingsMap.set(k, combined);
        } else if (k === 'achievement_unlocks' && typeof v === 'object' && v) {
          const loc = localSettingsMap.get('achievement_unlocks') || {};
          mergedSettingsMap.set(k, { ...loc, ...v });
        } else if (k === 'streak_count' || k === 'longest_streak') {
          mergedSettingsMap.set(k, Math.max(Number(v) || 0, Number(localSettingsMap.get(k)) || 0));
        } else if (k !== 'audio_dict_meta' && k !== 'cloud_last_sync') {
          // Cloud wins for profile/theme/level/preferences
          mergedSettingsMap.set(k, v);
        }
      }

      const mergedSettingsArr = Array.from(mergedSettingsMap.entries()).map(([key, value]) => ({ key, value }));
      if (mergedSettingsArr.length > 0) {
        await dbPutAll(STORES.SETTINGS, mergedSettingsArr);
      }

      // 5. Authoritative Profile from public.user_profiles (PP, BG, Nama, Headline, Bio, BioStyle)
      if (cloudProfile) {
        await this._applyProfileFromCloudRow(cloudProfile);
      }

      await this._applySettingsSideEffects();

      this.lastSyncAt = cloudSync?.updated_at || cloudProfile?.updated_at || new Date().toISOString();
      await setSetting('cloud_last_sync', this.lastSyncAt);

      // Push back only if local device had new progress not yet in cloud
      if (localHadNewer) {
        await this.pushToCloud({ silent: true });
      }
      return true;
    } catch (err) {
      console.warn('smartSync error:', err);
      return false;
    }
  },

  async resetCloudData() {
    const sb = await this.init();
    if (!sb || !this.user) return false;
    try {
      clearTimeout(this._syncTimer);
      const uid = this.user.id;

      // 1. Delete cloud sync progress & cloud profile rows
      await Promise.all([
        sb.from('user_sync_state').delete().eq('user_id', uid),
        sb.from('user_profiles').delete().eq('user_id', uid)
      ]);

      // 2. Remove uploaded avatar & cover files from user-media bucket
      try {
        const { data: files } = await sb.storage.from('user-media').list(uid);
        if (Array.isArray(files) && files.length > 0) {
          const paths = files.map((f) => `${uid}/${f.name}`);
          await sb.storage.from('user-media').remove(paths);
        }
      } catch (e) {}

      this.lastSyncAt = null;
      return true;
    } catch (err) {
      console.warn('resetCloudData error:', err);
      return false;
    }
  },

  // ─── Push Notification (Anti-Double App vs Browser) ────────────────────────
  _urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  },

  async _enforceAntiDoubleForApp() {
    const sb = await this.init();
    if (!sb || !this.user) return;
    const deviceId = this.getDeviceId();
    await sb
      .from('push_subscriptions')
      .update({ enabled: false, updated_at: new Date().toISOString() })
      .eq('user_id', this.user.id)
      .eq('device_id', deviceId)
      .eq('is_standalone', false);
  },

  async getPushStatus() {
    const supported = ('Notification' in window) && ('serviceWorker' in navigator) && ('PushManager' in window);
    const permission = supported ? Notification.permission : 'unsupported';
    const isApp = this.isStandaloneApp();
    const localPref = (await getSetting('push_reminder_pref', { enabled: false, hour: 20 })) || { enabled: false, hour: 20 };

    let hasActiveSub = false;
    if (supported) {
      try {
        const reg = await _withTimeout(navigator.serviceWorker.ready, 2500, null);
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          hasActiveSub = Boolean(sub);
        }
      } catch (e) {}
    }
    return { supported, permission, isApp, hasActiveSub, enabled: localPref.enabled && hasActiveSub, hour: localPref.hour ?? 20 };
  },

  async enablePushNotifications(reminderHour = 20) {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('Browser ini belum mendukung Web Push Notification.');
    }

    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      throw new Error('Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser.');
    }

    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this._urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
    }

    const subJson = sub.toJSON();
    const isApp = this.isStandaloneApp();
    const deviceId = this.getDeviceId();
    const tzOffset = Math.round(-new Date().getTimezoneOffset() / 60);

    await setSetting('push_reminder_pref', { enabled: true, hour: Number(reminderHour) });

    const sb = await this.init();
    if (sb && this.user && subJson?.endpoint && subJson?.keys) {
      if (!isApp) {
        const { data: appSub } = await sb
          .from('push_subscriptions')
          .select('id')
          .eq('user_id', this.user.id)
          .eq('device_id', deviceId)
          .eq('is_standalone', true)
          .eq('enabled', true)
          .maybeSingle();

        if (appSub) {
          return { skippedBecauseAppInstalled: true };
        }
      } else {
        await this._enforceAntiDoubleForApp();
      }

      const { error } = await sb.from('push_subscriptions').upsert({
        user_id: this.user.id,
        device_id: deviceId,
        endpoint: subJson.endpoint,
        p256dh: subJson.keys.p256dh,
        auth_key: subJson.keys.auth,
        is_standalone: isApp,
        enabled: true,
        reminder_hour: Number(reminderHour),
        timezone_offset: tzOffset,
        updated_at: new Date().toISOString()
      }, { onConflict: 'endpoint' });

      if (error) throw error;
    }

    return { ok: true, isApp };
  },

  async disablePushNotifications() {
    await setSetting('push_reminder_pref', { enabled: false, hour: (await getSetting('push_reminder_pref', { hour: 20 }))?.hour ?? 20 });

    if ('serviceWorker' in navigator) {
      try {
        const reg = await _withTimeout(navigator.serviceWorker.ready, 2500, null);
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe();
          const sb = await this.init();
          if (sb && this.user) {
            await sb.from('push_subscriptions').update({ enabled: false }).eq('endpoint', endpoint);
          }
        }
      } catch (e) {}
    }
    return true;
  },

  async updateReminderHour(hour) {
    const pref = (await getSetting('push_reminder_pref', { enabled: false, hour: 20 })) || {};
    await setSetting('push_reminder_pref', { ...pref, hour: Number(hour) });

    const sb = await this.init();
    if (sb && this.user) {
      await sb
        .from('push_subscriptions')
        .update({ reminder_hour: Number(hour), updated_at: new Date().toISOString() })
        .eq('user_id', this.user.id)
        .eq('device_id', this.getDeviceId());
    }
  },

  async sendTestNotification() {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      throw new Error('Aktifkan notifikasi terlebih dahulu.');
    }
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('English Master — Pengingat Belajar', {
      body: 'Notifikasi aktif! Kamu akan diingatkan tepat waktu (1 notif per perangkat, anti-dobel).',
      icon: './assets/icons/icon-192.png',
      badge: './assets/icons/icon-96.png',
      tag: 'english-master-daily-reminder',
      renotify: false,
      data: { url: './index.html' }
    });
  }
};

window.CloudSync = CloudSync;

// ─── Shared Auth UI (Reusable in Profile Modal & Settings Top Card) ──────────
const GOOGLE_LOGO_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/><path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"/><path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

function buildCloudAuthPanelHtml(prefix = 'auth') {
  const user = CloudSync.user;
  if (user) {
    const lastSync = CloudSync.lastSyncAt
      ? new Date(CloudSync.lastSyncAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Baru saja';

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--text)">${user.email}</strong>
            <span class="badge badge-teal" style="font-size:10.5px">Email Terverifikasi</span>
          </div>
          <div class="text-xs text-muted" style="margin-top:4px">Sinkronisasi terakhir: ${lastSync}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="cloudUI_signOut('${prefix}')">Keluar</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="cloudUI_pushNow('${prefix}')">Simpan ke Cloud</button>
        <button type="button" class="btn btn-secondary btn-sm" style="flex:1" onclick="cloudUI_pullNow('${prefix}')">Tarik dari Cloud</button>
      </div>
    `;
  }

  return `
    <p class="text-soft text-sm" style="line-height:1.55;margin-bottom:14px">
      Masuk untuk menyinkronkan foto profil, cover, bio, heatmap, achievements, dan seluruh progres belajar lintas perangkat.
    </p>

    <button type="button" class="btn-google" onclick="cloudUI_googleSignIn('${prefix}')">
      ${GOOGLE_LOGO_SVG}
      <span>Lanjutkan dengan Google</span>
    </button>

    <div class="auth-divider"><span>atau dengan Email (Wajib Verifikasi)</span></div>

    <div class="profile-form">
      <input type="email" id="${prefix}-email" class="profile-input" placeholder="Email aktif (contoh: nama@gmail.com)" autocomplete="email">
      <input type="password" id="${prefix}-password" class="profile-input" placeholder="Kata sandi (min 8 karakter: Huruf Besar, kecil & angka)" autocomplete="current-password">
      <div id="${prefix}-msg" class="text-xs" style="min-height:16px;line-height:1.45"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="cloudUI_signIn('${prefix}')">Masuk</button>
        <button type="button" class="btn btn-secondary btn-sm" style="flex:1" onclick="cloudUI_signUp('${prefix}')">Daftar Akun Baru</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:2px">
        <button type="button" class="btn btn-ghost btn-sm" style="font-size:12px;padding:4px 8px" onclick="cloudUI_forgotPassword('${prefix}')">Lupa kata sandi?</button>
        <button type="button" class="btn btn-ghost btn-sm" id="${prefix}-resend" style="display:none;font-size:12px;padding:4px 8px;color:var(--primary)" onclick="cloudUI_resend('${prefix}')">Kirim Ulang Verifikasi</button>
      </div>
    </div>
  `;
}

async function cloudUI_googleSignIn(prefix) {
  const msgEl = document.getElementById(`${prefix}-msg`);
  try {
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Mengarahkan ke Google Sign-In...'; }
    await CloudSync.signInWithGoogle();
  } catch (err) {
    const raw = (err?.message || '').toLowerCase();
    const friendly = raw.includes('provider is not enabled') || raw.includes('unsupported provider')
      ? 'Login Google perlu diaktifkan dulu di Supabase Dashboard (Authentication → Providers → Google) + Client ID Google Cloud. Sementara ini kamu bisa masuk pakai Email di bawah.'
      : (err?.message || 'Gagal masuk dengan Google.');
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = friendly; }
    if (typeof showToast === 'function') showToast(friendly, 'warning', 5000);
  }
}

async function cloudUI_signUp(prefix) {
  const email = (document.getElementById(`${prefix}-email`)?.value || '').trim();
  const password = document.getElementById(`${prefix}-password`)?.value || '';
  const msgEl = document.getElementById(`${prefix}-msg`);
  const pwErr = _validateStrongPassword(password);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = 'Masukkan alamat email aktif yang valid.'; }
    return;
  }
  if (pwErr) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = pwErr; }
    return;
  }
  try {
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Mendaftarkan akun & mengirim email verifikasi...'; }
    await CloudSync.signUp(email, password);
    if (msgEl) {
      msgEl.style.color = 'var(--green)';
      msgEl.textContent = 'Pendaftaran berhasil! Cek Inbox / Spam email kamu dan klik link verifikasi sebelum masuk.';
    }
    const resendBtn = document.getElementById(`${prefix}-resend`);
    if (resendBtn) resendBtn.style.display = 'inline-flex';
    if (typeof showToast === 'function') showToast('Cek email kamu untuk verifikasi akun!', 'success');
  } catch (err) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = err.message || 'Gagal mendaftar.'; }
  }
}

async function cloudUI_signIn(prefix) {
  const email = (document.getElementById(`${prefix}-email`)?.value || '').trim();
  const password = document.getElementById(`${prefix}-password`)?.value || '';
  const msgEl = document.getElementById(`${prefix}-msg`);
  if (!email || !password) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = 'Isi email dan kata sandi terlebih dahulu.'; }
    return;
  }
  try {
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Memeriksa akun & menyinkronkan profil + progres...'; }
    await CloudSync.signIn(email, password);
    if (typeof showToast === 'function') showToast('Berhasil masuk & seluruh data tersinkronisasi!', 'success');
    if (typeof closeModal === 'function') closeModal('cloud-auth-modal');
  } catch (err) {
    const raw = (err.message || '').toLowerCase();
    if (raw.includes('email not confirmed')) {
      if (msgEl) { msgEl.style.color = 'var(--accent)'; msgEl.textContent = 'Email belum diverifikasi. Klik link verifikasi di email kamu terlebih dahulu.'; }
      const resendBtn = document.getElementById(`${prefix}-resend`);
      if (resendBtn) resendBtn.style.display = 'inline-flex';
    } else {
      if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = err.message || 'Email atau kata sandi salah.'; }
    }
  }
}

async function cloudUI_forgotPassword(prefix) {
  const email = (document.getElementById(`${prefix}-email`)?.value || '').trim();
  const msgEl = document.getElementById(`${prefix}-msg`);
  try {
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Mengirim link reset kata sandi...'; }
    await CloudSync.sendPasswordReset(email);
    if (msgEl) { msgEl.style.color = 'var(--green)'; msgEl.textContent = 'Link reset kata sandi telah dikirim ke email kamu.'; }
    if (typeof showToast === 'function') showToast('Cek email untuk reset kata sandi.', 'success');
  } catch (err) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = err.message || 'Gagal mengirim link reset.'; }
  }
}

async function cloudUI_resend(prefix) {
  const email = (document.getElementById(`${prefix}-email`)?.value || '').trim();
  if (!email) { if (typeof showToast === 'function') showToast('Isi alamat email terlebih dahulu.', 'warning'); return; }
  try {
    await CloudSync.resendVerification(email);
    if (typeof showToast === 'function') showToast('Email verifikasi berhasil dikirim ulang!', 'success');
  } catch (err) {
    if (typeof showToast === 'function') showToast('Gagal mengirim ulang: ' + (err.message || err), 'error');
  }
}

async function cloudUI_signOut() {
  await CloudSync.signOut();
  if (typeof showToast === 'function') showToast('Berhasil keluar dari akun Cloud.', 'info');
  if (typeof closeModal === 'function') closeModal('cloud-auth-modal');
  CloudSync._refreshAllVisibleUI();
}

async function cloudUI_pushNow() {
  await CloudSync.pushToCloud({ silent: false });
  CloudSync._refreshAllVisibleUI();
}

async function cloudUI_pullNow() {
  const ok = await CloudSync.pullFromCloud({ silent: false });
  if (ok) {
    CloudSync._refreshAllVisibleUI();
  }
}

window.buildCloudAuthPanelHtml = buildCloudAuthPanelHtml;
window.cloudUI_googleSignIn = cloudUI_googleSignIn;
window.cloudUI_signUp = cloudUI_signUp;
window.cloudUI_signIn = cloudUI_signIn;
window.cloudUI_forgotPassword = cloudUI_forgotPassword;
window.cloudUI_resend = cloudUI_resend;
window.cloudUI_signOut = cloudUI_signOut;
window.cloudUI_pushNow = cloudUI_pushNow;
window.cloudUI_pullNow = cloudUI_pullNow;
