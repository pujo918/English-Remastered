/**
 * English Master - Cloud Sync & Anti-Double Push Notifications (Supabase)
 * - Offline-first: IndexedDB remains primary storage; auto-syncs to Supabase when signed in & online
 * - Mandatory email verification on signup
 * - Anti-Double Push: Installed PWA App automatically supersedes browser push on the same device
 */

const SUPABASE_URL = 'https://tcynahxscnpxomrbvdzf.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KFI-kc9jj3r_4a5bnNpaSA_Io3G12iC';
const VAPID_PUBLIC_KEY = 'BI3yF06MmZDJiNp1EGqHbIw_W0bSSrhRwkP01TPYlA7OQoWqMkoXcbsYUadjVE2LvHdcGtqejmq4X3_b6Wx4ifo';
const SUPABASE_CDN_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';

const CloudSync = {
  client: null,
  user: null,
  _sdkPromise: null,
  _syncTimer: null,
  _isSyncing: false,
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

    this._sdkPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = SUPABASE_CDN_URL;
      script.async = true;
      script.onload = () => resolve(window.supabase || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
    return this._sdkPromise;
  },

  async init() {
    if (this.client) return this.client;
    const sdk = await this._loadSdk();
    if (!sdk || typeof sdk.createClient !== 'function') return null;

    this.client = sdk.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

    try {
      const { data } = await this.client.auth.getSession();
      this.user = data?.session?.user || null;
      this.lastSyncAt = await getSetting('cloud_last_sync', null);

      this.client.auth.onAuthStateChange(async (event, session) => {
        this.user = session?.user || null;
        if (event === 'SIGNED_IN' && this.user) {
          await this._hydrateProfileFromOAuth(this.user);
          await this.smartSync();
        }
        if (typeof renderCloudSyncSettings === 'function') renderCloudSyncSettings();
        if (typeof renderProfile === 'function') renderProfile();
        if (typeof hydrateSidebarProfile === 'function') hydrateSidebarProfile();
      });

      // If opened inside Installed App while logged in, ensure any old browser push sub on this device is disabled (anti-double)
      if (this.user && this.isStandaloneApp()) {
        this._enforceAntiDoubleForApp().catch(() => {});
      }
    } catch (e) {
      console.warn('CloudSync init warning:', e);
    }

    return this.client;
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

  async signInWithGoogle() {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');
    const redirectUrl = window.location.origin + window.location.pathname;
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUrl }
    });
    if (error) throw error;
    return data;
  },

  async signUp(email, password) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');
    const redirectUrl = window.location.origin + (typeof getAppBase === 'function' ? getAppBase() : '/') + 'settings.html';
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectUrl }
    });
    if (error) throw error;
    return data;
  },

  async resendVerification(email) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud.');
    const redirectUrl = window.location.origin + (typeof getAppBase === 'function' ? getAppBase() : '/') + 'settings.html';
    const { error } = await sb.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectUrl }
    });
    if (error) throw error;
    return true;
  },

  async signIn(email, password) {
    const sb = await this.init();
    if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud. Cek koneksi internet.');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user;
    // Smart sync on login: pull if cloud has data, else push local data
    await this.smartSync();
    return data;
  },

  async signOut() {
    const sb = await this.init();
    if (!sb) return;
    await sb.auth.signOut();
    this.user = null;
  },

  scheduleAutoSync() {
    if (!this.user || !navigator.onLine) return;
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(() => {
      this.pushToCloud({ silent: true }).catch(() => {});
    }, 3500);
  },

  async pushToCloud({ silent = false } = {}) {
    const sb = await this.init();
    if (!sb || !this.user || this._isSyncing) return false;
    this._isSyncing = true;

    try {
      const [vocabProgress, grammarProgress, readingProgress, settings, streakCount, activityLog] = await Promise.all([
        getAllVocabProgress(),
        getAllGrammarProgress(),
        getAllReadingProgress(),
        dbGetAll(STORES.SETTINGS),
        getSetting('streak_count', 0),
        getActivityLog()
      ]);

      // Exclude huge dictionary audio metadata cache from cloud payload
      const cleanSettings = (settings || []).filter(s => s.key !== 'audio_dict_meta');

      // Find latest active date from activity_log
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
        streak_count: streakCount || 0,
        updated_at: nowIso
      }, { onConflict: 'user_id' });

      if (error) throw error;

      this.lastSyncAt = nowIso;
      await setSetting('cloud_last_sync', nowIso);
      if (!silent && typeof showToast === 'function') {
        showToast('Progres berhasil disinkronkan ke Cloud!', 'success');
      }
      return true;
    } catch (err) {
      if (!silent && typeof showToast === 'function') {
        showToast('Gagal sinkronisasi ke Cloud: ' + (err.message || err), 'error');
      }
      return false;
    } finally {
      this._isSyncing = false;
    }
  },

  async pullFromCloud({ silent = false } = {}) {
    const sb = await this.init();
    if (!sb || !this.user) return false;

    try {
      const { data, error } = await sb
        .from('user_sync_state')
        .select('*')
        .eq('user_id', this.user.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        if (!silent && typeof showToast === 'function') {
          showToast('Belum ada data tersimpan di Cloud. Mengunggah data lokal...', 'info');
        }
        return await this.pushToCloud({ silent });
      }

      if (Array.isArray(data.vocab_progress) && data.vocab_progress.length > 0) {
        await dbClear(STORES.VOCAB_PROGRESS);
        await dbPutAll(STORES.VOCAB_PROGRESS, data.vocab_progress);
      }
      if (Array.isArray(data.grammar_progress) && data.grammar_progress.length > 0) {
        await dbClear(STORES.GRAMMAR_PROGRESS);
        await dbPutAll(STORES.GRAMMAR_PROGRESS, data.grammar_progress);
      }
      if (Array.isArray(data.reading_progress) && data.reading_progress.length > 0) {
        await dbClear(STORES.READING_PROGRESS);
        await dbPutAll(STORES.READING_PROGRESS, data.reading_progress);
      }
      if (Array.isArray(data.settings) && data.settings.length > 0) {
        await dbPutAll(STORES.SETTINGS, data.settings);
      }

      this.lastSyncAt = data.updated_at || new Date().toISOString();
      await setSetting('cloud_last_sync', this.lastSyncAt);

      if (!silent && typeof showToast === 'function') {
        showToast('Data berhasil dipulihkan dari Cloud!', 'success');
      }
      return true;
    } catch (err) {
      if (!silent && typeof showToast === 'function') {
        showToast('Gagal mengambil data dari Cloud: ' + (err.message || err), 'error');
      }
      return false;
    }
  },

  async smartSync() {
    const sb = await this.init();
    if (!sb || !this.user) return;
    const { data } = await sb
      .from('user_sync_state')
      .select('updated_at, vocab_progress')
      .eq('user_id', this.user.id)
      .maybeSingle();

    const localVocab = await getAllVocabProgress();
    if (data && (data.vocab_progress?.length || 0) >= localVocab.length) {
      await this.pullFromCloud({ silent: true });
    } else {
      await this.pushToCloud({ silent: true });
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
    // If user is running inside Installed App, disable any browser-mode subscription on this same device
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
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        hasActiveSub = Boolean(sub);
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

    // Save to Supabase if signed in (with Anti-Double deduplication)
    const sb = await this.init();
    if (sb && this.user && subJson?.endpoint && subJson?.keys) {
      // If browser mode, check whether Installed App already handles push on this device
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
        // Installed App takes priority: disable browser subscription on this device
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
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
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
            <span class="badge badge-teal" style="font-size:10.5px">Akun Terverifikasi</span>
          </div>
          <div class="text-xs text-muted" style="margin-top:4px">Sinkronisasi terakhir: ${lastSync}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="cloudUI_signOut('${prefix}')">Keluar</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="cloudUI_pushNow('${prefix}')">Unggah ke Cloud</button>
        <button type="button" class="btn btn-secondary btn-sm" style="flex:1" onclick="cloudUI_pullNow('${prefix}')">Tarik dari Cloud</button>
      </div>
    `;
  }

  return `
    <p class="text-soft text-sm" style="line-height:1.55;margin-bottom:14px">
      Masuk untuk menyinkronkan progres belajar, profil, heatmap, dan achievements ke Cloud secara otomatis.
    </p>

    <button type="button" class="btn-google" onclick="cloudUI_googleSignIn('${prefix}')">
      ${GOOGLE_LOGO_SVG}
      <span>Lanjutkan dengan Google</span>
    </button>

    <div class="auth-divider"><span>atau dengan Email (Wajib Verifikasi)</span></div>

    <div class="profile-form">
      <input type="email" id="${prefix}-email" class="profile-input" placeholder="Email aktif (contoh: nama@gmail.com)" autocomplete="email">
      <input type="password" id="${prefix}-password" class="profile-input" placeholder="Kata sandi (minimal 6 karakter)" autocomplete="current-password">
      <div id="${prefix}-msg" class="text-xs" style="min-height:16px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="cloudUI_signIn('${prefix}')">Masuk</button>
        <button type="button" class="btn btn-secondary btn-sm" style="flex:1" onclick="cloudUI_signUp('${prefix}')">Daftar Akun Baru</button>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" id="${prefix}-resend" style="display:none;font-size:12px" onclick="cloudUI_resend('${prefix}')">Kirim Ulang Email Verifikasi</button>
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
      ? 'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Providers → Google). Sementara ini kamu bisa masuk pakai Email di bawah.'
      : (err?.message || 'Gagal masuk dengan Google.');
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = friendly; }
    if (typeof showToast === 'function') showToast(friendly, 'warning', 5000);
  }
}

