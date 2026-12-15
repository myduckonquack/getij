// Getij · opslag en synchronisatie
// Lokaal eerst (werkt ook offline), daarna naar Supabase.
window.Store = {
  sb: null,
  demo: false,
  user: null,
  profile: null,
  data: null,
  syncState: 'ok', // ok | bezig | offline | fout
  onSync: null,
  _timer: null,
  shareFn: null, // wordt door de app gezet: data → deelinfo voor partner

  init() {
    const cfg = window.GETIJ_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey || !window.supabase) {
      this.demo = true;
      return;
    }
    this.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    window.addEventListener('online', () => this.push());
  },

  setSync(state) {
    this.syncState = state;
    if (this.onSync) this.onSync(state);
  },

  // ---------- Inloggen ----------
  async currentUser() {
    if (this.demo) {
      this.user = { id: 'demo', email: 'demo' };
      return this.user;
    }
    const { data } = await this.sb.auth.getSession();
    this.user = data.session ? data.session.user : null;
    return this.user;
  },
  async signUp(email, password) {
    const { data, error } = await this.sb.auth.signUp({ email, password });
    if (error) throw error;
    if (!data.session) {
      throw new Error('Account gemaakt, maar inloggen lukt nog niet. Staat "Confirm email" uit in Supabase?');
    }
    this.user = data.user;
    return data.user;
  },
  async signIn(email, password) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user;
    return data.user;
  },
  async signOut() {
    if (!this.demo) await this.sb.auth.signOut();
    if (this.user) localStorage.removeItem(this.localKey());
    localStorage.removeItem('getij:profile');
    this.user = null;
    this.profile = null;
    this.data = null;
  },

  // ---------- Profiel ----------
  async loadProfile() {
    if (this.demo) {
      try { this.profile = JSON.parse(localStorage.getItem('getij:profile')); } catch (e) { this.profile = null; }
      return this.profile;
    }
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', this.user.id).maybeSingle();
    if (error) throw error;
    this.profile = data;
    return data;
  },
  async createProfile(role, displayName) {
    const p = { id: this.user.id, role, display_name: displayName || null };
    if (this.demo) {
      localStorage.setItem('getij:profile', JSON.stringify(p));
    } else {
      const { error } = await this.sb.from('profiles').upsert(p);
      if (error) throw error;
    }
    this.profile = p;
    return p;
  },

  // ---------- Cyclusgegevens ----------
  localKey() {
    return 'getij:data:' + (this.user ? this.user.id : 'anon');
  },
  emptyData() {
    return {
      version: 1,
      periodDays: [],
      logs: {},
      needs: { items: [], note: '', updatedAt: null },
      manual: { menstruatie: { helps: [], avoid: [] }, folliculair: { helps: [], avoid: [] }, eisprong: { helps: [], avoid: [] }, luteaal: { helps: [], avoid: [] } },
      settings: {
        fertility: false, defaultCycle: 28, defaultPeriod: 5, sharing: true, onboarded: false,
        share: { forecast: true, needs: true, manual: true, today: false, list: true },
        customSymptoms: [], theme: 'auto',
        notify: { period: true, pms: false, checkin: false, checkinTime: '20:30', partner: true, discreet: false },
      },
      updatedAt: null,
    };
  },
  normalize(d) {
    const e = this.emptyData();
    d = d || {};
    const s = d.settings || {};
    return {
      ...e,
      ...d,
      needs: { ...e.needs, ...(d.needs || {}) },
      manual: { ...e.manual, ...(d.manual || {}) },
      settings: {
        ...e.settings, ...s,
        share: { ...e.settings.share, ...(s.share || {}) },
        notify: { ...e.settings.notify, ...(s.notify || {}) },
        customSymptoms: s.customSymptoms || [],
      },
      logs: d.logs || {},
      periodDays: d.periodDays || [],
    };
  },
  async loadData() {
    let local = null;
    try { local = JSON.parse(localStorage.getItem(this.localKey())); } catch (e) { /* leeg */ }
    this.data = this.normalize(local);
    if (this.demo) return this.data;
    try {
      this.setSync('bezig');
      const { data, error } = await this.sb.from('cycle_data').select('data, updated_at').eq('user_id', this.user.id).maybeSingle();
      if (error) throw error;
      const remote = data ? this.normalize(data.data) : null;
      const lt = (local && local.updatedAt) || '';
      const rt = (remote && remote.updatedAt) || '';
      if (remote && rt >= lt) {
        this.data = remote;
        localStorage.setItem(this.localKey(), JSON.stringify(remote));
        this.setSync('ok');
      } else if (local && lt) {
        await this.push();
      } else {
        this.setSync('ok');
      }
    } catch (e) {
      console.warn(e);
      this.setSync(navigator.onLine ? 'fout' : 'offline');
    }
    return this.data;
  },
  // Elke wijziging: lokaal opslaan en kort daarna naar de server
  save() {
    this.data.updatedAt = new Date().toISOString();
    localStorage.setItem(this.localKey(), JSON.stringify(this.data));
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.push(), 700);
  },
  async push() {
    if (this.demo || !this.user || !this.data) return;
    if (!navigator.onLine) return this.setSync('offline');
    try {
      this.setSync('bezig');
      const now = new Date().toISOString();
      const r1 = await this.sb.from('cycle_data').upsert({ user_id: this.user.id, data: this.data, updated_at: now });
      if (r1.error) throw r1.error;
      if (this.shareFn) {
        const share = this.shareFn(this.data);
        const r2 = await this.sb.from('partner_share').upsert({ owner_id: this.user.id, share, updated_at: now });
        if (r2.error) throw r2.error;
      }
      this.setSync('ok');
    } catch (e) {
      console.warn(e);
      this.setSync(navigator.onLine ? 'fout' : 'offline');
    }
  },

  // ---------- Partner ----------
  async createInvite() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const code = Array.from(bytes, b => alphabet[b % alphabet.length]).join('');
    const { error } = await this.sb.from('partner_invites').insert({ code, owner_id: this.user.id });
    if (error) throw error;
    return code;
  },
  async links() {
    if (this.demo) return [];
    const { data, error } = await this.sb.from('partner_links').select('*');
    if (error) throw error;
    return data || [];
  },
  async unlink(link) {
    const { error } = await this.sb.from('partner_links').delete()
      .eq('owner_id', link.owner_id).eq('partner_id', link.partner_id);
    if (error) throw error;
  },
  async acceptInvite(code) {
    const { data, error } = await this.sb.rpc('accept_invite', { invite_code: code });
    if (error) throw new Error(error.message);
    return data;
  },
  async fetchShare(ownerId) {
    const { data, error } = await this.sb.from('partner_share').select('share, updated_at').eq('owner_id', ownerId).maybeSingle();
    if (error) throw error;
    return data ? data.share : null;
  },

  // ---------- Gedeeld lijstje ----------
  async listItems(ownerId) {
    if (this.demo) { try { return JSON.parse(localStorage.getItem('getij:list')) || []; } catch (e) { return []; } }
    const { data, error } = await this.sb.from('shared_list').select('*').eq('owner_id', ownerId).order('done').order('created_at');
    if (error) throw error;
    return data || [];
  },
  async listAdd(ownerId, text) {
    if (this.demo) {
      const l = await this.listItems(); l.push({ id: String(Date.now()), text, done: false, added_by: 'demo' });
      localStorage.setItem('getij:list', JSON.stringify(l)); return;
    }
    const { error } = await this.sb.from('shared_list').insert({ owner_id: ownerId, text, added_by: this.user.id });
    if (error) throw error;
  },
  async listToggle(item) {
    if (this.demo) {
      const l = await this.listItems(); const x = l.find(i => i.id === item.id); if (x) x.done = !x.done;
      localStorage.setItem('getij:list', JSON.stringify(l)); return;
    }
    const { error } = await this.sb.from('shared_list').update({ done: !item.done, updated_at: new Date().toISOString() }).eq('id', item.id);
    if (error) throw error;
  },
  async listClearDone(ownerId) {
    if (this.demo) {
      localStorage.setItem('getij:list', JSON.stringify((await this.listItems()).filter(i => !i.done))); return;
    }
    const { error } = await this.sb.from('shared_list').delete().eq('owner_id', ownerId).eq('done', true);
    if (error) throw error;
  },

  // ---------- Berichtjes ----------
  async messages() {
    if (this.demo) return [];
    const { data, error } = await this.sb.from('partner_messages').select('*').order('created_at', { ascending: false }).limit(20);
    if (error) throw error;
    return data || [];
  },
  async sendMessage(toId, text) {
    const { error } = await this.sb.from('partner_messages').insert({ from_id: this.user.id, to_id: toId, text });
    if (error) throw error;
  },
  async markSeen(ids) {
    if (!ids.length || this.demo) return;
    await this.sb.from('partner_messages').update({ seen: true }).in('id', ids);
  },

  // ---------- Meldingen ----------
  // Vervang alle eigen geplande (nog niet verstuurde) meldingen door een nieuwe lijst
  async replaceReminders(list) {
    if (this.demo || !this.user) return;
    const del = await this.sb.from('reminders').delete().eq('owner_id', this.user.id).eq('user_id', this.user.id).is('sent_at', null).neq('kind', 'direct');
    if (del.error) throw del.error;
    if (!list.length) return;
    const rows = list.map(r => ({ ...r, user_id: this.user.id, owner_id: this.user.id }));
    const { error } = await this.sb.from('reminders').insert(rows);
    if (error) throw error;
  },
  // Direct een melding naar de partner (bijv. bij een berichtje)
  async notifyNow(toId, title, body) {
    if (this.demo || !toId) return;
    const { error } = await this.sb.from('reminders').insert({ user_id: toId, owner_id: this.user.id, kind: 'direct', send_at: new Date().toISOString(), title, body });
    if (error) return console.warn(error);
    this.sb.functions.invoke('send-reminders').catch(() => {});
  },
  async savePushSubscription(sub) {
    const j = sub.toJSON();
    const { error } = await this.sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: this.user.id, p256dh: j.keys.p256dh, auth: j.keys.auth });
    if (error) throw error;
  },
  async removePushSubscription(endpoint) {
    await this.sb.from('push_subscriptions').delete().eq('endpoint', endpoint);
  },

  // ---------- Account verwijderen ----------
  async deleteAccount() {
    if (this.demo) { localStorage.clear(); return; }
    const { error } = await this.sb.rpc('delete_my_account');
    if (error) throw error;
    localStorage.clear();
    await this.sb.auth.signOut().catch(() => {});
  },
};
