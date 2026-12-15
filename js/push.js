// Getij · pushmeldingen en het inplannen van herinneringen
window.Push = {
  supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  },
  standalone() {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  },
  state() {
    if (!this.supported()) return this.standalone() ? 'unsupported' : 'install';
    return Notification.permission; // default | granted | denied
  },
  b64ToUint8(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  },
  // Moet vanuit een tik van de gebruiker worden aangeroepen (eis van iOS)
  async enable() {
    const key = (window.GETIJ_CONFIG || {}).vapidPublicKey;
    if (!key) throw new Error('Meldingen zijn nog niet ingesteld (VAPID-sleutel ontbreekt).');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Je hebt meldingen niet toegestaan. Dat kan alsnog via Instellingen → Meldingen op je iPhone.');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.b64ToUint8(key) });
    await window.Store.savePushSubscription(sub);
    return true;
  },
  async disable() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) { await window.Store.removePushSubscription(sub.endpoint); await sub.unsubscribe(); }
  },
  async isSubscribed() {
    if (!this.supported() || Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.getRegistration();
    return !!(reg && (await reg.pushManager.getSubscription()));
  },

  // Tijdstip vandaag/later in lokale tijd → ISO
  at(dateStr, hhmm) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [h, mi] = (hhmm || '09:00').split(':').map(Number);
    return new Date(y, m - 1, d, h, mi).toISOString();
  },

  // Herinneringen voor haar, op basis van haar voorspelling
  plan(data) {
    const C = window.Cycle;
    const n = data.settings.notify || {};
    const discreet = n.discreet;
    const out = [];
    const now = new Date();
    const add = (date, time, kind, title, body) => {
      const iso = this.at(date, time);
      if (new Date(iso) > now) out.push({ kind, send_at: iso, title: discreet ? 'Getij' : title, body: discreet ? 'Je hebt een herinnering.' : body });
    };
    const preds = C.predictions(data, 3);
    preds.forEach(p => {
      if (n.period) {
        add(C.addDays(p.start, -2), '09:00', 'period-2', 'Over 2 dagen ongesteld?', 'Je menstruatie wordt rond ' + p.start.slice(8, 10) + '-' + p.start.slice(5, 7) + ' verwacht. Genoeg in huis?');
        add(p.start, '09:00', 'period-0', 'Menstruatie verwacht', 'Vandaag zou je menstruatie kunnen beginnen. Wees lief voor jezelf.');
      }
      if (n.pms) add(C.addDays(p.start, -6), '10:00', 'pms', 'Je luteale fase', 'De week voor je menstruatie begint. Plan wat extra rust in.');
    });
    if (n.checkin) {
      const today = C.todayStr();
      for (let i = 0; i < 14; i++) add(C.addDays(today, i), n.checkinTime || '20:30', 'checkin', 'Hoe was je dag?', 'Even inchecken kost tien seconden.');
    }
    return out.slice(0, 40);
  },

  // Herinneringen voor de partner, op basis van wat zij deelt
  planPartner(fakeData, name, discreet) {
    const C = window.Cycle;
    const out = [];
    const now = new Date();
    C.predictions(fakeData, 3).forEach(p => {
      [[C.addDays(p.start, -2), 'Over ongeveer 2 dagen', `${name} wordt over ongeveer 2 dagen ongesteld. Check even of er chocolade, thee of een kruik in huis is.`],
       [p.start, 'Vandaag verwacht', `${name} wordt rond vandaag ongesteld. Kijk in Getij wat ze nodig heeft.`]].forEach(([d, t, b]) => {
        const iso = this.at(d, '09:00');
        if (new Date(iso) > now) out.push({ kind: 'partner-period', send_at: iso, title: discreet ? 'Getij' : t, body: discreet ? 'Je hebt een herinnering.' : b });
      });
    });
    return out;
  },
};