async function cloudUI_signUp(prefix) {
  const email = (document.getElementById(`${prefix}-email`)?.value || '').trim();
  const password = document.getElementById(`${prefix}-password`)?.value || '';
  const msgEl = document.getElementById(`${prefix}-msg`);
  if (!email || password.length < 6) {
    if (msgEl) { msgEl.style.color = 'var(--red)'; msgEl.textContent = 'Masukkan email valid dan kata sandi minimal 6 karakter.'; }
    return;
  }
  try {
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Mendaftarkan akun...'; }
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
    if (msgEl) { msgEl.style.color = 'var(--text-muted)'; msgEl.textContent = 'Memeriksa akun & menyinkronkan data...'; }
    await CloudSync.signIn(email, password);
    if (typeof showToast === 'function') showToast('Berhasil masuk & data tersinkronisasi!', 'success');
    if (typeof closeModal === 'function') closeModal('cloud-auth-modal');
    if (typeof renderCloudSyncSettings === 'function') await renderCloudSyncSettings();
    if (typeof renderPushNotificationSettings === 'function') await renderPushNotificationSettings();
    if (typeof renderAppStats === 'function') await renderAppStats();
    if (typeof renderProfile === 'function') await renderProfile();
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

async function cloudUI_signOut(prefix) {
  await CloudSync.signOut();
  if (typeof showToast === 'function') showToast('Berhasil keluar dari akun Cloud.', 'info');
  if (typeof closeModal === 'function') closeModal('cloud-auth-modal');
  if (typeof renderCloudSyncSettings === 'function') await renderCloudSyncSettings();
  if (typeof renderPushNotificationSettings === 'function') await renderPushNotificationSettings();
  if (typeof renderProfile === 'function') await renderProfile();
}

async function cloudUI_pushNow() {
  await CloudSync.pushToCloud({ silent: false });
  if (typeof renderCloudSyncSettings === 'function') await renderCloudSyncSettings();
  if (typeof renderProfile === 'function') await renderProfile();
}

async function cloudUI_pullNow() {
  const ok = await CloudSync.pullFromCloud({ silent: false });
  if (ok) {
    if (typeof renderCloudSyncSettings === 'function') await renderCloudSyncSettings();
    if (typeof renderAppStats === 'function') await renderAppStats();
    if (typeof renderProfile === 'function') await renderProfile();
  }
}

window.buildCloudAuthPanelHtml = buildCloudAuthPanelHtml;
window.cloudUI_googleSignIn = cloudUI_googleSignIn;
window.cloudUI_signUp = cloudUI_signUp;
window.cloudUI_signIn = cloudUI_signIn;
window.cloudUI_resend = cloudUI_resend;
window.cloudUI_signOut = cloudUI_signOut;
window.cloudUI_pushNow = cloudUI_pushNow;
window.cloudUI_pullNow = cloudUI_pullNow;
