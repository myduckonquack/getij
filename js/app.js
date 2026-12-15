// Getij · app (versie 2)
(function () {
  const C = window.Cycle;
  const T = window.CONTENT;
  const S = window.Store;
  const P = window.Push;
  const $app = document.getElementById('app');
  const $tab = document.getElementById('tabbar');
  const $sheet = document.getElementById('sheet');

  const ui = { view: 'vandaag', calMonth: null, partner: null, links: [], list: [], msgs: [], pushOn: false };
  const actions = {};
  const changes = {};

  // ---------- Hulpjes ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const MONTHS_S = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const WD = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  const WDL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function nlDate(s, withDay) {
    const d = C.parseDate(s);
    return (withDay ? WD[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MONTHS_S[d.getUTCMonth()];
  }
  function nlDateLong(s) { const d = C.parseDate(s); return WDL[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function dagen(n) { return n === 1 ? '1 dag' : n + ' dagen'; }
  function timeAgo(iso) {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'zojuist';
    if (m < 60) return m + ' min geleden';
    const h = Math.round(m / 60);
    if (h < 24) return h + ' uur geleden';
    return nlDate(iso.slice(0, 10), true);
  }
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  }
  function phaseColor(p) { return (T.phases[p] || {}).color || 'var(--muted)'; }
  function pill(p) { const ph = T.phases[p]; return `<span class="phase-pill" style="background:${ph.color}">${esc(ph.name)}</span>`; }
  function toggle(change, key, on, extra) {
    return `<label class="toggle"><input type="checkbox" data-change="${change}" data-k="${key}" ${extra || ''} ${on ? 'checked' : ''}><span></span></label>`;
  }
  function myName() { return (S.profile && S.profile.display_name) || ''; }
  function partnerId() {
    const l = ui.links[0];
    if (!l || !S.user) return null;
    return l.owner_id === S.user.id ? l.partner_id : l.owner_id;
  }
  function ownerIdForList() {
    if (!S.profile) return null;
    return S.profile.role === 'partner' ? (ui.links[0] && ui.links[0].owner_id) : S.user.id;
  }

  // ---------- Thema ----------
  function applyTheme(t) {
    t = t || localStorage.getItem('getij:theme') || 'auto';
    document.documentElement.dataset.theme = t === 'donker' ? 'dark' : t === 'licht' ? 'light' : 'auto';
    localStorage.setItem('getij:theme', t);
  }
  applyTheme();

  // ---------- Wat de partner te zien krijgt ----------
  S.shareFn = function (data) {
    const now = new Date().toISOString();
    const sh = data.settings.share || {};
    if (!data.settings.sharing) return { paused: true, name: myName(), updatedAt: now };
    const s = C.status(data);
    const out = {
      name: myName(), known: s.known, updatedAt: now,
      lastStart: s.known ? s.lastStart : null, lastEnd: s.known ? s.lastEnd : null,
      cycleLen: s.stats.cycleLen, periodLen: s.stats.periodLen,
      forecast: !!sh.forecast, list: !!sh.list,
    };
    if (sh.needs) out.needs = data.needs;
    if (sh.manual) out.manual = data.manual;
    if (sh.today) {
      const log = data.logs[C.todayStr()] || {};
      out.today = { date: C.todayStr(), energy: log.energy || null, moods: log.moods || [] };
    }
    return out;
  };

  // Na elke wijziging: herinneringen opnieuw plannen (als meldingen aan staan)
  let planTimer = null;
  function save() {
    S.save();
    clearTimeout(planTimer);
    planTimer = setTimeout(replan, 2500);
  }
  async function replan() {
    if (S.demo || !localStorage.getItem('getij:push')) return;
    try {
      if (S.profile.role === 'partner') {
        const fake = partnerFake();
        await S.replaceReminders(fake && ui.partner.forecast ? P.planPartner(fake, ui.partner.name || 'Ze', false) : []);
      } else {
        await S.replaceReminders(P.plan(S.data));
      }
    } catch (e) { console.warn('plannen mislukt', e); }
  }

  // ---------- Pincode ----------
  async function sha(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('getij:' + s));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }
  let pinEntry = '';
  let pinMode = null; // 'unlock' | 'set1' | 'set2'
  let pinFirst = '';
  let hiddenAt = 0;
  function showLock(mode) {
    pinMode = mode;
    pinEntry = '';
    let el = document.getElementById('lock');
    if (!el) { el = document.createElement('div'); el.id = 'lock'; document.body.appendChild(el); }
    const title = mode === 'unlock' ? 'Voer je pincode in' : mode === 'set1' ? 'Kies een pincode van 4 cijfers' : 'Herhaal je pincode';
    el.innerHTML = `
      ${logo()}
      <h2 style="margin-top:6px">${title}</h2>
      <div class="pin-dots" id="pinDots">${[0, 1, 2, 3].map(() => '<i></i>').join('')}</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="pinKey" data-n="${n}">${n}</button>`).join('')}
        <button data-act="${mode === 'unlock' ? 'pinForgot' : 'pinCancel'}" style="font-size:13px">${mode === 'unlock' ? 'Vergeten' : 'Annuleer'}</button>
        <button data-act="pinKey" data-n="0">0</button>
        <button data-act="pinDel" style="font-size:20px">⌫</button></div>`;
  }
  function paintDots() {
    document.querySelectorAll('#pinDots i').forEach((d, i) => d.classList.toggle('f', i < pinEntry.length));
  }
  actions.pinKey = async el => {
    if (pinEntry.length >= 4) return;
    pinEntry += el.dataset.n;
    paintDots();
    if (pinEntry.length < 4) return;
    if (pinMode === 'unlock') {
      if ((await sha(pinEntry)) === localStorage.getItem('getij:pin')) {
        document.getElementById('lock').remove();
      } else { wrongPin(); }
    } else if (pinMode === 'set1') {
      pinFirst = pinEntry; showLock('set2');
    } else if (pinMode === 'set2') {
      if (pinEntry === pinFirst) {
        localStorage.setItem('getij:pin', await sha(pinEntry));
        document.getElementById('lock').remove();
        toast('Pincode ingesteld');
        if (ui.view === 'instellingen') render();
      } else { pinFirst = ''; wrongPin(); setTimeout(() => showLock('set1'), 400); }
    }
  };
  function wrongPin() {
    const d = document.getElementById('pinDots');
    d.classList.add('shake');
    setTimeout(() => { pinEntry = ''; paintDots(); d.classList.remove('shake'); }, 400);
  }
  actions.pinDel = () => { pinEntry = pinEntry.slice(0, -1); paintDots(); };
  actions.pinCancel = () => { const l = document.getElementById('lock'); if (l) l.remove(); };
  actions.pinForgot = async () => {
    if (!confirm('Pincode vergeten? Je wordt uitgelogd. Je gegevens blijven veilig bewaard; log daarna gewoon opnieuw in.')) return;
    localStorage.removeItem('getij:pin');
    await S.signOut();
    location.reload();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (localStorage.getItem('getij:pin') && hiddenAt && Date.now() - hiddenAt > 60000 && !document.getElementById('lock') && S.user) showLock('unlock');
    if (document.visibilityState === 'visible' && S.user && S.profile) {
      if (S.profile.role === 'partner') refreshPartner(); else loadSamen();
    }
  });

  // ---------- Opstarten ----------
  async function boot() {
    S.init();
    S.onSync = renderSync;
    let user = null;
    try { user = await S.currentUser(); } catch (e) { console.warn(e); }
    if (!user) return localStorage.getItem('getij:intro') ? renderAuth() : renderIntro();
    if (localStorage.getItem('getij:pin')) showLock('unlock');
    afterLogin();
  }

  async function afterLogin() {
    $app.innerHTML = '<p class="muted center" style="margin-top:40vh">Even laden…</p>';
    try {
      const profile = await S.loadProfile();
      if (!profile) return renderRole();
      ui.pushOn = await P.isSubscribed().catch(() => false);
      if (ui.pushOn) localStorage.setItem('getij:push', '1'); else localStorage.removeItem('getij:push');
      if (profile.role === 'partner') return startPartner();
      await S.loadData();
      applyTheme(S.data.settings.theme);
      if (!S.data.settings.onboarded) return renderOnboarding();
      render();
      loadSamen();
      replan();
      setInterval(() => { if (document.visibilityState === 'visible') loadSamen(); }, 60000);
    } catch (e) {
      $app.innerHTML = `<div class="hero"><h2>Dat ging mis</h2><p class="muted">${esc(e.message || e)}</p><p class="small muted">Is het SQL-bestand voor versie 2 al uitgevoerd in Supabase?</p><button class="btn" data-act="reload">Opnieuw proberen</button></div>`;
    }
  }
  actions.reload = () => location.reload();

  // ---------- Inloggen ----------
  function logo() {
    return `<svg class="logo" viewBox="0 0 100 100" width="84" height="84"><circle cx="50" cy="50" r="46" fill="var(--accent-soft)"/><path d="M14 58 C26 46 38 46 50 58 S74 70 86 58" stroke="var(--accent)" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M20 72 C30 64 40 64 50 72 S70 80 80 72" stroke="var(--c-foll)" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="32" r="10" fill="var(--accent)"/></svg>`;
  }
  let authMode = 'login';
  function renderAuth(err) {
    $tab.innerHTML = '';
    $app.innerHTML = `
      <div class="hero">${logo()}<h1>Getij</h1><p class="muted">Jouw cyclus, op jouw manier.</p></div>
      <div class="card">
        <div class="seg" style="margin-bottom:14px">
          <button class="${authMode === 'login' ? 'on' : ''}" data-act="authMode" data-mode="login">Inloggen</button>
          <button class="${authMode === 'signup' ? 'on' : ''}" data-act="authMode" data-mode="signup">Account maken</button>
        </div>
        <form id="authForm">
          <label class="field">E-mailadres<input type="email" name="email" autocomplete="email" required></label>
          <label class="field">Wachtwoord<input type="password" name="password" minlength="6" autocomplete="${authMode === 'login' ? 'current-password' : 'new-password'}" required></label>
          ${err ? `<div class="error">${esc(err)}</div>` : ''}
          <button class="btn" type="submit">${authMode === 'login' ? 'Inloggen' : 'Account maken'}</button>
        </form>
      </div>
      <p class="small muted center">Geen advertenties · geen trackers · gegevens in de EU</p>`;
    document.getElementById('authForm').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      e.target.querySelector('button').disabled = true;
      try {
        if (authMode === 'login') await S.signIn(f.get('email'), f.get('password'));
        else await S.signUp(f.get('email'), f.get('password'));
        afterLogin();
      } catch (er) {
        let m = er.message || String(er);
        if (/Invalid login/i.test(m)) m = 'E-mailadres of wachtwoord klopt niet.';
        if (/already registered/i.test(m)) m = 'Er bestaat al een account met dit e-mailadres. Log in.';
        renderAuth(m);
      }
    };
  }
  actions.authMode = el => { authMode = el.dataset.mode; renderAuth(); };

  // ---------- Rol kiezen ----------
  let roleChoice = 'tracker';
  function renderRole() {
    $tab.innerHTML = '';
    $app.innerHTML = `
      <div class="hero">${logo()}<h1>Welkom</h1><p class="muted">Hoe ga je Getij gebruiken?</p></div>
      <button class="choice ${roleChoice === 'tracker' ? 'on' : ''}" data-act="role" data-role="tracker"><b>Ik houd mijn cyclus bij</b><span class="muted">Menstruatie, klachten, stemming en wat je nodig hebt.</span></button>
      <button class="choice ${roleChoice === 'partner' ? 'on' : ''}" data-act="role" data-role="partner"><b>Ik ben partner</b><span class="muted">Zie in welke fase je partner zit en hoe je haar kunt steunen.</span></button>
      <div class="card" style="margin-top:8px">
        <label class="field">Hoe mogen we je noemen?<input id="dispName" placeholder="Je voornaam" autocomplete="given-name"></label>
        <button class="btn" data-act="saveRole">Verder</button>
      </div>`;
  }
  actions.role = el => {
    const name = document.getElementById('dispName').value;
    roleChoice = el.dataset.role;
    renderRole();
    document.getElementById('dispName').value = name;
  };
  actions.saveRole = async () => {
    const name = document.getElementById('dispName').value.trim();
    try { await S.createProfile(roleChoice, name); afterLogin(); } catch (e) { toast('Opslaan lukte niet: ' + (e.message || e)); }
  };

  // ---------- Onboarding ----------
  function renderOnboarding() {
    $tab.innerHTML = '';
    const today = C.todayStr();
    $app.innerHTML = `
      <div class="hero" style="padding-top:16px">${logo()}<h1>Even kennismaken${myName() ? ', ' + esc(myName()) : ''}</h1></div>
      <div class="card">
        <h3>Jouw gegevens zijn van jou</h3>
        <ul class="tips">
          <li>Geen advertenties, geen trackers, geen abonnement.</li>
          <li>Alleen jij kunt je cyclusgegevens zien. Ook de maker van de app niet.</li>
          <li>Een partner ziet alleen wat jij aanzet om te delen.</li>
          <li>Je kunt alles op elk moment downloaden of definitief verwijderen.</li>
        </ul>
      </div>
      <div class="card">
        <label class="field">Wanneer begon je laatste menstruatie?<input type="date" id="obStart" max="${today}" value="${today}"></label>
        <label class="field">Hoeveel dagen duurt je menstruatie meestal?<input type="number" id="obPeriod" min="1" max="12" value="5" inputmode="numeric"></label>
        <label class="field">Hoeveel dagen zit er meestal tussen het begin van twee menstruaties?<input type="number" id="obCycle" min="15" max="60" value="28" inputmode="numeric"></label>
        <p class="small muted">Weet je het niet precies? Laat 28 staan. Na een paar cycli rekent Getij met je echte gegevens. Je geschiedenis uit Flo kun je later importeren via Instellingen.</p>
        <button class="btn" data-act="finishOnboarding">Klaar</button>
      </div>`;
  }
  actions.finishOnboarding = () => {
    const start = document.getElementById('obStart').value;
    const pl = Math.min(12, Math.max(1, parseInt(document.getElementById('obPeriod').value, 10) || 5));
    const cl = Math.min(60, Math.max(15, parseInt(document.getElementById('obCycle').value, 10) || 28));
    const d = S.data;
    d.settings.defaultPeriod = pl;
    d.settings.defaultCycle = cl;
    if (start) d.periodDays = C.startPeriod(d, start, pl);
    d.settings.onboarded = true;
    save();
    render();
    loadSamen();
  };

  // ---------- Kader ----------
  function renderSync() {
    const el = document.getElementById('syncState');
    if (!el) return;
    const labels = { ok: 'Opgeslagen', bezig: 'Opslaan…', offline: 'Offline · later bewaard', fout: 'Sync mislukt · tik' };
    el.className = 'sync ' + S.syncState;
    el.innerHTML = `<i></i>${S.demo ? 'Alleen op dit toestel' : labels[S.syncState]}`;
  }
  actions.retrySync = () => S.push();
  function topbar(title) {
    const inSet = ui.view === 'instellingen';
    return `<div class="topbar">${inSet ? '<button class="icon-btn" data-act="tab" data-v="vandaag" aria-label="Terug">‹</button>' : `<div class="brand">${esc(title || 'Getij')}</div>`}<div class="row" style="gap:6px"><button class="sync" id="syncState" data-act="retrySync" style="border:0;background:none"></button>${inSet ? '' : '<button class="icon-btn" data-act="tab" data-v="instellingen" aria-label="Instellingen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg></button>'}</div></div>`;
  }
  function animateCount() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = +el.dataset.count;
      if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      let n = 0;
      const step = Math.max(1, Math.round(target / 18));
      el.textContent = '0';
      const t = setInterval(() => { n = Math.min(target, n + step); el.textContent = n; if (n >= target) clearInterval(t); }, 28);
    });
  }
  function render() {
    const views = { vandaag: viewToday, kalender: viewCalendar, samen: viewSamen, inzicht: viewInsights, instellingen: viewSettings, leren: () => viewLibrary(false) };
    const y = window.scrollY;
    $app.innerHTML = topbar() + `<div class="view">${views[ui.view]()}</div>`;
    animateCount();
    renderSync();
    renderTabs();
    if (ui.view === 'instellingen') refreshPushBox();
    return y;
  }
  function rerender() { const y = window.scrollY; render(); window.scrollTo(0, y); }

  const ICONS = {
    vandaag: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16"/>',
    kalender: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    samen: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    inzicht: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
    leren: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
    instellingen: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  };
  function unseen() { return ui.msgs.filter(m => !m.seen && S.user && m.to_id === S.user.id).length; }
  function renderTabs() {
    const tabs = [['vandaag', 'Vandaag'], ['kalender', 'Kalender'], ['inzicht', 'Inzicht'], ['leren', 'Leren'], ['samen', 'Samen']];
    const n = unseen();
    $tab.innerHTML = `<nav class="tabbar"><div class="inner">${tabs.map(([id, l]) => `<button class="tab ${ui.view === id ? 'on' : ''}" data-act="tab" data-v="${id}"><svg viewBox="0 0 24 24">${ICONS[id]}</svg>${id === 'samen' && n ? `<span class="badge">${n}</span>` : ''}${l}</button>`).join('')}</div></nav>`;
  }
  actions.tab = el => {
    ui.view = el.dataset.v;
    render();
    window.scrollTo(0, 0);
    if (ui.view === 'samen') { loadSamen(); markRead(); }
  };

  // ---------- Samen-gegevens laden (koppeling, lijstje, berichten) ----------
  async function loadSamen() {
    if (!S.user || !S.profile || S.profile.role === 'partner') return;
    try {
      if (!S.demo) {
        ui.links = (await S.links()).filter(l => l.owner_id === S.user.id);
        ui.msgs = await S.messages();
      }
      ui.list = await S.listItems(S.user.id);
      if (!$sheet.innerHTML && !document.getElementById('report') && ['vandaag', 'samen', 'instellingen'].includes(ui.view)) rerender();
      else renderTabs();
      if (ui.view === 'samen') markRead();
    } catch (e) { console.warn(e); }
  }
  function markRead() {
    const ids = ui.msgs.filter(m => !m.seen && m.to_id === S.user.id).map(m => m.id);
    if (!ids.length) return;
    ui.msgs.forEach(m => { if (ids.includes(m.id)) m.seen = true; });
    S.markSeen(ids);
    renderTabs();
  }

  // ---------- Cyclusring ----------
  function ring(s) {
    const len = s.stats.cycleLen;
    const pl = s.stats.periodLen;
    const R = 112, CX = 135, CY = 135;
    const gap = len > 40 ? 0.6 : 1.2;
    let arcs = '';
    function pt(a, r) { const rad = (a - 90) * Math.PI / 180; return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)]; }
    const curLen = C.diffDays(s.lastStart, s.lastEnd) + 1;
    for (let i = 1; i <= len; i++) {
      const a0 = (i - 1) / len * 360 + gap / 2, a1 = i / len * 360 - gap / 2;
      const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R);
      const ph = i <= curLen ? 'menstruatie' : (C.phaseFor(i, len, pl) === 'menstruatie' ? 'folliculair' : C.phaseFor(i, len, pl));
      arcs += `<path class="arc" style="animation-delay:${i * 14}ms;--op:${i <= s.cycleDay ? 1 : 0.35}" d="M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}" stroke="${phaseColor(ph)}" stroke-width="20" fill="none" stroke-linecap="butt" opacity="${i <= s.cycleDay ? 1 : 0.35}"/>`;
    }
    const pos = Math.min(s.cycleDay, len) - 0.5;
    const [mx, my] = pt(pos / len * 360, R);
    arcs += `<circle class="ring-dot" cx="${mx}" cy="${my}" r="15" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><circle class="ring-pulse" cx="${mx}" cy="${my}" r="15" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    return `<svg viewBox="0 0 270 270" aria-hidden="true">${arcs}</svg>`;
  }
  function predictionLine(s) {
    if (s.inPeriod) return `Dag ${C.diffDays(s.lastStart, s.today) + 1} van je menstruatie`;
    if (s.late) return `${dagen(s.late)} later dan verwacht`;
    if (s.daysUntil === 0) return 'Menstruatie verwacht vandaag';
    if (s.daysUntil === 1) return 'Menstruatie verwacht morgen';
    return `Menstruatie over ${dagen(s.daysUntil)}`;
  }

  // 7-daagse vooruitblik
  function forecastStrip(data, pat) {
    const today = C.todayStr();
    const cache = { st: C.stats(data), preds: C.predictions(data, 3, today) };
    const s = C.status(data, today);
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = C.addDays(today, i);
      const info = C.dayInfo(data, d, today, cache);
      const cd = s.known ? C.diffDays(s.lastStart, d) + 1 : null;
      let e = null;
      if (pat && cd && !info.predicted) e = C.expectedEnergy(pat, cd);
      if (pat && info.predicted) e = C.expectedEnergy(pat, 1 + i - (s.daysUntil > 0 ? s.daysUntil : 0));
      const dd = C.parseDate(d);
      html += `<div class="sd ${i === 0 ? 'now' : ''}"><div class="w">${i === 0 ? 'vand.' : WD[dd.getUTCDay()]}</div><div class="n">${dd.getUTCDate()}</div><div class="bar" style="background:${info.phase ? phaseColor(info.phase) : 'var(--line)'};${info.predicted ? 'opacity:.55' : ''}"></div><div class="e">${e ? T.energyFaces[e - 1] : ''}</div></div>`;
    }
    return `<div class="strip">${html}</div>`;
  }

  // ---------- Vandaag ----------
  function greeting() {
    const h = new Date().getHours();
    return h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond';
  }
  function dailyLine(phase) {
    const l = T.lines[phase] || [];
    const day = Math.floor(Date.now() / 864e5);
    return l.length ? l[day % l.length] : '';
  }
  function infoBtn(k) { return `<button class="info-btn" data-act="info" data-k="${k}" aria-label="Uitleg">i</button>`; }
  function kindnessCount() {
    const wk = Date.now() - 7 * 864e5;
    return ui.msgs.filter(m => m.to_id === (S.user && S.user.id) && m.text.startsWith('✓ ') && new Date(m.created_at) > wk).length;
  }
  function weatherCard(d, s) {
    const fc = C.dayForecast(d, s.cycleDay);
    const gen = T.weather[s.phase];
    const personal = fc.n >= 3;
    let icon = gen.icon, title = gen.t, lines = [];
    if (personal) {
      const e = fc.energy;
      if (e != null) {
        icon = e >= 4 ? '☀️' : e >= 3.2 ? '🌤️' : e >= 2.4 ? '⛅' : '🌧️';
        title = e >= 4 ? 'Zonnig en energiek' : e >= 3.2 ? 'Overwegend helder' : e >= 2.4 ? 'Wisselend' : 'Rustig, laag energiepeil';
      }
      fc.probs.forEach(p => {
        const w = p.p >= 0.66 ? 'groot' : p.p >= 0.4 ? 'redelijk' : 'klein';
        if (T.moods.includes(p.name)) lines.push(`Je voelt je op deze dagen vaak <b>${esc(p.name.toLowerCase())}</b>`);
        else lines.push(`Kans op ${esc(p.name.toLowerCase())}: <b>${w}</b>`);
      });
      if (!lines.length) lines.push('Geen klachten die vaak terugkomen op deze dagen.');
    } else lines.push(esc(gen.b));
    return `<div class="card weather">
      <div class="row between"><h3>Je cyclusweer ${infoBtn('weer')}</h3><span class="small muted">${personal ? 'op basis van jouw check-ins' : 'algemene verwachting'}</span></div>
      <div class="row" style="gap:14px;margin-top:6px"><div class="wx-icon">${icon}</div><div class="grow"><div class="wx-title">${esc(title)}</div>${lines.map(l => `<div class="small">${l}</div>`).join('')}</div></div>
    </div>`;
  }
  function recapCard(d, s) {
    const r = C.recap(d);
    if (!r || !s.inPeriod || r.curStart !== s.lastStart) return '';
    if ((d.settings.recapSeen || '') === r.curStart) return '';
    const diff = r.len - r.avg;
    const bits = [
      `<div class="rc"><b>${r.len}</b><span>dagen lang${diff ? ` (${diff > 0 ? '+' : ''}${diff} t.o.v. gemiddeld)` : ', precies je gemiddelde'}</span></div>`,
      `<div class="rc"><b>${r.periodDays}</b><span>dagen menstruatie</span></div>`,
      `<div class="rc"><b>${r.checkins}</b><span>check-ins</span></div>`,
    ];
    return `<div class="card recap">
      <div class="row between"><h3>Je vorige cyclus in het kort</h3><button class="link small" data-act="recapSeen" data-s="${r.curStart}">Sluiten</button></div>
      <p class="small muted">${nlDate(r.start)} – ${nlDate(r.end)}</p>
      <div class="rc-grid">${bits.join('')}</div>
      ${r.best ? `<p style="margin-top:10px">✦ Je had de meeste energie rond <b>dag ${r.best.cd}</b>.</p>` : ''}
      ${r.topSymptom ? `<p>✦ Wat je het vaakst noteerde: <b>${esc(r.topSymptom.toLowerCase())}</b>.</p>` : ''}
      <p class="needs-note" style="font-size:16px;margin-top:8px">Weer een cyclus doorgekomen. Goed bezig met zorgen voor jezelf.</p>
    </div>`;
  }
  function careCard(d, s) {
    if (!s.inPeriod) return '';
    const log = d.logs[s.today] || {};
    const times = log.painkillerTimes || [];
    const last = times[times.length - 1];
    return `<div class="card care">
      <div class="row between"><h3>🫶 Zorgmodus</h3><span class="small muted">dag ${C.diffDays(s.lastStart, s.today) + 1}</span></div>
      <p class="small muted">Even alles bij de hand voor tijdens je menstruatie.</p>
      <div class="care-grid">
        <button class="care-btn" data-act="painkiller"><span>💊</span>Pijnstiller genomen${last ? `<small>laatste om ${esc(last)}</small>` : ''}</button>
        <button class="care-btn" data-act="breathe"><span>🌬️</span>Even ademen<small>1 minuut</small></button>
        <button class="care-btn" data-act="niks"><span>🛋️</span>Even niks<small>${S.demo || !ui.links.length ? 'zet rust op je lijstje' : 'je partner krijgt een seintje'}</small></button>
        <button class="care-btn" data-act="openArticle" data-id="krampen"><span>🔥</span>Tips bij krampen<small>wat werkt</small></button>
      </div>
      ${last ? '<p class="small muted" style="margin-top:8px">Houd voor de tijd tussen twee pijnstillers de bijsluiter aan.</p>' : ''}
    </div>`;
  }
  function articleCard(a, wide) {
    return `<button class="art ${wide ? 'wide' : ''}" data-act="openArticle" data-id="${a.id}">${window.Illus.cover(a.cat, a.id.length + a.title.length, 300, 160)}<div class="art-b"><div class="art-c">${esc(window.ARTICLES.cats[a.cat])} · ${a.mins} min</div><div class="art-t">${esc(a.title)}</div></div></button>`;
  }
  function forYou(phase, partner) {
    const L = window.ARTICLES.list;
    let pick = L.filter(a => a.phases.includes(phase) && (!!a.partner === !!partner || (!partner && !a.partner)));
    if (partner) pick = L.filter(a => a.partner).concat(L.filter(a => a.phases.includes(phase) && !a.partner)).slice(0, 4);
    if (!pick.length) pick = L.slice(0, 3);
    return `<div class="card"><div class="row between"><h3>Voor jou in deze fase</h3><button class="link small" data-act="tab" data-v="leren">Alles</button></div><div class="hscroll">${pick.slice(0, 5).map(a => articleCard(a)).join('')}</div></div>`;
  }

  function viewToday() {
    const d = S.data;
    const s = C.status(d);
    if (!s.known) {
      return `<div class="hero-card">${window.Illus.scene('folliculair', 360, 200)}<div class="hero-in"><div class="hero-g">${greeting()}${myName() ? ', ' + esc(myName()) : ''}</div><div class="hero-p">Welkom bij Getij</div></div></div>
        <div class="card center"><h2>Nog geen menstruatie ingevuld</h2><p class="muted">Vul je laatste menstruatie in, dan kan Getij voorspellen en uitleggen in welke fase je zit.</p><button class="btn" data-act="periodStartSheet">Menstruatie invullen</button></div>`;
    }
    const ph = T.phases[s.phase];
    const log = d.logs[s.today] || {};
    const pat = C.patterns(d);
    const needs = d.needs || {};
    const kind = kindnessCount();
    let html = `
      <div class="hero-card">${window.Illus.scene(s.phase, 360, 210)}
        <div class="hero-in">
          <div class="hero-g">${greeting()}${myName() ? ', ' + esc(myName()) : ''}</div>
          <div class="hero-p">${esc(ph.name)}</div>
          <div class="hero-s">${esc(ph.season)} · ${esc(ph.short)}</div>
          <div class="hero-line">“${esc(dailyLine(s.phase))}”</div>
        </div>
      </div>
      <div class="card">
        <div class="ring-wrap">${ring(s)}
          <div class="ring-center"><div class="lbl">cyclusdag ${infoBtn('cyclusdag')}</div><div class="big" data-count="${s.cycleDay}">${s.cycleDay}</div><div class="phase" style="color:${ph.color}">${esc(ph.name)}</div></div>
        </div>
        <p class="center" style="font-family:var(--serif);font-size:19px;margin:4px 0 2px">${esc(predictionLine(s))}</p>
        <p class="center small muted">${s.inPeriod ? `Volgende verwacht rond ${nlDate(s.nextStart)}` : `Verwacht tussen ${nlDate(s.nextEarliest)} en ${nlDate(s.nextLatest)}`}</p>
        <p class="center small muted" style="margin-top:-4px">${esc(T.confidence[s.stats.confidence])} ${infoBtn('betrouwbaarheid')}</p>
        <div class="quick">
          ${s.inPeriod ? '<button data-act="periodEnd"><span class="qi" style="background:var(--c-mens)">✓</span>Gestopt</button>' : '<button data-act="periodStartSheet"><span class="qi" style="background:var(--c-mens)">●</span>Ongesteld</button>'}
          <button data-act="checkin" data-date="${s.today}"><span class="qi" style="background:var(--c-lut)">✎</span>${d.logs[s.today] ? 'Check-in ✓' : 'Check-in'}</button>
          <button data-act="needsSheet"><span class="qi" style="background:var(--c-foll)">♡</span>Behoefte</button>
          <button data-act="breathe"><span class="qi" style="background:var(--c-ovu)">≈</span>Ademen</button>
        </div>
      </div>`;
    html += recapCard(d, s);
    html += careCard(d, s);
    html += `<div class="card">
        <h3>Hoe is je energie vandaag?</h3>
        <div class="faces">${T.energyFaces.map((f, i) => `<button class="${log.energy === i + 1 ? 'on' : ''}" data-act="quickEnergy" data-v="${i + 1}">${f}<small>${T.energy[i]}</small></button>`).join('')}</div>
      </div>`;
    html += weatherCard(d, s);

    const fromPartner = ui.msgs.filter(m => m.to_id === (S.user && S.user.id)).slice(0, 1);
    if (fromPartner.length || kind) {
      const m = fromPartner[0];
      html += `<div class="card partner-card">
        ${kind ? `<div class="kind">💛 Je partner deed deze week <b>${kind} ${kind === 1 ? 'lief ding' : 'lieve dingen'}</b> voor je</div>` : ''}
        ${m ? `<div class="row between" style="margin-top:${kind ? 10 : 0}px"><h3>Van je partner</h3><span class="small muted">${timeAgo(m.created_at)}</span></div><p class="needs-note" style="margin:4px 0 10px">${esc(m.text)}</p><div class="chips">${T.herReplies.map(r => `<button class="chip" data-act="sendMsg" data-text="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
      </div>`;
    }

    if (s.late >= 3) {
      html += `<div class="card signal"><h3>Later dan verwacht</h3><p>Je menstruatie is ${dagen(s.late)} later dan voorspeld. Dat gebeurt vaker, bijvoorbeeld door stress, reizen, ziekte of een veranderd ritme. Maak je je zorgen of denk je dat je zwanger kunt zijn? Een zwangerschapstest of je huisarts geeft duidelijkheid.</p></div>`;
    }
    const dismissed = d.settings.dismissed || {};
    C.signals(d).filter(k => !dismissed[k] || C.diffDays(dismissed[k], s.today) > 60).slice(0, 2).forEach(k => {
      const sg = T.signals[k];
      html += `<div class="card signal"><div class="row between"><h3>${esc(sg.t)}</h3><button class="link small" data-act="dismissSignal" data-k="${k}">Verbergen</button></div><p>${esc(sg.b)}</p><a href="${sg.url}" target="_blank" rel="noopener">Lees meer op Thuisarts.nl →</a></div>`;
    });

    html += `<div class="card"><div class="row between"><h3>Komende dagen ${infoBtn('vooruitblik')}</h3><span class="small muted">fase${pat.logCount >= 8 ? ' · energie' : ''}</span></div>${forecastStrip(d, pat.logCount >= 8 ? pat : null)}</div>`;

    const linked = !S.demo && d.settings.sharing && ui.links.length && d.settings.share.needs;
    html += `
      <div class="card">
        <div class="row between"><h3>Wat ik nodig heb</h3><button class="link" data-act="needsSheet">Aanpassen</button></div>
        ${needs.items && needs.items.length ? `<div class="chips">${needs.items.map(n => `<span class="chip static">${esc(n)}</span>`).join('')}</div>` : '<p class="muted">Laat weten wat je fijn vindt: een kruik, rust, een knuffel…</p>'}
        ${needs.note ? `<p class="needs-note">“${esc(needs.note)}”</p>` : ''}
        <p class="small muted" style="margin-top:8px">${linked ? 'Je partner ziet dit.' : S.demo ? '' : 'Koppel je partner in het tabblad Samen om dit te delen.'}</p>
      </div>`;

    const insight = pat.insights.find(i => (s.phase === 'luteaal' && i.kind === 'pms') || (s.phase === 'menstruatie' && i.kind === 'pain'));
    html += `
      <div class="card">
        <div class="row between"><h3>${esc(ph.name)} ${infoBtn('fase')}</h3><span class="small muted">${esc(ph.season)}</span></div>
        <p>${esc(ph.body)}</p>
        ${insight ? `<div class="notice" style="margin-top:6px">✦ ${esc(insight.text)}</div>` : ''}
        <h3 style="margin-top:12px;font-size:15px">Wat je kan helpen</h3>
        <ul class="tips">${ph.self.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>`;
    html += forYou(s.phase);

    if (d.settings.fertility) {
      html += `<div class="card"><h3>Vruchtbare dagen (schatting)</h3><p>${nlDate(s.fertileStart)} t/m ${nlDate(s.fertileEnd)}${s.stats.basedOn >= 3 ? ', berekend met je kortste en langste cyclus' : ''}.</p><p class="small muted">Een kalenderschatting, niet betrouwbaar als anticonceptie. De eisprong valt lang niet altijd op dezelfde dag.</p></div>`;
    }
    html += `<p class="small muted center" style="padding:0 10px">${esc(T.disclaimer)}</p>`;
    return html;
  }
  actions.recapSeen = el => { S.data.settings.recapSeen = el.dataset.s; save(); rerender(); };
  actions.painkiller = () => {
    const today = C.todayStr();
    const now = new Date();
    const t = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const log = { ...(S.data.logs[today] || {}) };
    log.painkiller = true;
    log.painkillerTimes = [...(log.painkillerTimes || []), t];
    S.data.logs[today] = log;
    save();
    rerender();
    toast('Genoteerd om ' + t);
  };
  actions.niks = () => {
    S.data.needs = { items: ['😴 Rust', '🌿 Ruimte voor mezelf', '🧺 Hulp in huis'], note: 'Ik heb even niks over vandaag. Rustig aan, alsjeblieft.', updatedAt: new Date().toISOString() };
    save();
    rerender();
    if (partnerId() && S.data.settings.sharing && S.data.settings.share.needs) {
      S.notifyNow(partnerId(), `${myName() || 'Je partner'} heeft even niks over`, 'Ze heeft vandaag rust nodig. Kijk in Getij wat je kunt doen.');
      toast('Je partner krijgt een seintje 🤍');
    } else toast('Rust staat op je lijstje 🤍');
  };
  actions.info = el => {
    const i = T.info[el.dataset.k];
    if (i) openSheet(`<h2>${esc(i.t)}</h2><p>${esc(i.b)}</p><button class="btn" data-act="closeSheet">Duidelijk</button>`);
  };
  actions.quickEnergy = el => {
    const today = C.todayStr();
    const v = +el.dataset.v;
    const log = { ...(S.data.logs[today] || {}) };
    if (log.energy === v) delete log.energy; else log.energy = v;
    if (Object.keys(log).length) S.data.logs[today] = log; else delete S.data.logs[today];
    save();
    rerender();
  };
  actions.dismissSignal = el => {
    S.data.settings.dismissed = { ...(S.data.settings.dismissed || {}), [el.dataset.k]: C.todayStr() };
    save();
    rerender();
  };

  // ---------- Menstruatie starten / stoppen ----------
  actions.periodStartSheet = () => {
    const today = C.todayStr();
    openSheet(`
      <h2>Wanneer begon je menstruatie?</h2>
      <div class="chips" style="margin-bottom:14px">
        <button class="chip on" data-act="pickStart" data-d="${today}">Vandaag</button>
        <button class="chip" data-act="pickStart" data-d="${C.addDays(today, -1)}">Gisteren</button>
        <button class="chip" data-act="pickStart" data-d="${C.addDays(today, -2)}">Eergisteren</button>
      </div>
      <label class="field">Of kies een datum<input type="date" id="startDate" max="${today}" value="${today}"></label>
      <p class="small muted">Getij vult alvast je gemiddelde aantal dagen in. Stopt het eerder of later? Pas het aan in de kalender of met "Menstruatie gestopt".</p>
      <button class="btn" data-act="confirmStart">Opslaan</button>`);
  };
  actions.pickStart = el => {
    document.querySelectorAll('[data-act=pickStart]').forEach(b => b.classList.toggle('on', b === el));
    document.getElementById('startDate').value = el.dataset.d;
  };
  actions.confirmStart = () => {
    const date = document.getElementById('startDate').value;
    if (!date) return;
    S.data.periodDays = C.startPeriod(S.data, date, C.stats(S.data).periodLen);
    save();
    closeSheet();
    render();
    toast('Opgeslagen. Wees lief voor jezelf 🤍');
  };
  actions.periodEnd = () => {
    const today = C.todayStr();
    S.data.periodDays = C.endPeriodOn(S.data, today);
    save();
    rerender();
    toast('Menstruatie gestopt op ' + nlDate(today));
  };

  // ---------- Check-in ----------
  let draft = null;
  actions.checkin = el => openCheckin(el.dataset.date);
  function openCheckin(date) {
    const log = S.data.logs[date] || {};
    draft = {
      date, flow: log.flow || null, symptoms: [...(log.symptoms || [])], moods: [...(log.moods || [])],
      energy: log.energy || null, sleep: log.sleep || null, pain: log.pain != null ? log.pain : null,
      painkiller: !!log.painkiller, discharge: log.discharge || null, note: log.note || '',
    };
    renderCheckin();
  }
  function renderCheckin() {
    const d = draft;
    const syms = [...T.symptoms, ...(S.data.settings.customSymptoms || [])];
    const chipRow = (list, key) => list.map(x => `<button class="chip ${d[key].includes(x) ? 'on' : ''}" data-act="ciMulti" data-k="${key}" data-v="${esc(x)}">${esc(x)}</button>`).join('');
    const scale = (key, labels) => `<div class="energy">${labels.map((x, i) => `<button class="${d[key] === i + 1 ? 'on' : ''}" data-act="ciScale" data-k="${key}" data-v="${i + 1}"><b>${i + 1}</b>${x}</button>`).join('')}</div>`;
    openSheet(`
      <h2>Check-in · ${esc(nlDateLong(d.date))}</h2>
      <section><div class="lbl">Bloeding</div><div class="chips">${T.flow.map(f => `<button class="chip ${d.flow === f.id ? 'on' : ''}" data-act="ciFlow" data-v="${f.id}">${f.label}</button>`).join('')}</div></section>
      <section><div class="lbl">Pijn</div>
        <div class="row between"><span class="small muted">Hoeveel pijn heb je?</span><span class="pain-val" id="painVal">${d.pain == null ? '–' : d.pain}</span></div>
        <input type="range" min="0" max="10" step="1" value="${d.pain == null ? 0 : d.pain}" data-change="ciPain">
        <div class="range-lbl"><span>geen</span><span>ondraaglijk</span></div>
        <div class="chips" style="margin-top:8px"><button class="chip ${d.painkiller ? 'on' : ''}" data-act="ciPainkiller">💊 Pijnstiller genomen</button>${d.pain != null ? '<button class="chip" data-act="ciPainClear">Pijn wissen</button>' : ''}</div>
      </section>
      <section><div class="lbl">Lichaam</div><div class="chips">${chipRow(syms, 'symptoms')}<button class="chip" data-act="ciCustom">+ Eigen klacht</button></div></section>
      <section><div class="lbl">Stemming</div><div class="chips">${chipRow(T.moods, 'moods')}</div></section>
      <section><div class="lbl">Energie</div>${scale('energy', T.energy)}</section>
      <section><div class="lbl">Slaap</div>${scale('sleep', T.sleep)}</section>
      ${S.data.settings.fertility ? `<section><div class="lbl">Afscheiding</div><div class="chips">${T.discharge.map(x => `<button class="chip ${d.discharge === x ? 'on' : ''}" data-act="ciDischarge" data-v="${x}">${x}</button>`).join('')}</div></section>` : ''}
      <section><div class="lbl">Notitie</div><label class="field" style="margin:0"><textarea id="ciNote" placeholder="Hoe voel je je?">${esc(d.note)}</textarea></label></section>
      <button class="btn" data-act="ciSave">Opslaan</button>`, true);
  }
  function keepNote() { const n = document.getElementById('ciNote'); if (n) draft.note = n.value; }
  actions.ciFlow = el => { keepNote(); draft.flow = draft.flow === el.dataset.v ? null : el.dataset.v; renderCheckin(); };
  actions.ciMulti = el => {
    keepNote();
    const arr = draft[el.dataset.k];
    const i = arr.indexOf(el.dataset.v);
    if (i >= 0) arr.splice(i, 1); else arr.push(el.dataset.v);
    renderCheckin();
  };
  actions.ciScale = el => { keepNote(); const v = +el.dataset.v; draft[el.dataset.k] = draft[el.dataset.k] === v ? null : v; renderCheckin(); };
  actions.ciDischarge = el => { keepNote(); draft.discharge = draft.discharge === el.dataset.v ? null : el.dataset.v; renderCheckin(); };
  actions.ciPainkiller = () => { keepNote(); draft.painkiller = !draft.painkiller; renderCheckin(); };
  actions.ciPainClear = () => { keepNote(); draft.pain = null; renderCheckin(); };
  changes.ciPain = el => { draft.pain = +el.value; document.getElementById('painVal').textContent = el.value; };
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.change === 'ciPain') changes.ciPain(e.target); });
  actions.ciCustom = () => {
    keepNote();
    const v = (prompt('Welke klacht wil je toevoegen?') || '').trim().slice(0, 30);
    if (!v) return;
    const list = S.data.settings.customSymptoms || [];
    if (!list.includes(v) && !T.symptoms.includes(v)) S.data.settings.customSymptoms = [...list, v];
    if (!draft.symptoms.includes(v)) draft.symptoms.push(v);
    renderCheckin();
  };
  actions.ciSave = () => {
    keepNote();
    const d = draft;
    const e = {};
    if (d.flow) e.flow = d.flow;
    if (d.symptoms.length) e.symptoms = d.symptoms;
    if (d.moods.length) e.moods = d.moods;
    if (d.energy) e.energy = d.energy;
    if (d.sleep) e.sleep = d.sleep;
    if (d.pain != null) e.pain = d.pain;
    if (d.painkiller) e.painkiller = true;
    if (d.discharge) e.discharge = d.discharge;
    if (d.note.trim()) e.note = d.note.trim();
    if (Object.keys(e).length) S.data.logs[d.date] = e; else delete S.data.logs[d.date];
    if (['licht', 'gemiddeld', 'hevig'].includes(d.flow) && !S.data.periodDays.includes(d.date)) {
      S.data.periodDays = [...S.data.periodDays, d.date].sort();
    }
    save();
    closeSheet();
    rerender();
    toast('Check-in opgeslagen');
  };

  // ---------- Wat ik nodig heb ----------
  let needsDraft = null;
  actions.needsSheet = () => {
    const n = S.data.needs || {};
    needsDraft = { items: [...(n.items || [])], note: n.note || '' };
    renderNeeds();
  };
  function renderNeeds() {
    const all = [...T.needs, ...needsDraft.items.filter(x => !T.needs.includes(x))];
    openSheet(`
      <h2>Wat heb je nodig?</h2>
      <p class="muted">Kies wat je fijn zou vinden.${S.demo ? '' : ' Is je partner gekoppeld, dan krijgt die dit meteen te zien.'}</p>
      <div class="chips" style="margin:12px 0 16px">${all.map(x => `<button class="chip ${needsDraft.items.includes(x) ? 'on' : ''}" data-act="needToggle" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="row" style="margin-bottom:14px"><label class="field grow" style="margin:0"><input id="needCustom" placeholder="Iets anders…" maxlength="40"></label><button class="btn small soft" data-act="needAdd">Toevoegen</button></div>
      <label class="field">Een berichtje erbij (optioneel)<textarea id="needNote" maxlength="280" placeholder="Bijv. ik heb vandaag weinig energie, laten we rustig aan doen">${esc(needsDraft.note)}</textarea></label>
      <div class="row"><button class="btn ghost" data-act="needClear">Alles wissen</button><button class="btn" data-act="needSave">Opslaan</button></div>`, true);
  }
  function keepNeedNote() { const n = document.getElementById('needNote'); if (n) needsDraft.note = n.value; }
  actions.needToggle = el => {
    keepNeedNote();
    const v = el.dataset.v, i = needsDraft.items.indexOf(v);
    if (i >= 0) needsDraft.items.splice(i, 1); else needsDraft.items.push(v);
    renderNeeds();
  };
  actions.needAdd = () => {
    keepNeedNote();
    const v = document.getElementById('needCustom').value.trim().slice(0, 40);
    if (v && !needsDraft.items.includes(v)) needsDraft.items.push(v);
    renderNeeds();
  };
  actions.needClear = () => { needsDraft = { items: [], note: '' }; renderNeeds(); };
  actions.needSave = () => {
    keepNeedNote();
    S.data.needs = { items: needsDraft.items, note: needsDraft.note.trim().slice(0, 280), updatedAt: new Date().toISOString() };
    save();
    closeSheet();
    rerender();
    toast('Opgeslagen');
    if (S.data.settings.sharing && S.data.settings.share.needs && partnerId() && S.data.needs.items.length) {
      S.notifyNow(partnerId(), `${myName() || 'Je partner'} heeft iets laten weten`, 'Open Getij om te zien wat ze nodig heeft.');
    }
  };

  // ---------- Even ademen ----------
  let breathTimer = null;
  actions.breathe = () => {
    openSheet(`<h2 class="center">Even ademen</h2><p class="center muted">Volg de cirkel. Vier tellen in, vier tellen uit.</p><div class="breath" id="breath"><span id="breathTxt">Klaar?</span></div><p class="center small muted" id="breathLeft"></p><button class="btn soft" data-act="breathStop">Stoppen</button>`);
    let t = 0;
    const el = () => document.getElementById('breath');
    const step = () => {
      if (!el()) return clearInterval(breathTimer);
      const inhale = t % 8 === 0;
      el().classList.toggle('in', inhale);
      document.getElementById('breathTxt').textContent = inhale ? 'Adem in' : 'Adem uit';
      document.getElementById('breathLeft').textContent = `nog ${Math.max(0, 60 - t)} seconden`;
      t += 4;
      if (t > 60) { clearInterval(breathTimer); document.getElementById('breathTxt').textContent = 'Goed gedaan'; el().classList.remove('in'); }
    };
    clearInterval(breathTimer);
    setTimeout(step, 400);
    breathTimer = setInterval(step, 4000);
  };
  actions.breathStop = () => { clearInterval(breathTimer); closeSheet(); };

  // ---------- Welkomstschermen ----------
  const INTRO = [
    { t: 'Welkom bij Getij', b: 'Een rustige plek voor je cyclus. Zonder ruis, zonder oordeel, zonder reclame.' },
    { t: 'Begrijp je ritme', b: 'Zie in welke fase je zit, wat je kunt verwachten en waarom je je voelt zoals je je voelt.' },
    { t: 'Samen begrijpen', b: 'Laat je partner precies zien wat je nodig hebt. Jij bepaalt wat er gedeeld wordt.' },
    { t: 'Van jou, alleen van jou', b: 'Geen advertenties of trackers. Je gegevens staan beveiligd in de EU en alleen jij kunt ze zien.' },
  ];
  let introIdx = 0;
  function renderIntro() {
    $tab.innerHTML = '';
    $app.innerHTML = `<div class="intro">
      <button class="link intro-skip" data-act="introDone">Overslaan</button>
      <div class="intro-track" id="introTrack">${INTRO.map((s, i) => `<section class="intro-slide"><div class="intro-art">${window.Illus.intro(i)}</div><h1>${esc(s.t)}</h1><p class="muted">${esc(s.b)}</p></section>`).join('')}</div>
      <div class="intro-dots">${INTRO.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn" id="introNext" data-act="introNext">Volgende</button>
    </div>`;
    const tr = document.getElementById('introTrack');
    tr.addEventListener('scroll', () => {
      const i = Math.round(tr.scrollLeft / tr.clientWidth);
      if (i === introIdx) return;
      introIdx = i;
      document.querySelectorAll('.intro-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
      document.getElementById('introNext').textContent = i === INTRO.length - 1 ? 'Aan de slag' : 'Volgende';
    }, { passive: true });
  }
  actions.introNext = () => {
    const tr = document.getElementById('introTrack');
    if (introIdx >= INTRO.length - 1) return actions.introDone();
    tr.scrollTo({ left: (introIdx + 1) * tr.clientWidth, behavior: 'smooth' });
  };
  actions.introDone = () => { localStorage.setItem('getij:intro', '1'); renderAuth(); };

  // ---------- Bibliotheek ----------
  const lib = { cat: 'alles', q: '' };
  function savedList() {
    if (S.profile && S.profile.role === 'partner') { try { return JSON.parse(localStorage.getItem('getij:saved')) || []; } catch (e) { return []; } }
    return (S.data && S.data.saved) || [];
  }
  function setSaved(list) {
    if (S.profile && S.profile.role === 'partner') localStorage.setItem('getij:saved', JSON.stringify(list));
    else { S.data.saved = list; save(); }
  }
  function viewLibrary(partner) {
    const A = window.ARTICLES;
    const q = lib.q.trim().toLowerCase();
    let list = A.list.filter(a => lib.cat === 'alles' || a.cat === lib.cat || (lib.cat === 'bewaard' && savedList().includes(a.id)));
    if (lib.cat === 'bewaard') list = A.list.filter(a => savedList().includes(a.id));
    if (q) list = list.filter(a => (a.title + ' ' + a.intro + ' ' + a.body.map(b => Array.isArray(b[1]) ? b[1].join(' ') : b[1]).join(' ')).toLowerCase().includes(q));
    if (partner && lib.cat === 'alles' && !q) list = [...list.filter(a => a.partner), ...list.filter(a => !a.partner)];
    const feat = partner ? A.list.find(a => a.id === 'partner-begrijpen') : A.list.find(a => a.id === 'wat-is-cyclus');
    const cats = [['alles', 'Alles'], ...Object.entries(A.cats), ...(savedList().length ? [['bewaard', '★ Bewaard']] : [])];
    return `
      <div class="lib-head"><h1>Leren</h1><p class="muted">Korte, eerlijke uitleg over je lichaam${partner ? ' en hoe je haar steunt' : ''}.</p></div>
      <label class="field search"><input id="libQ" type="search" placeholder="Zoek in artikelen…" value="${esc(lib.q)}"></label>
      <div class="hscroll chips-row">${cats.map(([k, l]) => `<button class="chip ${lib.cat === k ? 'on' : ''}" data-act="libCat" data-c="${k}">${esc(l)}</button>`).join('')}</div>
      ${lib.cat === 'alles' && !q ? `<button class="feature" data-act="openArticle" data-id="${feat.id}">${window.Illus.scene(partner ? 'eisprong' : 'folliculair', 360, 180)}<div class="feature-in"><span class="small">Begin hier</span><b>${esc(feat.title)}</b><span class="small">${feat.mins} min lezen</span></div></button>` : ''}
      <div class="art-grid">${list.map(a => articleCard(a, true)).join('') || '<p class="muted">Niets gevonden. Probeer een ander woord.</p>'}</div>
      <p class="small muted center" style="margin-top:14px">Algemene informatie, geen medisch advies. Bij twijfel: Thuisarts.nl of je huisarts.</p>`;
  }
  actions.libCat = el => { lib.cat = el.dataset.c; if (S.profile.role === 'partner') renderPartner(); else rerender(); };
  document.addEventListener('input', e => {
    if (e.target.id !== 'libQ') return;
    lib.q = e.target.value;
    const pos = e.target.selectionStart;
    if (S.profile.role === 'partner') renderPartner(); else rerender();
    const inp = document.getElementById('libQ');
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  actions.openArticle = el => {
    const A = window.ARTICLES;
    const a = A.list.find(x => x.id === el.dataset.id);
    if (!a) return;
    closeSheet();
    const saved = savedList().includes(a.id);
    const body = a.body.map(([k, v]) => k === 'p' ? `<p>${esc(v)}</p>` : k === 'h' ? `<h3>${esc(v)}</h3>` : k === 'ul' ? `<ul>${v.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<div class="art-tip">✦ ${esc(v)}</div>`).join('');
    const related = A.list.filter(x => x.id !== a.id && (x.cat === a.cat || x.phases.some(p => a.phases.includes(p)))).slice(0, 3);
    let el2 = document.getElementById('reader');
    if (!el2) { el2 = document.createElement('div'); el2.id = 'reader'; document.body.appendChild(el2); }
    el2.innerHTML = `
      <div class="reader-top">${window.Illus.cover(a.cat, a.id.length + a.title.length, 420, 220)}
        <button class="reader-btn back" data-act="closeArticle" aria-label="Terug">‹</button>
        <button class="reader-btn save ${saved ? 'on' : ''}" data-act="saveArticle" data-id="${a.id}" aria-label="Bewaren">${saved ? '★' : '☆'}</button>
      </div>
      <article class="reader-body">
        <div class="art-c">${esc(A.cats[a.cat])} · ${a.mins} min lezen</div>
        <h1>${esc(a.title)}</h1>
        <p class="lead">${esc(a.intro)}</p>
        ${body}
        ${related.length ? `<h3 style="margin-top:26px">Lees ook</h3><div class="hscroll">${related.map(r => articleCard(r)).join('')}</div>` : ''}
        <p class="small muted" style="margin-top:20px">Algemene informatie, geen medisch advies. Meer weten? <a href="https://www.thuisarts.nl/vaginaal-bloedverlies" target="_blank" rel="noopener">Thuisarts.nl</a></p>
      </article>`;
    el2.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  };
  actions.closeArticle = () => { const r = document.getElementById('reader'); if (r) r.remove(); document.body.style.overflow = ''; };
  actions.saveArticle = el => {
    const id = el.dataset.id;
    const l = savedList();
    const on = !l.includes(id);
    setSaved(on ? [...l, id] : l.filter(x => x !== id));
    el.classList.toggle('on', on);
    el.textContent = on ? '★' : '☆';
    toast(on ? 'Bewaard' : 'Niet meer bewaard');
  };

  // ---------- Kalender ----------
  function viewCalendar() {
    const today = C.todayStr();
    if (!ui.calMonth) ui.calMonth = today.slice(0, 7);
    const [y, m] = ui.calMonth.split('-').map(Number);
    const first = `${ui.calMonth}-01`;
    const startWd = (C.parseDate(first).getUTCDay() + 6) % 7;
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const fert = S.data.settings.fertility;
    const cache = { st: C.stats(S.data), preds: C.predictions(S.data, 8, today) };
    let cells = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(w => `<div class="wd">${w}</div>`).join('');
    for (let i = 0; i < startWd; i++) cells += '<div class="d out"></div>';
    for (let day = 1; day <= daysIn; day++) {
      const ds = `${ui.calMonth}-${String(day).padStart(2, '0')}`;
      const info = C.dayInfo(S.data, ds, today, cache);
      const cls = ['d'];
      if (info.isPeriod) cls.push('period');
      else if (info.predicted) cls.push('pred');
      else if (fert && info.fertile) cls.push('fertile');
      if (fert && info.ovulation && !info.isPeriod) cls.push('ovu');
      if (ds === today) cls.push('today');
      if (S.data.logs[ds]) cls.push('logged');
      const bar = !info.isPeriod && !info.predicted && info.phase && !(fert && info.fertile) ? `style="box-shadow: inset 0 -3px 0 ${phaseColor(info.phase)}"` : '';
      cells += `<button class="${cls.join(' ')}" ${bar} data-act="day" data-d="${ds}">${day}</button>`;
    }
    return `
      <div class="card">
        <div class="cal-head">
          <button data-act="calNav" data-n="-1" aria-label="Vorige maand">‹</button>
          <div class="center"><h2>${MONTHS[m - 1]} ${y}</h2>${ui.calMonth !== today.slice(0, 7) ? '<button class="link small" data-act="calToday">naar vandaag</button>' : ''}</div>
          <button data-act="calNav" data-n="1" aria-label="Volgende maand">›</button>
        </div>
        <div class="cal">${cells}</div>
        <div class="legend">
          <span><i class="lg" style="background:var(--c-mens)"></i>Menstruatie</span>
          <span><i class="lg" style="border:2px dashed var(--c-mens)"></i>Verwacht</span>
          ${fert ? '<span><i class="lg fert" style="background:#e4ecdc"></i>Vruchtbaar</span>' : ''}
          <span><i class="lg" style="background:var(--c-lut);width:6px;height:6px"></i>Check-in</span>
        </div>
        <div class="legend" style="margin-top:6px">${Object.keys(T.phases).map(p => `<span><i class="lg" style="background:${phaseColor(p)};height:4px;border-radius:2px"></i>${T.phases[p].name}</span>`).join('')}</div>
      </div>
      <p class="small muted center">Tik op een dag om je menstruatie aan te passen of een check-in te doen.</p>`;
  }
  actions.calNav = el => {
    const [y, m] = ui.calMonth.split('-').map(Number);
    ui.calMonth = new Date(Date.UTC(y, m - 1 + Number(el.dataset.n), 1)).toISOString().slice(0, 7);
    rerender();
  };
  actions.calToday = () => { ui.calMonth = null; rerender(); };
  actions.day = el => {
    const ds = el.dataset.d;
    const today = C.todayStr();
    const info = C.dayInfo(S.data, ds, today);
    const log = S.data.logs[ds];
    const future = ds > today;
    const bits = log ? [log.flow && log.flow !== 'geen' ? T.flow.find(f => f.id === log.flow).label : null, log.pain != null ? 'pijn ' + log.pain : null, ...(log.symptoms || []), ...(log.moods || [])].filter(Boolean) : [];
    openSheet(`
      <h2>${esc(nlDateLong(ds))}</h2>
      ${info.phase ? `<p>${pill(info.phase)}${info.predicted ? ' <span class="small muted">verwacht</span>' : ''}</p>` : ''}
      <div class="setting"><div><b>Menstruatiedag</b><div class="small muted">${future ? 'Je kunt alleen dagen tot en met vandaag invullen.' : 'Zet aan als je op deze dag ongesteld was.'}</div></div>
        <label class="toggle"><input type="checkbox" data-change="togglePeriodDay" data-d="${ds}" ${info.isPeriod ? 'checked' : ''} ${future && !info.isPeriod ? 'disabled' : ''}><span></span></label></div>
      ${bits.length ? `<div class="chips" style="margin-top:8px">${bits.map(b => `<span class="chip static">${esc(b)}</span>`).join('')}</div>` : ''}
      ${log && log.note ? `<p class="muted" style="margin-top:8px">${esc(log.note)}</p>` : ''}
      ${future ? '' : `<button class="btn" style="margin-top:12px" data-act="checkin" data-date="${ds}">${log ? 'Check-in aanpassen' : 'Check-in voor deze dag'}</button>`}`);
  };
  changes.togglePeriodDay = el => {
    const set = new Set(S.data.periodDays);
    if (el.checked) set.add(el.dataset.d); else set.delete(el.dataset.d);
    S.data.periodDays = Array.from(set).sort();
    save();
    rerender();
  };

  // ---------- Samen (haar kant) ----------
  function viewSamen() {
    const d = S.data;
    const sh = d.settings.share;
    const linked = ui.links.length > 0;
    let html = '';
    if (S.demo) html += '<div class="notice">Synchronisatie is niet ingesteld. Het lijstje werkt alleen op dit toestel.</div>';
    else if (!linked) {
      html += `<div class="card"><h3>Koppel je partner</h3><p class="muted">Je partner maakt een eigen account aan in Getij en kiest "Ik ben partner". Daarna vult die jouw code in. Jij bepaalt wat er gedeeld wordt.</p><button class="btn" data-act="invite">Koppelcode maken</button></div>`;
    } else {
      // Berichten
      html += `<div class="card"><h3>Berichtjes</h3>
        ${ui.msgs.length ? ui.msgs.slice(0, 8).map(m => `<div class="msg ${m.from_id === S.user.id ? 'mine' : ''}"><div class="bubble">${esc(m.text)}<div class="t">${timeAgo(m.created_at)}</div></div></div>`).join('') : '<p class="muted">Nog geen berichtjes.</p>'}
        <div class="chips" style="margin-top:10px">${T.herReplies.map(r => `<button class="chip" data-act="sendMsg" data-text="${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <div class="row" style="margin-top:10px"><label class="field grow" style="margin:0"><input id="msgText" maxlength="200" placeholder="Stuur een berichtje…"></label><button class="btn small" data-act="sendTyped">Stuur</button></div>
      </div>`;
    }
    // Lijstje
    html += listCard(S.user.id, 'Ons lijstje', 'Handig voor je menstruatie: tampons, pijnstillers, chocolade. Je partner kan meekijken en afvinken.');
    // Handleiding
    html += `<div class="card"><div class="row between"><h3>Mijn handleiding</h3><button class="link" data-act="manualSheet">Aanpassen</button></div>
      <p class="small muted">Wat helpt jou per fase, en wat liever niet? ${linked && sh.manual ? 'Je partner ziet de handleiding van je huidige fase.' : ''}</p>
      ${Object.keys(T.phases).map(p => {
        const m = d.manual[p] || { helps: [], avoid: [] };
        if (!m.helps.length && !m.avoid.length) return '';
        return `<div style="margin-top:10px">${pill(p)}<div class="chips" style="margin-top:6px">${m.helps.map(x => `<span class="chip static">✓ ${esc(x)}</span>`).join('')}${m.avoid.map(x => `<span class="chip static avoid">✕ ${esc(x)}</span>`).join('')}</div></div>`;
      }).join('') || '<p class="muted" style="margin-top:8px">Nog leeg. Tik op Aanpassen; er staan voorbeelden klaar.</p>'}
    </div>`;
    // Delen
    if (!S.demo) {
      html += `<div class="card"><h3>Wat ziet je partner?</h3>
        <div class="setting"><div><b>Delen aan</b><div class="small muted">Uit = je partner ziet tijdelijk niets.</div></div>${toggle('setting', 'sharing', d.settings.sharing)}</div>
        ${d.settings.sharing ? `
        <div class="setting"><div><b>Fase</b><div class="small muted">Altijd gedeeld zolang delen aan staat.</div></div><span class="small muted">aan</span></div>
        <div class="setting"><div><b>Verwachte menstruatie</b><div class="small muted">Datum, aftelling en de komende dagen.</div></div>${toggle('share', 'forecast', sh.forecast)}</div>
        <div class="setting"><div><b>Wat ik nodig heb</b></div>${toggle('share', 'needs', sh.needs)}</div>
        <div class="setting"><div><b>Mijn handleiding</b></div>${toggle('share', 'manual', sh.manual)}</div>
        <div class="setting"><div><b>Energie en stemming van vandaag</b><div class="small muted">Alleen wat je vandaag invult, nooit klachten of notities.</div></div>${toggle('share', 'today', sh.today)}</div>
        <div class="setting"><div><b>Ons lijstje</b></div>${toggle('share', 'list', sh.list)}</div>` : ''}
        <p class="small muted" style="margin-top:8px">Klachten, pijn, bloedverlies, notities en je geschiedenis worden nooit gedeeld.</p>
        ${linked ? `<button class="btn small danger" style="margin-top:6px" data-act="unlink">Koppeling verbreken</button>` : ''}
      </div>`;
    }
    return html;
  }
  function listCard(ownerId, title, sub) {
    const open = ui.list.filter(i => !i.done), done = ui.list.filter(i => i.done);
    return `<div class="card"><h3>${esc(title)}</h3><p class="small muted">${esc(sub)}</p>
      ${[...open, ...done].map((it, i) => `<div class="li ${it.done ? 'done' : ''}"><button class="box" data-act="listToggle" data-id="${esc(it.id)}">${it.done ? '✓' : ''}</button><span>${esc(it.text)}</span></div>`).join('') || ''}
      <div class="row" style="margin-top:10px"><label class="field grow" style="margin:0"><input id="listText" maxlength="80" placeholder="Toevoegen…"></label><button class="btn small" data-act="listAdd">+</button></div>
      <div class="chips" style="margin-top:10px">${T.listSuggestions.filter(x => !ui.list.some(i => i.text === x && !i.done)).slice(0, 5).map(x => `<button class="chip" data-act="listQuick" data-text="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>
      ${done.length ? '<button class="link small" style="margin-top:10px" data-act="listClear">Afgevinkte items wissen</button>' : ''}
    </div>`;
  }
  async function listAdd(text) {
    const owner = ownerIdForList();
    if (!text || !owner) return;
    try {
      await S.listAdd(owner, text);
      ui.list = await S.listItems(owner);
      if (S.profile.role === 'partner') renderPartner(); else rerender();
      if (partnerId()) S.notifyNow(partnerId(), 'Nieuw op jullie lijstje', text);
    } catch (e) { toast('Toevoegen lukte niet'); }
  }
  actions.listAdd = () => { const el = document.getElementById('listText'); listAdd(el.value.trim().slice(0, 80)); };
  actions.listQuick = el => listAdd(el.dataset.text);
  actions.listToggle = async el => {
    const it = ui.list.find(i => String(i.id) === el.dataset.id);
    if (!it) return;
    await S.listToggle(it);
    ui.list = await S.listItems(ownerIdForList());
    if (S.profile.role === 'partner') renderPartner(); else rerender();
  };
  actions.listClear = async () => {
    await S.listClearDone(ownerIdForList());
    ui.list = await S.listItems(ownerIdForList());
    if (S.profile.role === 'partner') renderPartner(); else rerender();
  };
  async function sendMsg(text) {
    const to = partnerId();
    if (!text || !to) return;
    try {
      await S.sendMessage(to, text);
      S.notifyNow(to, myName() || 'Getij', text);
      ui.msgs = await S.messages();
      toast('Verstuurd');
      if (S.profile.role === 'partner') renderPartner(); else rerender();
    } catch (e) { toast('Versturen lukte niet: ' + (e.message || e)); }
  }
  actions.sendMsg = el => sendMsg(el.dataset.text);
  actions.sendTyped = () => { const el = document.getElementById('msgText'); sendMsg(el.value.trim().slice(0, 200)); };

  // Handleiding bewerken
  let manDraft = null, manPhase = 'menstruatie';
  actions.manualSheet = () => { manDraft = JSON.parse(JSON.stringify(S.data.manual)); renderManual(); };
  function renderManual() {
    const m = manDraft[manPhase] || { helps: [], avoid: [] };
    const sug = T.manualSuggestions[manPhase];
    openSheet(`
      <h2>Mijn handleiding</h2>
      <div class="chips" style="margin-bottom:14px">${Object.keys(T.phases).map(p => `<button class="chip ${p === manPhase ? 'on' : ''}" data-act="manPhase" data-p="${p}">${T.phases[p].name}</button>`).join('')}</div>
      <div class="manual-col">
        <h4>Dit helpt mij</h4>
        <div class="chips">${m.helps.map((x, i) => `<span class="chip">${esc(x)}<span class="x" data-act="manDel" data-k="helps" data-i="${i}">✕</span></span>`).join('')}</div>
        <div class="row" style="margin-top:8px"><label class="field grow" style="margin:0"><input id="manHelp" maxlength="60" placeholder="Bijv. een warme kruik"></label><button class="btn small soft" data-act="manAdd" data-k="helps">+</button></div>
        <h4>Liever niet</h4>
        <div class="chips">${m.avoid.map((x, i) => `<span class="chip avoid">${esc(x)}<span class="x" data-act="manDel" data-k="avoid" data-i="${i}">✕</span></span>`).join('')}</div>
        <div class="row" style="margin-top:8px"><label class="field grow" style="margin:0"><input id="manAvoid" maxlength="60" placeholder="Bijv. grote plannen"></label><button class="btn small soft" data-act="manAdd" data-k="avoid">+</button></div>
        ${sug.helps.length || sug.avoid.length ? `<h4>Ideeën</h4><div class="chips">${sug.helps.filter(x => !m.helps.includes(x)).map(x => `<button class="chip" data-act="manSug" data-k="helps" data-v="${esc(x)}">+ ${esc(x)}</button>`).join('')}${sug.avoid.filter(x => !m.avoid.includes(x)).map(x => `<button class="chip avoid" style="border-style:dashed" data-act="manSug" data-k="avoid" data-v="${esc(x)}">+ ✕ ${esc(x)}</button>`).join('')}</div>` : ''}
      </div>
      <button class="btn" style="margin-top:18px" data-act="manSave">Opslaan</button>`, true);
  }
  actions.manPhase = el => { manPhase = el.dataset.p; renderManual(); };
  actions.manAdd = el => {
    const k = el.dataset.k;
    const v = document.getElementById(k === 'helps' ? 'manHelp' : 'manAvoid').value.trim().slice(0, 60);
    if (v) { manDraft[manPhase] = manDraft[manPhase] || { helps: [], avoid: [] }; manDraft[manPhase][k].push(v); }
    renderManual();
  };
  actions.manSug = el => { manDraft[manPhase][el.dataset.k].push(el.dataset.v); renderManual(); };
  actions.manDel = el => { manDraft[manPhase][el.dataset.k].splice(+el.dataset.i, 1); renderManual(); };
  actions.manSave = () => { S.data.manual = manDraft; save(); closeSheet(); rerender(); toast('Handleiding opgeslagen'); };

  // ---------- Inzicht ----------
  function energyChart(pat, len) {
    const pts = [];
    for (let d = 1; d <= len; d++) {
      const v = C.expectedEnergy(pat, d);
      if (v) pts.push([d, (() => { const vals = [d - 1, d, d + 1].flatMap(x => pat.energyByDay[x] || []); return C.mean(vals); })()]);
    }
    if (pts.length < 4) return '';
    const W = 320, H = 120, px = d => 10 + (d - 1) / (len - 1) * (W - 20), py = v => H - 14 - (v - 1) / 4 * (H - 30);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join(' ');
    const st = C.stats(S.data);
    let bands = '';
    for (let d = 1; d <= len; d++) bands += `<rect x="${px(d) - (W - 20) / (len - 1) / 2}" y="${H - 8}" width="${(W - 20) / (len - 1)}" height="6" fill="${phaseColor(C.phaseFor(d, len, st.periodLen))}"/>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}"><text x="10" y="12" font-size="10" fill="var(--muted)">😄</text><text x="10" y="${H - 14}" font-size="10" fill="var(--muted)">😩</text>${bands}<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="range-lbl"><span>dag 1</span><span>dag ${len}</span></div>`;
  }
  function viewInsights() {
    const st = C.stats(S.data);
    const pat = C.patterns(S.data);
    const lens = st.cycleLengths.slice(-8);
    const maxL = Math.max(35, ...lens);
    let html = `
      <div class="card">
        <h3>Jouw cyclus</h3>
        <div class="stat-grid">
          <div class="stat"><b>${st.cycleLen}</b><span>dagen per cyclus (gewogen gemiddelde)</span></div>
          <div class="stat"><b>${st.periodLen}</b><span>dagen menstruatie gemiddeld</span></div>
          <div class="stat"><b>${st.shortest ? st.shortest + '–' + st.longest : '–'}</b><span>kortste – langste</span></div>
          <div class="stat"><b>${st.basedOn}</b><span>${st.basedOn === 1 ? 'cyclus' : 'cycli'} als basis</span></div>
        </div>
        <p class="small muted" style="margin-top:10px">${esc(T.confidence[st.confidence])} Recente cycli tellen zwaarder mee.</p>
      </div>`;
    if (lens.length) html += `<div class="card"><h3>Lengte van je laatste cycli</h3><div class="bars">${lens.map(l => `<div style="height:${Math.round(l / maxL * 100)}%"><span>${l}</span></div>`).join('')}</div></div>`;
    if (pat.insights.length) html += `<div class="card"><h3>Jouw patronen</h3><ul class="tips">${pat.insights.map(i => `<li>${esc(i.text)}</li>`).join('')}</ul></div>`;
    const chart = energyChart(pat, st.cycleLen);
    if (chart) html += `<div class="card"><h3>Energie door je cyclus</h3>${chart}</div>`;
    const phaseRows = Object.keys(T.phases).filter(p => pat.byPhase[p] && Object.keys(pat.byPhase[p].items).length).map(p => {
      const top = Object.entries(pat.byPhase[p].items).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return `<div style="margin-bottom:12px">${pill(p)}<div class="chips" style="margin-top:8px">${top.map(([k, n]) => `<span class="chip static">${esc(k)} · ${n}×</span>`).join('')}</div></div>`;
    });
    html += `<div class="card"><h3>Wat je vaak voelt per fase</h3>${phaseRows.length ? phaseRows.join('') : '<p class="muted">Doe een paar check-ins, dan zie je hier welke klachten en stemmingen bij welke fase horen.</p>'}</div>`;
    html += `<div class="card"><h3>Voor de huisarts</h3><p class="muted small">Een overzicht van je laatste cycli met een klachtenkalender, pijnscores en notities. Handig om mee te nemen naar een afspraak, of om als PDF te bewaren.</p><button class="btn soft" data-act="report">Overzicht maken</button></div>`;
    const notes = Object.entries(S.data.logs).filter(([, l]) => l.note).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 10);
    if (notes.length) html += `<div class="card"><h3>Dagboek</h3>${notes.map(([d, l]) => `<div class="hist" style="display:block"><b class="small">${nlDate(d, true)}</b><div class="muted">${esc(l.note)}</div></div>`).join('')}</div>`;
    const ps = st.periods.slice().reverse();
    html += `<div class="card"><div class="row between"><h3>Geschiedenis</h3><button class="link" data-act="addPastSheet">+ Toevoegen</button></div>
      ${ps.length ? ps.slice(0, 24).map((p, i) => {
        const next = ps[i - 1];
        const cl = next ? C.diffDays(p.start, next.start) : null;
        return `<div class="hist"><span>${nlDate(p.start)} ${p.start.slice(0, 4)} – ${nlDate(p.end)}</span><span class="muted">${dagen(p.days)}${cl ? ' · cyclus ' + cl : ''}</span></div>`;
      }).join('') : '<p class="muted">Nog niets ingevuld.</p>'}</div>`;
    return html;
  }
  actions.addPastSheet = () => {
    const today = C.todayStr();
    openSheet(`
      <h2>Eerdere menstruatie toevoegen</h2>
      <label class="field">Eerste dag<input type="date" id="pastStart" max="${today}"></label>
      <label class="field">Aantal dagen<input type="number" id="pastLen" min="1" max="12" value="${C.stats(S.data).periodLen}" inputmode="numeric"></label>
      <button class="btn" data-act="addPast">Toevoegen</button>`);
  };
  actions.addPast = () => {
    const s = document.getElementById('pastStart').value;
    const n = Math.min(12, Math.max(1, parseInt(document.getElementById('pastLen').value, 10) || 5));
    if (!s) return toast('Kies een datum');
    S.data.periodDays = C.startPeriod(S.data, s, n);
    save();
    closeSheet();
    rerender();
    toast('Toegevoegd');
  };
  actions.report = () => {
    const el = document.createElement('div');
    el.id = 'report';
    el.innerHTML = `<div class="bar"><button class="btn small ghost" data-act="reportClose" style="color:#b9644c">Sluiten</button><button class="btn small" data-act="reportPrint">Afdrukken / PDF</button></div>${window.Report.build(S.data, myName())}`;
    document.body.appendChild(el);
  };
  actions.reportClose = () => { const r = document.getElementById('report'); if (r) r.remove(); };
  actions.reportPrint = () => {
    document.body.classList.add('printing');
    setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 50);
  };

  // ---------- Instellingen ----------
  function viewSettings() {
    const st = S.data.settings;
    const n = st.notify;
    return `
      <div class="card">
        <h3>Meldingen</h3>
        <div id="pushBox"><p class="muted small">Even kijken…</p></div>
        <div class="setting"><div><b>Menstruatie</b><div class="small muted">2 dagen van tevoren en op de verwachte dag.</div></div>${toggle('notify', 'period', n.period)}</div>
        <div class="setting"><div><b>Begin luteale fase</b><div class="small muted">Seintje als de week voor je menstruatie begint.</div></div>${toggle('notify', 'pms', n.pms)}</div>
        <div class="setting"><div><b>Dagelijkse check-in</b><div class="small muted">Elke avond een korte herinnering.</div></div>${toggle('notify', 'checkin', n.checkin)}</div>
        ${n.checkin ? `<div class="setting"><div><b>Tijdstip check-in</b></div><input type="time" value="${esc(n.checkinTime)}" data-change="checkinTime" style="padding:8px;border:1.5px solid var(--line);border-radius:10px;background:var(--input)"></div>` : ''}
        <div class="setting"><div><b>Discrete meldingen</b><div class="small muted">Toont alleen "Getij: je hebt een herinnering".</div></div>${toggle('notify', 'discreet', n.discreet)}</div>
        <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
        <p class="muted small">Liever in je agenda? Zet je verwachte menstruaties met een herinnering in de agenda van je iPhone.</p>
        <button class="btn ghost" data-act="ics">Zet in mijn agenda</button>
      </div>
      <div class="card">
        <h3>Voorspelling</h3>
        <div class="setting"><div><b>Vruchtbare dagen tonen</b><div class="small muted">Staat standaard uit. Een kalenderschatting, geen anticonceptie.</div></div>${toggle('setting', 'fertility', st.fertility)}</div>
        <div class="setting"><div><b>Standaard cycluslengte</b><div class="small muted">Gebruikt zolang er nog geen volledige cycli zijn.</div></div>
          <input type="number" min="15" max="60" value="${st.defaultCycle}" data-change="num" data-k="defaultCycle" style="width:70px;padding:8px;border:1.5px solid var(--line);border-radius:10px;text-align:center;background:var(--input)"></div>
        <div class="setting"><div><b>Standaard menstruatieduur</b></div>
          <input type="number" min="1" max="12" value="${st.defaultPeriod}" data-change="num" data-k="defaultPeriod" style="width:70px;padding:8px;border:1.5px solid var(--line);border-radius:10px;text-align:center;background:var(--input)"></div>
      </div>
      <div class="card">
        <h3>Weergave en privacy</h3>
        <div class="setting"><div><b>Thema</b></div><div class="seg" style="width:200px">${['auto', 'licht', 'donker'].map(t => `<button class="${(st.theme || 'auto') === t ? 'on' : ''}" data-act="theme" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
        <div class="setting"><div><b>Pincode</b><div class="small muted">Vraagt om een code bij openen en na 1 minuut op de achtergrond.</div></div>
          ${localStorage.getItem('getij:pin') ? '<button class="btn small ghost" data-act="pinOff">Uitzetten</button>' : '<button class="btn small soft" data-act="pinOn">Instellen</button>'}</div>
        <button class="btn ghost" style="margin-top:8px" data-act="privacy">Wat gebeurt er met mijn gegevens?</button>
      </div>
      <div class="card">
        <h3>Gegevens</h3>
        <button class="btn soft" data-act="pickFile" data-kind="flo" style="margin-bottom:8px">Importeren uit Flo</button>
        <button class="btn ghost" data-act="backup" style="margin-bottom:8px">Back-up downloaden</button>
        <button class="btn ghost" data-act="pickFile" data-kind="backup">Back-up terugzetten</button>
        <input type="file" id="fileIn" accept=".json,.txt,application/json,text/plain" style="display:none">
      </div>
      <div class="card">
        <h3>Account</h3>
        <p class="muted small">${S.demo ? 'Demomodus (geen account)' : esc(S.user.email)}</p>
        ${S.demo ? '' : '<button class="btn ghost" data-act="logout" style="margin-bottom:8px">Uitloggen</button>'}
        <button class="btn danger" data-act="deleteAccount">Account en alle gegevens verwijderen</button>
      </div>
      <p class="small muted center" style="padding:0 10px">Getij v2 · ${esc(T.disclaimer)}</p>`;
  }
  // Meldingenblok (asynchroon gevuld)
  async function refreshPushBox() {
    const el = document.getElementById('pushBox');
    if (!el) return;
    if (S.demo) { el.innerHTML = '<p class="muted small">Pushmeldingen werken pas als synchronisatie is ingesteld.</p>'; return; }
    const st = P.state();
    ui.pushOn = await P.isSubscribed().catch(() => false);
    let h;
    if (st === 'install') h = '<div class="notice">Pushmeldingen werken op de iPhone alleen als Getij op je beginscherm staat. Open Getij in Safari, tik op het deelicoon en kies <b>Zet op beginscherm</b>. Open daarna Getij vanaf je beginscherm.</div>';
    else if (st === 'unsupported') h = '<div class="notice">Dit toestel ondersteunt geen webmeldingen. Gebruik de agenda-optie hieronder.</div>';
    else if (st === 'denied') h = '<div class="notice">Meldingen zijn geblokkeerd. Zet ze aan via iPhone-instellingen → Meldingen → Getij.</div>';
    else if (ui.pushOn) h = '<p class="small" style="color:var(--c-ovu);font-weight:600">✓ Meldingen staan aan op dit toestel</p><div class="row"><button class="btn small soft" data-act="pushTest">Testmelding</button><button class="btn small ghost" data-act="pushOff">Uitzetten</button></div>';
    else h = '<button class="btn" data-act="pushOn">Meldingen aanzetten</button>';
    el.innerHTML = h;
  }
  actions.pushOn = async () => {
    try {
      await P.enable();
      localStorage.setItem('getij:push', '1');
      ui.pushOn = true;
      await replan();
      toast('Meldingen staan aan');
      if (S.profile.role === 'partner') renderPartner(); else refreshPushBox();
    } catch (e) { toast(e.message || String(e)); }
  };
  actions.pushOff = async () => {
    try { await P.disable(); } catch (e) { /* stil */ }
    localStorage.removeItem('getij:push');
    await S.replaceReminders([]).catch(() => {});
    ui.pushOn = false;
    toast('Meldingen staan uit');
    if (S.profile.role === 'partner') renderPartner(); else refreshPushBox();
  };
  actions.pushTest = async () => {
    await S.notifyNow(S.user.id, 'Getij werkt 🌊', 'Zo zien je herinneringen eruit.');
    toast('Testmelding verstuurd. Hij komt binnen een paar seconden binnen.');
  };
  changes.setting = el => { S.data.settings[el.dataset.k] = el.checked; save(); rerender(); };
  changes.share = el => { S.data.settings.share[el.dataset.k] = el.checked; save(); toast('Opgeslagen'); };
  changes.notify = el => { S.data.settings.notify[el.dataset.k] = el.checked; save(); rerender(); };
  changes.checkinTime = el => { S.data.settings.notify.checkinTime = el.value; save(); };
  changes.num = el => {
    const v = parseInt(el.value, 10);
    if (!v) return;
    S.data.settings[el.dataset.k] = v;
    save();
    toast('Opgeslagen');
  };
  actions.theme = el => {
    if (S.data) { S.data.settings.theme = el.dataset.t; save(); }
    applyTheme(el.dataset.t);
    if (S.profile && S.profile.role === 'partner') renderPartner(); else rerender();
  };
  actions.pinOn = () => showLock('set1');
  actions.pinOff = () => { localStorage.removeItem('getij:pin'); toast('Pincode uitgezet'); rerender(); };
  actions.privacy = () => openSheet(`
    <h2>Wat gebeurt er met mijn gegevens?</h2>
    <ul class="tips">
      <li><b>Waar:</b> in een eigen database (Supabase) in Frankfurt, EU. Verbinding altijd versleuteld.</li>
      <li><b>Wie kan je cyclus zien:</b> alleen jij. De database weigert ieder ander account, ook je partner.</li>
      <li><b>Je partner ziet alleen:</b> je fase en wat je onder Samen aanzet. Nooit klachten, pijn, bloedverlies, notities of je geschiedenis.</li>
      <li><b>Geen</b> advertenties, analytics, trackers of doorverkoop. De app laadt alleen de Supabase-bibliotheek.</li>
      <li><b>Meldingen:</b> de app plant ze zelf in. De server ziet alleen de meldingstekst, niet je cyclus. Met discrete meldingen staat er niets gevoeligs in.</li>
      <li><b>Op dit toestel:</b> een kopie om offline te werken. Met een pincode schermt je die af.</li>
      <li><b>Jouw regie:</b> download alles als back-up of verwijder je account en alle gegevens definitief.</li>
    </ul>
    <button class="btn" data-act="closeSheet">Duidelijk</button>`);
  actions.invite = async () => {
    try {
      const code = await S.createInvite();
      openSheet(`
        <h2>Partner koppelen</h2>
        <p>Laat je partner Getij openen, een account maken en kiezen voor <b>Ik ben partner</b>. Daarna vult die deze code in:</p>
        <div class="code">${esc(code)}</div>
        <p class="small muted">De code werkt 2 dagen en maar één keer. Jij bepaalt onder Samen wat je partner ziet.</p>
        <button class="btn" data-act="closeSheet">Klaar</button>`);
    } catch (e) { toast('Code maken lukte niet: ' + (e.message || e)); }
  };
  actions.unlink = async () => {
    const l = ui.links[0];
    if (!l || !confirm('Koppeling met je partner verbreken? Je partner ziet dan niets meer.')) return;
    try { await S.unlink(l); ui.links = []; rerender(); toast('Koppeling verbroken'); } catch (e) { toast('Lukte niet: ' + (e.message || e)); }
  };
  actions.logout = async () => {
    if (!confirm('Uitloggen?')) return;
    await S.replaceReminders([]).catch(() => {});
    await S.signOut();
    location.reload();
  };
  actions.deleteAccount = async () => {
    const w = prompt('Weet je het zeker? Al je gegevens worden definitief verwijderd. Typ VERWIJDER om door te gaan.');
    if ((w || '').trim().toUpperCase() !== 'VERWIJDER') return;
    try {
      try { await P.disable(); } catch (e) { /* stil */ }
      await S.deleteAccount();
      alert('Je account en gegevens zijn verwijderd.');
      location.reload();
    } catch (e) { toast('Verwijderen lukte niet: ' + (e.message || e)); }
  };
  actions.closeSheet = () => closeSheet();

  // Agenda (.ics)
  function makeICS(preds, title, desc) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Getij//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    preds.forEach(p => {
      lines.push('BEGIN:VEVENT', `UID:getij-${p.start}@getij.app`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${p.start.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${C.addDays(p.start, 1).replace(/-/g, '')}`,
        `SUMMARY:${title}`, `DESCRIPTION:${desc}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title} over 2 dagen`, 'TRIGGER:-P1DT15H', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  actions.ics = () => {
    const preds = C.predictions(S.data, 6);
    if (!preds.length) return toast('Vul eerst een menstruatie in');
    download('getij-herinneringen.ics', makeICS(preds, S.data.settings.notify.discreet ? 'Getij' : 'Menstruatie verwacht', 'Schatting van Getij'), 'text/calendar');
  };
  actions.backup = () => download(`getij-backup-${C.todayStr()}.json`, JSON.stringify(S.data, null, 2), 'application/json');

  // Bestand kiezen (Flo-import of back-up)
  let fileKind = 'flo';
  actions.pickFile = el => {
    fileKind = el.dataset.kind;
    const inp = document.getElementById('fileIn');
    inp.value = '';
    inp.onchange = () => inp.files[0] && inp.files[0].text().then(handleFile);
    inp.click();
  };
  function handleFile(text) {
    if (fileKind === 'backup') {
      let d;
      try { d = JSON.parse(text); } catch (e) { return toast('Dit is geen geldig back-upbestand'); }
      if (!d || !Array.isArray(d.periodDays)) return toast('Dit is geen back-up van Getij');
      if (!confirm('Back-up terugzetten? Je huidige gegevens worden vervangen.')) return;
      S.data = S.normalize(d);
      S.data.settings.onboarded = true;
      save();
      rerender();
      return toast('Back-up teruggezet');
    }
    const days = window.FloImport.parse(text);
    const periods = C.groupPeriods(days);
    if (!periods.length) {
      return openSheet(`<h2>Niets gevonden</h2><p>In dit bestand kon Getij geen menstruaties herkennen. Flo verandert soms de opbouw van de export. Bewaar het bestand, dan kan de import erop worden aangepast.</p><button class="btn" data-act="closeSheet">Oké</button>`);
    }
    const newDays = days.filter(d => !S.data.periodDays.includes(d));
    window._floDays = newDays;
    openSheet(`
      <h2>Import uit Flo</h2>
      <p><b>${periods.length}</b> menstruaties gevonden, van ${nlDate(periods[0].start)} ${periods[0].start.slice(0, 4)} tot ${nlDate(periods[periods.length - 1].start)} ${periods[periods.length - 1].start.slice(0, 4)}.</p>
      <p class="muted small">${newDays.length} nieuwe dagen worden toegevoegd. Wat je al had ingevuld blijft staan.</p>
      <button class="btn" data-act="floConfirm">Toevoegen</button>`);
  }
  actions.floConfirm = () => {
    S.data.periodDays = Array.from(new Set([...S.data.periodDays, ...(window._floDays || [])])).sort();
    save();
    closeSheet();
    rerender();
    toast('Geschiedenis geïmporteerd');
  };

  // ---------- Partner ----------
  let partnerTimer = null;
  function partnerFake() {
    const sh = ui.partner;
    if (!sh || sh.paused || !sh.known || !sh.lastStart) return null;
    const days = [];
    for (let d = sh.lastStart; d <= sh.lastEnd; d = C.addDays(d, 1)) days.push(d);
    return { periodDays: days, settings: { defaultCycle: sh.cycleLen, defaultPeriod: sh.periodLen } };
  }
  async function startPartner() {
    $tab.innerHTML = '';
    try {
      const links = (await S.links()).filter(l => l.partner_id === S.user.id);
      ui.links = links;
      if (!links.length) return renderPartnerJoin();
      await refreshPartner(true);
      replan();
      clearInterval(partnerTimer);
      partnerTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshPartner(); }, 60000);
    } catch (e) {
      $app.innerHTML = `<div class="hero"><h2>Laden lukte niet</h2><p class="muted">${esc(e.message || e)}</p><p class="small muted">Is het SQL-bestand voor versie 2 al uitgevoerd in Supabase?</p><button class="btn" data-act="reload">Opnieuw</button></div>`;
    }
  }
  async function refreshPartner(first) {
    if (!ui.links.length || !S.profile || S.profile.role !== 'partner') return;
    try {
      const owner = ui.links[0].owner_id;
      const prevNeeds = ui.partner && ui.partner.needs && ui.partner.needs.updatedAt;
      ui.partner = await S.fetchShare(owner);
      ui.msgs = await S.messages();
      ui.list = ui.partner && ui.partner.list ? await S.listItems(owner) : [];
      if ($sheet.innerHTML) return;
      const y = window.scrollY;
      renderPartner();
      if (!first) window.scrollTo(0, y);
      if (!first && ui.partner && ui.partner.needs && ui.partner.needs.updatedAt !== prevNeeds) toast('Ze heeft iets nieuws laten weten');
    } catch (e) { console.warn(e); }
  }
  function renderPartnerJoin(err) {
    $app.innerHTML = `
      <div class="hero">${logo()}<h1>Koppelen</h1><p class="muted">Vraag je partner om in Getij naar Samen → Koppelcode maken te gaan. Vul de code hier in.</p></div>
      <div class="card">
        <label class="field">Code<input id="joinCode" autocapitalize="characters" autocomplete="off" placeholder="ABCD2345" style="text-transform:uppercase;letter-spacing:.1em"></label>
        ${err ? `<div class="error">${esc(err)}</div>` : ''}
        <button class="btn" data-act="join">Koppelen</button>
      </div>
      <button class="btn ghost" data-act="logout">Uitloggen</button>`;
  }
  actions.join = async () => {
    const code = document.getElementById('joinCode').value.trim();
    if (!code) return;
    try { await S.acceptInvite(code); startPartner(); } catch (e) { renderPartnerJoin(e.message); }
  };

  function renderPartner() {
    const sh = ui.partner;
    const name = (sh && sh.name) || 'je partner';
    let html = `<div class="topbar"><div class="brand">Getij</div><span class="sync">voor ${esc(myName() || 'partner')}</span></div>`;
    const fake = partnerFake();
    if (!fake) {
      html += `<div class="card center"><h2>${esc(name)}</h2><p class="muted">${sh && sh.paused ? 'Ze deelt op dit moment even niets. Dat is helemaal oké.' : 'Er is nog niets gedeeld.'}</p></div>`;
    } else {
      const s = C.status(fake);
      const ph = T.phases[s.phase];
      const needs = sh.needs;
      let line;
      if (s.inPeriod) line = `${esc(name)} is ongesteld (dag ${C.diffDays(s.lastStart, s.today) + 1})`;
      else if (!sh.forecast) line = `${esc(name)} zit in de ${esc(ph.name.toLowerCase())}`;
      else if (s.late) line = `Menstruatie wat later dan verwacht`;
      else if (s.daysUntil <= 1) line = s.daysUntil === 0 ? 'Menstruatie verwacht vandaag' : 'Menstruatie verwacht morgen';
      else line = `Menstruatie over ongeveer ${dagen(s.daysUntil)}`;
      html += `<div class="hero-card">${window.Illus.scene(s.phase, 360, 200)}<div class="hero-in"><div class="hero-g">Hoi${myName() ? ' ' + esc(myName()) : ''}, zo gaat het bij ${esc(name)}</div><div class="hero-p">${esc(ph.name)}</div><div class="hero-s">${esc(ph.season)} · ${esc(ph.short)}</div></div></div>`;
      html += `
        <div class="card">
          <div class="ring-wrap">${ring(s)}
            <div class="ring-center"><div class="lbl">${sh.forecast ? 'cyclusdag' : 'fase'}</div><div class="big">${sh.forecast ? s.cycleDay : ph.icon}</div><div class="phase" style="color:${ph.color}">${esc(ph.name)}</div></div>
          </div>
          <p class="center" style="font-family:var(--serif);font-size:19px;margin:4px 0 0">${line}</p>
          <p class="center small muted">${esc(ph.short)}</p>
        </div>`;
      if (sh.forecast) html += `<div class="card"><h3>Komende dagen</h3>${forecastStrip(fake, null)}</div>`;
      if (sh.today && sh.today.date === C.todayStr() && (sh.today.energy || (sh.today.moods || []).length)) {
        html += `<div class="card"><h3>Vandaag bij ${esc(name)}</h3><div class="chips">${sh.today.energy ? `<span class="chip static">${T.energyFaces[sh.today.energy - 1]} Energie: ${T.energy[sh.today.energy - 1]}</span>` : ''}${(sh.today.moods || []).map(m => `<span class="chip static">${esc(m)}</span>`).join('')}</div></div>`;
      }
      if (needs) {
        html += `<div class="card">
          <h3>Wat ${esc(name)} nodig heeft</h3>
          ${needs.items && needs.items.length ? `<div class="chips">${needs.items.map(n => `<span class="chip static">${esc(n)}</span>`).join('')}</div>` : '<p class="muted">Ze heeft niets specifieks aangegeven. Vragen mag altijd.</p>'}
          ${needs.note ? `<p class="needs-note">“${esc(needs.note)}”</p>` : ''}
          ${needs.updatedAt ? `<p class="small muted">Bijgewerkt ${timeAgo(needs.updatedAt)}</p>` : ''}
        </div>`;
      }
      // Reageren
      html += `<div class="card"><h3>Laat iets weten</h3>
        <div class="chips">${T.partnerReplies.map(r => `<button class="chip" data-act="sendMsg" data-text="${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <div class="row" style="margin-top:10px"><label class="field grow" style="margin:0"><input id="msgText" maxlength="200" placeholder="Eigen berichtje…"></label><button class="btn small" data-act="sendTyped">Stuur</button></div>
        ${ui.msgs.length ? `<div style="margin-top:12px">${ui.msgs.slice(0, 5).map(m => `<div class="msg ${m.from_id === S.user.id ? 'mine' : ''}"><div class="bubble">${esc(m.text)}<div class="t">${timeAgo(m.created_at)}</div></div></div>`).join('')}</div>` : ''}
      </div>`;
      html += missionsCard(s.phase, name);
      if (sh.list) html += listCard(ui.links[0].owner_id, 'Jullie lijstje', 'Wat er in huis moet zijn. Vink af wat je hebt gehaald.');
      const man = sh.manual && sh.manual[s.phase];
      if (man && (man.helps.length || man.avoid.length)) {
        html += `<div class="card"><h3>Haar handleiding · ${esc(ph.name)}</h3><div class="manual-col">
          ${man.helps.length ? `<h4>Dit helpt haar</h4><div class="chips">${man.helps.map(x => `<span class="chip static">✓ ${esc(x)}</span>`).join('')}</div>` : ''}
          ${man.avoid.length ? `<h4>Liever niet</h4><div class="chips">${man.avoid.map(x => `<span class="chip static avoid">✕ ${esc(x)}</span>`).join('')}</div>` : ''}
        </div></div>`;
      }
      html += `<div class="card">
          <div class="row between"><h3>${esc(ph.name)}</h3><span class="small muted">${esc(ph.season)}</span></div>
          <p>${esc(ph.body)}</p>
          <h3 style="margin-top:12px;font-size:15px">Zo kun je steunen</h3>
          <ul class="tips">${ph.partner.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>`;
      html += forYou(s.phase, true);
      html += `<div class="card"><h3>Snel begrijpen</h3>${T.learn.map(l => `<details class="learn"><summary>${esc(l.t)}</summary><p>${esc(l.b)}</p></details>`).join('')}</div>`;
      if (sh.forecast) {
        html += `<div class="card"><h3>Herinneringen</h3>
          <div id="pushBoxP">${pushBoxPartnerHtml()}</div>
          <p class="muted small" style="margin-top:10px">Of zet haar verwachte menstruaties in je agenda.</p>
          <button class="btn ghost" data-act="partnerIcs">Zet in mijn agenda</button></div>`;
        ui._partnerFake = fake;
      }
    }
    const settingsHtml = `<div class="card"><h3>Instellingen</h3>
      <div class="setting"><div><b>Thema</b></div><div class="seg" style="width:200px">${['auto', 'licht', 'donker'].map(t => `<button class="${(localStorage.getItem('getij:theme') || 'auto') === t ? 'on' : ''}" data-act="theme" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
      <button class="btn ghost" data-act="refreshPartnerBtn" style="margin:8px 0">Vernieuwen</button>
      <button class="btn ghost" data-act="partnerUnlink" style="margin-bottom:8px">Koppeling verbreken</button>
      <button class="btn ghost" data-act="logout" style="margin-bottom:8px">Uitloggen</button>
      <button class="btn danger" data-act="deleteAccount">Account verwijderen</button></div>`;
    const top = `<div class="topbar"><div class="brand">Getij</div><span class="sync">voor ${esc(myName() || 'partner')}</span></div>`;
    const pv = ui.pview || 'vandaag';
    if (pv === 'leren') html = top + viewLibrary(true);
    else if (pv === 'instellingen') html = top + settingsHtml;
    $app.innerHTML = `<div class="view">${html}</div>`;
    animateCount();
    const tabs = [['vandaag', 'Vandaag'], ['leren', 'Leren'], ['instellingen', 'Instellingen']];
    $tab.innerHTML = `<nav class="tabbar"><div class="inner">${tabs.map(([id, l]) => `<button class="tab ${pv === id ? 'on' : ''}" data-act="ptab" data-v="${id}"><svg viewBox="0 0 24 24">${ICONS[id === 'vandaag' ? 'samen' : id]}</svg>${l}</button>`).join('')}</div></nav>`;
  }
  actions.ptab = el => { ui.pview = el.dataset.v; renderPartner(); window.scrollTo(0, 0); };
  function missionsCard(phase, name) {
    const key = 'getij:missions:' + C.todayStr();
    let done = [];
    try { done = JSON.parse(localStorage.getItem(key)) || []; } catch (e) { done = []; }
    const list = T.missions[phase] || [];
    const day = Math.floor(Date.now() / 864e5);
    const pick = [0, 1, 2].map(i => list[(day + i) % list.length]).filter((x, i, a) => a.indexOf(x) === i);
    return `<div class="card"><div class="row between"><h3>Lief voor ${esc(name)} vandaag</h3><span class="small muted">${done.length}/${pick.length}</span></div>
      <p class="small muted">Drie kleine dingen die passen bij haar fase. Vink af wat je gedaan hebt: zij ziet dat je eraan dacht.</p>
      ${pick.map(m => `<div class="li ${done.includes(m) ? 'done' : ''}"><button class="box" data-act="mission" data-m="${esc(m)}">${done.includes(m) ? '✓' : ''}</button><span>${esc(m)}</span></div>`).join('')}
    </div>`;
  }
  actions.mission = async el => {
    const m = el.dataset.m;
    const key = 'getij:missions:' + C.todayStr();
    let done = [];
    try { done = JSON.parse(localStorage.getItem(key)) || []; } catch (e) { done = []; }
    if (done.includes(m)) return;
    done.push(m);
    localStorage.setItem(key, JSON.stringify(done));
    el.closest('.li').classList.add('done');
    el.textContent = '✓';
    toast('Lief van je 💛');
    const to = partnerId();
    if (to) { try { await S.sendMessage(to, '✓ ' + m); ui.msgs = await S.messages(); } catch (e) { /* stil */ } }
  };
  function pushBoxPartnerHtml() {
    const st = P.state();
    if (st === 'install') return '<div class="notice">Zet Getij op je beginscherm (Safari → deelicoon → Zet op beginscherm) om meldingen te krijgen als ze bijna ongesteld wordt of iets laat weten.</div>';
    if (st === 'denied' || st === 'unsupported') return '<p class="muted small">Meldingen zijn op dit toestel niet beschikbaar of geblokkeerd.</p>';
    if (ui.pushOn) return '<p class="small" style="color:var(--c-ovu);font-weight:600">✓ Meldingen staan aan: 2 dagen van tevoren, op de verwachte dag en bij berichtjes.</p><button class="btn small ghost" data-act="pushOff">Uitzetten</button>';
    return '<button class="btn" data-act="pushOn">Meldingen aanzetten</button>';
  }
  actions.refreshPartnerBtn = () => refreshPartner().then(() => toast('Bijgewerkt'));
  actions.partnerIcs = () => {
    const name = (ui.partner && ui.partner.name) || 'partner';
    download('getij-partner.ics', makeICS(C.predictions(ui._partnerFake, 6), `Menstruatie ${name} verwacht`, 'Schatting via Getij'), 'text/calendar');
  };
  actions.partnerUnlink = async () => {
    if (!ui.links.length || !confirm('Koppeling verbreken?')) return;
    await S.unlink(ui.links[0]);
    startPartner();
  };

  // ---------- Sheets ----------
  function openSheet(html, keepScroll) {
    const prev = $sheet.querySelector('.sheet');
    const top = keepScroll && prev ? prev.scrollTop : 0;
    $sheet.innerHTML = `<div class="sheet-bg" data-act="bgClose"><div class="sheet" role="dialog"><div class="grab"></div>${html}</div></div>`;
    const sh = $sheet.querySelector('.sheet');
    if (prev && keepScroll) { sh.style.animation = 'none'; sh.parentNode.style.animation = 'none'; sh.scrollTop = top; }
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() { clearInterval(breathTimer); $sheet.innerHTML = ''; document.body.style.overflow = ''; }
  actions.bgClose = (el, e) => { if (e.target === el) closeSheet(); };

  // ---------- Events ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = actions[el.dataset.act];
    if (!fn) return;
    if (el.dataset.act === 'bgClose' && e.target !== el) return;
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-change]');
    if (el && changes[el.dataset.change] && el.dataset.change !== 'ciPain') changes[el.dataset.change](el, e);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const id = e.target.id;
    const map = { listText: 'listAdd', msgText: 'sendTyped', needCustom: 'needAdd', manHelp: 'manAdd', manAvoid: 'manAdd' };
    if (map[id]) {
      e.preventDefault();
      const btn = e.target.closest('.row').querySelector('button');
      if (btn) btn.click();
    }
  });

  window.GetijApp = { startPartner, render, renderPartner, renderIntro, ui };
  boot();
})();
