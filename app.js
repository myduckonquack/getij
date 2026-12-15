// Getij · app
(function () {
  const C = window.Cycle;
  const T = window.CONTENT;
  const S = window.Store;
  const $app = document.getElementById('app');
  const $tab = document.getElementById('tabbar');
  const $sheet = document.getElementById('sheet');

  const ui = { view: 'vandaag', calMonth: null, partner: null, links: [] };
  const actions = {};
  const changes = {};

  // ---------- Hulpjes ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const MONTHS_S = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const WD = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  function nlDate(s, withDay) {
    const d = C.parseDate(s);
    return (withDay ? WD[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MONTHS_S[d.getUTCMonth()];
  }
  function nlDateLong(s) {
    const d = C.parseDate(s);
    return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  }
  function dagen(n) { return n === 1 ? '1 dag' : n + ' dagen'; }
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }
  function phaseColor(p) { return (T.phases[p] || {}).color || 'var(--muted)'; }
  function pill(p) {
    const ph = T.phases[p];
    return `<span class="phase-pill" style="background:${ph.color}">${esc(ph.name)}</span>`;
  }

  // Wat de partner te zien krijgt: alleen fase-informatie en "wat ik nodig heb"
  S.shareFn = function (data) {
    const name = (S.profile && S.profile.display_name) || '';
    const now = new Date().toISOString();
    if (!data.settings.sharing) return { paused: true, name, updatedAt: now };
    const s = C.status(data);
    return {
      name,
      known: s.known,
      lastStart: s.known ? s.lastStart : null,
      lastEnd: s.known ? s.lastEnd : null,
      cycleLen: s.stats.cycleLen,
      periodLen: s.stats.periodLen,
      needs: data.needs,
      updatedAt: now,
    };
  };

  // ---------- Opstarten ----------
  async function boot() {
    S.init();
    S.onSync = renderSync;
    let user = null;
    try { user = await S.currentUser(); } catch (e) { console.warn(e); }
    if (!user) return renderAuth();
    afterLogin();
  }

  async function afterLogin() {
    $app.innerHTML = '<p class="muted center" style="margin-top:40vh">Even laden…</p>';
    try {
      const profile = await S.loadProfile();
      if (!profile) return renderRole();
      if (profile.role === 'partner') return startPartner();
      await S.loadData();
      if (!S.data.settings.onboarded) return renderOnboarding();
      render();
    } catch (e) {
      $app.innerHTML = `<div class="hero"><h2>Dat ging mis</h2><p class="muted">${esc(e.message || e)}</p><button class="btn" data-act="reload">Opnieuw proberen</button></div>`;
    }
  }
  actions.reload = () => location.reload();

  // ---------- Inloggen ----------
  function logo() {
    return `<svg class="logo" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f3ddd3"/><path d="M14 58 C26 46 38 46 50 58 S74 70 86 58" stroke="#b9644c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M20 72 C30 64 40 64 50 72 S70 80 80 72" stroke="#d6a464" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="32" r="10" fill="#b9644c"/></svg>`;
  }
  let authMode = 'login';
  function renderAuth(err) {
    $tab.innerHTML = '';
    $app.innerHTML = `
      <div class="hero">${logo()}<h1>Getij</h1><p class="muted">Jouw cyclus, op jouw manier.</p></div>
      <div class="card">
        <div class="chips" style="margin-bottom:14px">
          <button class="chip ${authMode === 'login' ? 'on' : ''}" data-act="authMode" data-mode="login">Inloggen</button>
          <button class="chip ${authMode === 'signup' ? 'on' : ''}" data-act="authMode" data-mode="signup">Account maken</button>
        </div>
        <form id="authForm">
          <label class="field">E-mailadres<input type="email" name="email" autocomplete="email" required></label>
          <label class="field">Wachtwoord<input type="password" name="password" minlength="6" autocomplete="${authMode === 'login' ? 'current-password' : 'new-password'}" required></label>
          ${err ? `<div class="error">${esc(err)}</div>` : ''}
          <button class="btn" type="submit">${authMode === 'login' ? 'Inloggen' : 'Account maken'}</button>
        </form>
      </div>`;
    document.getElementById('authForm').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = e.target.querySelector('button');
      btn.disabled = true;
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
    try {
      await S.createProfile(roleChoice, name);
      afterLogin();
    } catch (e) { toast('Opslaan lukte niet: ' + (e.message || e)); }
  };

  // ---------- Onboarding ----------
  function renderOnboarding() {
    $tab.innerHTML = '';
    const today = C.todayStr();
    $app.innerHTML = `
      <div class="hero" style="padding-top:16px">${logo()}<h1>Even kennismaken</h1><p class="muted">Met deze drie dingen kan Getij meteen een eerste voorspelling maken.</p></div>
      <div class="card">
        <label class="field">Wanneer begon je laatste menstruatie?<input type="date" id="obStart" max="${today}" value="${today}"></label>
        <label class="field">Hoeveel dagen duurt je menstruatie meestal?<input type="number" id="obPeriod" min="1" max="12" value="5" inputmode="numeric"></label>
        <label class="field">Hoeveel dagen zit er meestal tussen het begin van twee menstruaties?<input type="number" id="obCycle" min="15" max="60" value="28" inputmode="numeric"></label>
        <p class="small muted">Weet je het niet precies? Laat 28 staan. Na een paar cycli rekent Getij met je echte gegevens. Je eerdere geschiedenis uit Flo kun je later importeren via Instellingen.</p>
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
    S.save();
    render();
  };

  // ---------- Hoofdscherm (zij) ----------
  function renderSync() {
    const el = document.getElementById('syncState');
    if (!el) return;
    const labels = { ok: 'Gesynchroniseerd', bezig: 'Opslaan…', offline: 'Offline · wordt later bewaard', fout: 'Sync mislukt · tik om opnieuw' };
    el.className = 'sync ' + S.syncState;
    el.innerHTML = `<i></i>${S.demo ? 'Alleen op dit toestel' : labels[S.syncState]}`;
  }
  actions.retrySync = () => S.push();

  function topbar(title) {
    return `<div class="topbar"><div class="brand">${esc(title || 'Getij')}</div><button class="sync" id="syncState" data-act="retrySync" style="border:0;background:none"></button></div>`;
  }

  function render() {
    const views = { vandaag: viewToday, kalender: viewCalendar, inzicht: viewInsights, instellingen: viewSettings };
    $app.innerHTML = topbar() + views[ui.view]();
    renderSync();
    renderTabs();
    if (ui.view === 'instellingen') loadLinks();
    window.scrollTo(0, 0);
  }

  const ICONS = {
    vandaag: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16"/>',
    kalender: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    inzicht: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
    instellingen: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  };
  function renderTabs() {
    const tabs = [['vandaag', 'Vandaag'], ['kalender', 'Kalender'], ['inzicht', 'Inzicht'], ['instellingen', 'Instellingen']];
    $tab.innerHTML = `<nav class="tabbar"><div class="inner">${tabs.map(([id, l]) => `<button class="tab ${ui.view === id ? 'on' : ''}" data-act="tab" data-v="${id}"><svg viewBox="0 0 24 24">${ICONS[id]}</svg>${l}</button>`).join('')}</div></nav>`;
  }
  actions.tab = el => { ui.view = el.dataset.v; render(); };

  // Cyclusring
  function ring(s) {
    const len = s.stats.cycleLen;
    const pl = s.stats.periodLen;
    const R = 112, CX = 135, CY = 135;
    const gap = len > 40 ? 0.6 : 1.2;
    let arcs = '';
    function pt(a, r) { const rad = (a - 90) * Math.PI / 180; return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)]; }
    for (let i = 1; i <= len; i++) {
      const a0 = (i - 1) / len * 360 + gap / 2, a1 = i / len * 360 - gap / 2;
      const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R);
      const ph = s.inPeriod && i <= (C.diffDays(s.lastStart, s.lastEnd) + 1) ? 'menstruatie' : C.phaseFor(i, len, pl);
      const past = i <= s.cycleDay;
      arcs += `<path d="M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}" stroke="${phaseColor(ph)}" stroke-width="20" fill="none" opacity="${past ? 1 : 0.35}"/>`;
    }
    const pos = Math.min(s.cycleDay, len) - 0.5;
    const [mx, my] = pt(pos / len * 360, R);
    arcs += `<circle cx="${mx}" cy="${my}" r="15" fill="#fff" stroke="var(--ink)" stroke-width="3"/>`;
    return `<svg viewBox="0 0 270 270" aria-hidden="true">${arcs}</svg>`;
  }

  function predictionLine(s) {
    if (s.inPeriod) {
      const d = C.diffDays(s.lastStart, s.today) + 1;
      return `Dag ${d} van je menstruatie`;
    }
    if (s.late) return `${dagen(s.late)} later dan verwacht`;
    if (s.daysUntil === 0) return 'Menstruatie verwacht vandaag';
    if (s.daysUntil === 1) return 'Menstruatie verwacht morgen';
    return `Menstruatie over ${dagen(s.daysUntil)}`;
  }

  function viewToday() {
    const d = S.data;
    const s = C.status(d);
    if (!s.known) {
      return `<div class="card center"><h2>Nog geen menstruatie ingevuld</h2><p class="muted">Vul je laatste menstruatie in, dan kan Getij voorspellen en uitleggen in welke fase je zit.</p><button class="btn" data-act="periodStartSheet">Menstruatie invullen</button></div>`;
    }
    const ph = T.phases[s.phase];
    const log = d.logs[s.today];
    const needs = d.needs || {};
    let html = `
      <div class="card">
        <div class="ring-wrap">${ring(s)}
          <div class="ring-center">
            <div class="lbl">cyclusdag</div>
            <div class="big">${s.cycleDay}</div>
            <div class="phase" style="color:${ph.color}">${esc(ph.name)}</div>
          </div>
        </div>
        <p class="center" style="font-family:var(--serif);font-size:19px;margin:4px 0 2px">${esc(predictionLine(s))}</p>
        <p class="center small muted">${s.inPeriod ? `Volgende verwacht rond ${nlDate(s.nextStart)}` : `Verwacht tussen ${nlDate(s.nextEarliest)} en ${nlDate(s.nextLatest)}`}</p>
        <div class="row" style="margin-top:12px">
          ${s.inPeriod
            ? '<button class="btn soft" data-act="periodEnd">Menstruatie gestopt</button>'
            : '<button class="btn soft" data-act="periodStartSheet">Ik ben ongesteld</button>'}
          <button class="btn" data-act="checkin" data-date="${s.today}">${log ? 'Check-in aanpassen' : 'Check-in'}</button>
        </div>
      </div>`;

    if (log) {
      const bits = [];
      if (log.flow && log.flow !== 'geen') bits.push((T.flow.find(f => f.id === log.flow) || {}).label);
      (log.symptoms || []).forEach(x => bits.push(x));
      (log.moods || []).forEach(x => bits.push(x));
      if (log.energy) bits.push('Energie: ' + T.energy[log.energy - 1]);
      if (bits.length || log.note) {
        html += `<div class="card"><h3>Vandaag genoteerd</h3><div class="chips">${bits.map(b => `<span class="chip static">${esc(b)}</span>`).join('')}</div>${log.note ? `<p class="muted" style="margin-top:10px">${esc(log.note)}</p>` : ''}</div>`;
      }
    }

    const shared = !S.demo && d.settings.sharing && ui.links.length;
    html += `
      <div class="card">
        <div class="row between"><h3>Wat ik nodig heb</h3><button class="link" data-act="needsSheet">Aanpassen</button></div>
        ${needs.items && needs.items.length ? `<div class="chips">${needs.items.map(n => `<span class="chip static">${esc(n)}</span>`).join('')}</div>` : '<p class="muted">Laat weten wat je fijn vindt: een kruik, rust, een knuffel…</p>'}
        ${needs.note ? `<p class="needs-note">“${esc(needs.note)}”</p>` : ''}
        <p class="small muted" style="margin-top:8px">${shared ? 'Je partner ziet dit.' : S.demo ? '' : d.settings.sharing ? 'Koppel je partner in Instellingen om dit te delen.' : 'Delen met je partner staat uit.'}</p>
      </div>`;

    html += `
      <div class="card">
        <div class="row between"><h3>${esc(ph.name)}</h3><span class="small muted">${esc(ph.season)}</span></div>
        <p>${esc(ph.body)}</p>
        <h3 style="margin-top:12px;font-size:15px">Wat je kan helpen</h3>
        <ul class="tips">${ph.self.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>`;

    if (d.settings.fertility) {
      html += `<div class="card"><h3>Vruchtbare dagen (schatting)</h3><p>${nlDate(s.fertileStart)} t/m ${nlDate(s.fertileEnd)}, eisprong rond ${nlDate(s.ovulation)}.</p><p class="small muted">Een schatting op basis van je cyclus, niet betrouwbaar als anticonceptie.</p></div>`;
    }
    html += `<p class="small muted center" style="padding:0 10px">${esc(T.disclaimer)}</p>`;
    return html;
  }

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
    const st = C.stats(S.data);
    S.data.periodDays = C.startPeriod(S.data, date, st.periodLen);
    S.save();
    closeSheet();
    render();
    toast('Opgeslagen. Sterkte, en lief zijn voor jezelf 🤍');
  };
  actions.periodEnd = () => {
    const today = C.todayStr();
    S.data.periodDays = C.endPeriodOn(S.data, today);
    S.save();
    render();
    toast('Menstruatie gestopt op ' + nlDate(today));
  };

  // ---------- Check-in ----------
  let draft = null;
  actions.checkin = el => openCheckin(el.dataset.date);
  function openCheckin(date) {
    const log = S.data.logs[date] || {};
    draft = { date, flow: log.flow || null, symptoms: [...(log.symptoms || [])], moods: [...(log.moods || [])], energy: log.energy || null, note: log.note || '' };
    renderCheckin();
  }
  function renderCheckin() {
    const d = draft;
    openSheet(`
      <h2>Check-in · ${esc(nlDateLong(d.date))}</h2>
      <section><div class="lbl">Bloeding</div><div class="chips">${T.flow.map(f => `<button class="chip ${d.flow === f.id ? 'on' : ''}" data-act="ciFlow" data-v="${f.id}">${f.label}</button>`).join('')}</div></section>
      <section><div class="lbl">Lichaam</div><div class="chips">${T.symptoms.map(x => `<button class="chip ${d.symptoms.includes(x) ? 'on' : ''}" data-act="ciMulti" data-k="symptoms" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></section>
      <section><div class="lbl">Stemming</div><div class="chips">${T.moods.map(x => `<button class="chip ${d.moods.includes(x) ? 'on' : ''}" data-act="ciMulti" data-k="moods" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></section>
      <section><div class="lbl">Energie</div><div class="energy">${T.energy.map((x, i) => `<button class="${d.energy === i + 1 ? 'on' : ''}" data-act="ciEnergy" data-v="${i + 1}"><b>${i + 1}</b>${x}</button>`).join('')}</div></section>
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
  actions.ciEnergy = el => { keepNote(); const v = +el.dataset.v; draft.energy = draft.energy === v ? null : v; renderCheckin(); };
  actions.ciSave = () => {
    keepNote();
    const d = draft;
    const entry = {};
    if (d.flow) entry.flow = d.flow;
    if (d.symptoms.length) entry.symptoms = d.symptoms;
    if (d.moods.length) entry.moods = d.moods;
    if (d.energy) entry.energy = d.energy;
    if (d.note.trim()) entry.note = d.note.trim();
    if (Object.keys(entry).length) S.data.logs[d.date] = entry; else delete S.data.logs[d.date];
    // Bloeding ingevuld? Dan telt het als menstruatiedag.
    if (['licht', 'gemiddeld', 'hevig'].includes(d.flow) && !S.data.periodDays.includes(d.date)) {
      S.data.periodDays = [...S.data.periodDays, d.date].sort();
    }
    S.save();
    closeSheet();
    render();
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
      <p class="muted">Kies wat je fijn zou vinden.${S.demo ? '' : ' Is je partner gekoppeld en staat delen aan? Dan ziet die dit meteen.'}</p>
      <div class="chips" style="margin:12px 0 16px">${all.map(x => `<button class="chip ${needsDraft.items.includes(x) ? 'on' : ''}" data-act="needToggle" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="row" style="margin-bottom:14px"><label class="field grow" style="margin:0"><input id="needCustom" placeholder="Iets anders…"></label><button class="btn small soft" data-act="needAdd">Toevoegen</button></div>
      <label class="field">Een berichtje erbij (optioneel)<textarea id="needNote" placeholder="Bijv. ik heb vandaag weinig energie, laten we rustig aan doen">${esc(needsDraft.note)}</textarea></label>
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
    S.save();
    closeSheet();
    render();
    toast('Opgeslagen');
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
    let cells = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(w => `<div class="wd">${w}</div>`).join('');
    for (let i = 0; i < startWd; i++) cells += '<div class="d out"></div>';
    for (let day = 1; day <= daysIn; day++) {
      const ds = `${ui.calMonth}-${String(day).padStart(2, '0')}`;
      const info = C.dayInfo(S.data, ds, today);
      const cls = ['d'];
      if (info.isPeriod) cls.push('period');
      else if (info.predicted) cls.push('pred');
      else if (fert && info.fertile) cls.push('fertile');
      if (fert && info.ovulation && !info.isPeriod) cls.push('ovu');
      if (ds === today) cls.push('today');
      if (S.data.logs[ds]) cls.push('logged');
      cells += `<button class="${cls.join(' ')}" data-act="day" data-d="${ds}">${day}</button>`;
    }
    return `
      <div class="card">
        <div class="cal-head">
          <button data-act="calNav" data-n="-1" aria-label="Vorige maand">‹</button>
          <h2>${MONTHS[m - 1]} ${y}</h2>
          <button data-act="calNav" data-n="1" aria-label="Volgende maand">›</button>
        </div>
        <div class="cal">${cells}</div>
        <div class="legend">
          <span><i class="lg" style="background:var(--c-mens)"></i>Menstruatie</span>
          <span><i class="lg" style="border:2px dashed var(--c-mens)"></i>Verwacht</span>
          ${fert ? '<span><i class="lg" style="background:#e4ecdc"></i>Vruchtbaar</span>' : ''}
          <span><i class="lg" style="background:var(--c-lut);width:6px;height:6px"></i>Check-in</span>
        </div>
      </div>
      <p class="small muted center">Tik op een dag om je menstruatie aan te passen of een check-in te doen.</p>`;
  }
  actions.calNav = el => {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + Number(el.dataset.n), 1));
    ui.calMonth = d.toISOString().slice(0, 7);
    render();
  };
  actions.day = el => {
    const ds = el.dataset.d;
    const today = C.todayStr();
    const info = C.dayInfo(S.data, ds, today);
    const log = S.data.logs[ds];
    const future = ds > today;
    openSheet(`
      <h2>${esc(nlDateLong(ds))}</h2>
      ${info.phase ? `<p>${pill(info.phase)}${info.predicted ? ' <span class="small muted">verwacht</span>' : ''}</p>` : ''}
      <div class="setting"><div><b>Menstruatiedag</b><div class="small muted">${future ? 'Je kunt alleen dagen tot en met vandaag invullen.' : 'Zet aan als je op deze dag ongesteld was.'}</div></div>
        <label class="toggle"><input type="checkbox" data-change="togglePeriodDay" data-d="${ds}" ${info.isPeriod ? 'checked' : ''} ${future && !info.isPeriod ? 'disabled' : ''}><span></span></label></div>
      ${log ? `<p class="muted small" style="margin-top:8px">Check-in: ${esc([...(log.symptoms || []), ...(log.moods || [])].join(', ') || 'ingevuld')}</p>` : ''}
      ${future ? '' : `<button class="btn" style="margin-top:10px" data-act="checkin" data-date="${ds}">${log ? 'Check-in aanpassen' : 'Check-in voor deze dag'}</button>`}`);
  };
  changes.togglePeriodDay = el => {
    const ds = el.dataset.d;
    const set = new Set(S.data.periodDays);
    if (el.checked) set.add(ds); else set.delete(ds);
    S.data.periodDays = Array.from(set).sort();
    S.save();
    render();
  };

  // ---------- Inzicht ----------
  function phaseOfPast(st, date) {
    let last = null;
    for (const p of st.periods) if (p.start <= date) last = p;
    if (!last) return null;
    if (date <= last.end) return 'menstruatie';
    const cd = C.diffDays(last.start, date) + 1;
    if (cd > st.cycleLen + 10) return null;
    return C.phaseFor(cd, st.cycleLen, st.periodLen);
  }
  function viewInsights() {
    const st = C.stats(S.data);
    const lens = st.cycleLengths.slice(-8);
    const maxL = Math.max(35, ...lens);
    let html = `
      <div class="card">
        <h3>Jouw cyclus</h3>
        <div class="stat-grid">
          <div class="stat"><b>${st.cycleLen}</b><span>dagen gemiddeld per cyclus</span></div>
          <div class="stat"><b>${st.periodLen}</b><span>dagen menstruatie gemiddeld</span></div>
          <div class="stat"><b>${st.basedOn}</b><span>${st.basedOn === 1 ? 'cyclus' : 'cycli'} als basis</span></div>
          <div class="stat"><b>${st.shortest ? st.shortest + '–' + st.longest : '–'}</b><span>kortste – langste</span></div>
        </div>
        ${st.basedOn < 3 ? '<p class="small muted" style="margin-top:10px">Na drie cycli worden de voorspellingen een stuk nauwkeuriger. Heb je je geschiedenis uit Flo? Importeer die via Instellingen.</p>' : ''}
      </div>`;
    if (lens.length) {
      html += `<div class="card"><h3>Lengte van je laatste cycli</h3><div class="bars">${lens.map(l => `<div style="height:${Math.round(l / maxL * 100)}%"><span>${l}</span></div>`).join('')}</div></div>`;
    }
    // Klachten per fase
    const counts = {};
    Object.entries(S.data.logs).forEach(([date, log]) => {
      const ph = phaseOfPast(st, date);
      if (!ph) return;
      counts[ph] = counts[ph] || {};
      [...(log.symptoms || []), ...(log.moods || [])].forEach(x => { counts[ph][x] = (counts[ph][x] || 0) + 1; });
    });
    const phaseRows = Object.keys(T.phases).filter(p => counts[p] && Object.keys(counts[p]).length).map(p => {
      const top = Object.entries(counts[p]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return `<div style="margin-bottom:12px">${pill(p)}<div class="chips" style="margin-top:8px">${top.map(([k, n]) => `<span class="chip static">${esc(k)} · ${n}×</span>`).join('')}</div></div>`;
    });
    html += `<div class="card"><h3>Wat je vaak voelt per fase</h3>${phaseRows.length ? phaseRows.join('') : '<p class="muted">Doe een paar check-ins, dan zie je hier welke klachten en stemmingen bij welke fase horen.</p>'}</div>`;
    // Geschiedenis
    const ps = st.periods.slice().reverse();
    html += `<div class="card"><div class="row between"><h3>Geschiedenis</h3><button class="link" data-act="addPastSheet">+ Toevoegen</button></div>
      ${ps.length ? ps.slice(0, 24).map((p, i) => {
        const next = ps[i - 1];
        const cl = next ? C.diffDays(p.start, next.start) : null;
        return `<div class="hist"><span>${nlDate(p.start)} ${p.start.slice(0, 4)} – ${nlDate(p.end)}</span><span class="muted">${dagen(p.days)}${cl ? ' · cyclus ' + cl : ''}</span></div>`;
      }).join('') : '<p class="muted">Nog niets ingevuld.</p>'}
    </div>`;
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
    S.save();
    closeSheet();
    render();
    toast('Toegevoegd');
  };

  // ---------- Instellingen ----------
  async function loadLinks() {
    if (S.demo) return;
    try {
      ui.links = (await S.links()).filter(l => l.owner_id === S.user.id);
      const el = document.getElementById('partnerBox');
      if (el) el.innerHTML = partnerBox();
    } catch (e) { console.warn(e); }
  }
  function partnerBox() {
    if (S.demo) return '<div class="notice">Synchronisatie is nog niet ingesteld. Alles staat nu alleen op dit toestel.</div>';
    if (!ui.links.length) return `<p class="muted">Nog geen partner gekoppeld.</p><button class="btn soft" data-act="invite">Partner koppelen</button>`;
    return `<p>Gekoppeld met ${ui.links.length === 1 ? 'je partner' : ui.links.length + ' personen'}.</p>${ui.links.map((l, i) => `<button class="btn small danger" data-act="unlink" data-i="${i}">Koppeling verbreken</button>`).join(' ')}`;
  }
  function viewSettings() {
    const st = S.data.settings;
    return `
      <div class="card">
        <h3>Partner</h3>
        <div class="setting"><div><b>Delen met partner</b><div class="small muted">Je partner ziet alleen je fase, wanneer je menstruatie verwacht wordt en wat je nodig hebt. Nooit je klachten, stemming of notities.</div></div>
          <label class="toggle"><input type="checkbox" data-change="setting" data-k="sharing" ${st.sharing ? 'checked' : ''}><span></span></label></div>
        <div id="partnerBox" style="margin-top:8px">${partnerBox()}</div>
      </div>
      <div class="card">
        <h3>Herinneringen</h3>
        <p class="muted small">Zet je verwachte menstruaties met een herinnering twee dagen van tevoren in de agenda van je iPhone. Doe dit opnieuw als je cyclus verschuift.</p>
        <button class="btn soft" data-act="ics">Zet in mijn agenda</button>
      </div>
      <div class="card">
        <h3>Voorspelling</h3>
        <div class="setting"><div><b>Vruchtbare dagen tonen</b><div class="small muted">Staat standaard uit. Alleen een schatting, geen anticonceptie.</div></div>
          <label class="toggle"><input type="checkbox" data-change="setting" data-k="fertility" ${st.fertility ? 'checked' : ''}><span></span></label></div>
        <div class="setting"><div><b>Standaard cycluslengte</b><div class="small muted">Gebruikt zolang er nog geen volledige cycli zijn.</div></div>
          <input type="number" min="15" max="60" value="${st.defaultCycle}" data-change="num" data-k="defaultCycle" style="width:70px;padding:8px;border:1.5px solid var(--line);border-radius:10px;text-align:center"></div>
        <div class="setting"><div><b>Standaard menstruatieduur</b></div>
          <input type="number" min="1" max="12" value="${st.defaultPeriod}" data-change="num" data-k="defaultPeriod" style="width:70px;padding:8px;border:1.5px solid var(--line);border-radius:10px;text-align:center"></div>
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
        ${S.demo ? '' : '<button class="btn ghost" data-act="logout">Uitloggen</button>'}
      </div>
      <p class="small muted center" style="padding:0 10px">${esc(T.disclaimer)}</p>`;
  }
  changes.setting = el => {
    S.data.settings[el.dataset.k] = el.checked;
    S.save();
    toast('Opgeslagen');
  };
  changes.num = el => {
    const v = parseInt(el.value, 10);
    if (!v) return;
    S.data.settings[el.dataset.k] = v;
    S.save();
    toast('Opgeslagen');
  };
  actions.invite = async () => {
    try {
      const code = await S.createInvite();
      openSheet(`
        <h2>Partner koppelen</h2>
        <p>Laat je partner Getij openen, een account maken en kiezen voor <b>Ik ben partner</b>. Daarna vult die deze code in:</p>
        <div class="code">${esc(code)}</div>
        <p class="small muted">De code werkt 2 dagen en maar één keer. Je partner ziet alleen je fase, wanneer je menstruatie verwacht wordt en wat je nodig hebt.</p>
        <button class="btn" data-act="closeSheet">Klaar</button>`);
    } catch (e) { toast('Code maken lukte niet: ' + (e.message || e)); }
  };
  actions.unlink = async el => {
    const l = ui.links[+el.dataset.i];
    if (!l || !confirm('Koppeling met je partner verbreken? Je partner ziet dan niets meer.')) return;
    try { await S.unlink(l); await loadLinks(); toast('Koppeling verbroken'); } catch (e) { toast('Lukte niet: ' + (e.message || e)); }
  };
  actions.logout = async () => {
    if (!confirm('Uitloggen?')) return;
    await S.signOut();
    renderAuth();
  };
  actions.closeSheet = () => closeSheet();

  // Agenda-herinneringen (.ics)
  function icsDate(s) { return s.replace(/-/g, ''); }
  function makeICS(preds, title, desc) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Getij//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    preds.forEach(p => {
      lines.push('BEGIN:VEVENT',
        `UID:getij-${p.start}@getij.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${icsDate(p.start)}`,
        `DTEND;VALUE=DATE:${icsDate(C.addDays(p.start, 1))}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${desc}`,
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title} over 2 dagen`, 'TRIGGER:-P1DT15H', 'END:VALARM',
        'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  actions.ics = () => {
    const preds = C.predictions(S.data, 6);
    if (!preds.length) return toast('Vul eerst een menstruatie in');
    download('getij-herinneringen.ics', makeICS(preds, 'Menstruatie verwacht', 'Schatting van Getij'), 'text/calendar');
  };
  actions.backup = () => {
    download(`getij-backup-${C.todayStr()}.json`, JSON.stringify(S.data, null, 2), 'application/json');
  };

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
      S.save();
      render();
      return toast('Back-up teruggezet');
    }
    const days = window.FloImport.parse(text);
    const periods = C.groupPeriods(days);
    if (!periods.length) {
      return openSheet(`<h2>Niets gevonden</h2><p>In dit bestand kon Getij geen menstruaties herkennen. Flo verandert soms de opbouw van de export. Bewaar het bestand, dan kunnen we de import erop aanpassen.</p><button class="btn" data-act="closeSheet">Oké</button>`);
    }
    const newDays = days.filter(d => !S.data.periodDays.includes(d));
    openSheet(`
      <h2>Import uit Flo</h2>
      <p><b>${periods.length}</b> menstruaties gevonden, van ${nlDate(periods[0].start)} ${periods[0].start.slice(0, 4)} tot ${nlDate(periods[periods.length - 1].start)} ${periods[periods.length - 1].start.slice(0, 4)}.</p>
      <p class="muted small">${newDays.length} nieuwe dagen worden toegevoegd. Wat je al had ingevuld blijft staan.</p>
      <button class="btn" data-act="floConfirm">Toevoegen</button>`);
    window._floDays = newDays;
  }
  actions.floConfirm = () => {
    S.data.periodDays = Array.from(new Set([...S.data.periodDays, ...(window._floDays || [])])).sort();
    S.save();
    closeSheet();
    render();
    toast('Geschiedenis geïmporteerd');
  };

  // ---------- Partner ----------
  let partnerTimer = null;
  async function startPartner() {
    $tab.innerHTML = '';
    try {
      const links = (await S.links()).filter(l => l.partner_id === S.user.id);
      ui.links = links;
      if (!links.length) return renderPartnerJoin();
      ui.partner = await S.fetchShare(links[0].owner_id);
      renderPartner();
      clearInterval(partnerTimer);
      partnerTimer = setInterval(refreshPartner, 60000);
    } catch (e) {
      $app.innerHTML = `<div class="hero"><h2>Laden lukte niet</h2><p class="muted">${esc(e.message || e)}</p><button class="btn" data-act="reload">Opnieuw</button></div>`;
    }
  }
  async function refreshPartner() {
    if (!ui.links.length) return;
    try { ui.partner = await S.fetchShare(ui.links[0].owner_id); renderPartner(); } catch (e) { /* stil */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.profile && S.profile.role === 'partner') refreshPartner();
  });

  function renderPartnerJoin(err) {
    $app.innerHTML = `
      <div class="hero">${logo()}<h1>Koppelen</h1><p class="muted">Vraag je partner om in Getij naar Instellingen → Partner koppelen te gaan. Vul de code hier in.</p></div>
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
    let html = `<div class="topbar"><div class="brand">Getij</div><span class="sync">voor ${esc((S.profile && S.profile.display_name) || 'partner')}</span></div>`;
    if (!sh || sh.paused || !sh.known) {
      html += `<div class="card center"><h2>${esc(name)}</h2><p class="muted">${sh && sh.paused ? 'Ze deelt op dit moment even niets. Dat is helemaal oké.' : 'Er is nog niets gedeeld.'}</p></div>`;
    } else {
      // Herbereken vanaf vandaag op basis van de gedeelde cyclus
      const days = [];
      for (let d = sh.lastStart; d <= sh.lastEnd; d = C.addDays(d, 1)) days.push(d);
      const fake = { periodDays: days, settings: { defaultCycle: sh.cycleLen, defaultPeriod: sh.periodLen } };
      const s = C.status(fake);
      const ph = T.phases[s.phase];
      const needs = sh.needs || {};
      let line;
      if (s.inPeriod) line = `${esc(name)} is ongesteld (dag ${C.diffDays(s.lastStart, s.today) + 1})`;
      else if (s.late) line = `Menstruatie ${dagen(s.late)} later dan verwacht`;
      else if (s.daysUntil <= 1) line = s.daysUntil === 0 ? 'Menstruatie verwacht vandaag' : 'Menstruatie verwacht morgen';
      else line = `Menstruatie over ongeveer ${dagen(s.daysUntil)}`;
      html += `
        <div class="card">
          <div class="ring-wrap">${ring(s)}
            <div class="ring-center"><div class="lbl">cyclusdag</div><div class="big">${s.cycleDay}</div><div class="phase" style="color:${ph.color}">${esc(ph.name)}</div></div>
          </div>
          <p class="center" style="font-family:var(--serif);font-size:19px;margin:4px 0 0">${line}</p>
        </div>
        <div class="card">
          <h3>Wat ${esc(name)} nodig heeft</h3>
          ${needs.items && needs.items.length ? `<div class="chips">${needs.items.map(n => `<span class="chip static">${esc(n)}</span>`).join('')}</div>` : '<p class="muted">Ze heeft niets specifieks aangegeven. Vragen mag altijd.</p>'}
          ${needs.note ? `<p class="needs-note">“${esc(needs.note)}”</p>` : ''}
          ${needs.updatedAt ? `<p class="small muted">Bijgewerkt ${nlDate(needs.updatedAt.slice(0, 10), true)} om ${new Date(needs.updatedAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</p>` : ''}
        </div>
        <div class="card">
          <div class="row between"><h3>${esc(ph.name)}</h3><span class="small muted">${esc(ph.season)}</span></div>
          <p>${esc(ph.body)}</p>
          <h3 style="margin-top:12px;font-size:15px">Zo kun je steunen</h3>
          <ul class="tips">${ph.partner.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
        <div class="card">
          <h3>Herinnering</h3>
          <p class="muted small">Zet haar verwachte menstruaties in je agenda, met een seintje twee dagen van tevoren.</p>
          <button class="btn soft" data-act="partnerIcs">Zet in mijn agenda</button>
        </div>`;
      ui._partnerFake = fake;
    }
    html += `<div class="card"><button class="btn ghost" data-act="refreshPartner" style="margin-bottom:8px">Vernieuwen</button><button class="btn ghost" data-act="partnerUnlink" style="margin-bottom:8px">Koppeling verbreken</button><button class="btn ghost" data-act="logout">Uitloggen</button></div>`;
    $app.innerHTML = html;
  }
  actions.refreshPartner = () => refreshPartner().then(() => toast('Bijgewerkt'));
  actions.partnerIcs = () => {
    const preds = C.predictions(ui._partnerFake, 6);
    const name = (ui.partner && ui.partner.name) || 'partner';
    download('getij-partner.ics', makeICS(preds, `Menstruatie ${name} verwacht`, 'Schatting via Getij'), 'text/calendar');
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
  function closeSheet() { $sheet.innerHTML = ''; document.body.style.overflow = ''; }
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
    if (el && changes[el.dataset.change]) changes[el.dataset.change](el, e);
  });

  window.GetijApp = { startPartner, render };
  boot();
})();
