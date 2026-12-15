// Getij · import van een Flo-export (JSON of TXT)
// De exacte opbouw van Flo's export staat niet vast, dus dit zoekt flexibel naar
// datums die bij menstruaties horen. Resultaat: lijst met menstruatiedagen (YYYY-MM-DD).
(function (root) {
  const PERIOD_WORD = /period|menstru|bleed|flow|ongesteld|cycle/i;
  const START_KEY = /start|begin|from/i;
  const END_KEY = /end|finish|until|to$/i;
  const DAY = 86400000;

  function toDate(v) {
    if (typeof v === 'string') {
      const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return `${m[1]}-${m[2]}-${m[3]}`;
      const n = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
      if (n) return `${n[3]}-${n[2].padStart(2, '0')}-${n[1].padStart(2, '0')}`;
      return null;
    }
    if (typeof v === 'number') {
      let ms = v;
      if (v > 9.4e8 && v < 4.2e9) ms = v * 1000; // seconden
      if (ms < 9.4e11 || ms > 4.2e12) return null;
      const d = new Date(ms);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return null;
  }
  function range(a, b) {
    const out = [];
    let t = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
    const e = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
    if (e < t || (e - t) / DAY > 11) return out; // langer dan 12 dagen: geen menstruatie
    for (; t <= e; t += DAY) out.push(new Date(t).toISOString().slice(0, 10));
    return out;
  }

  function parseJSON(json) {
    const days = new Set();
    function walk(node, path) {
      if (Array.isArray(node)) {
        // Lijst met losse datums onder een "period"-achtige sleutel
        if (PERIOD_WORD.test(path) && node.length && node.every(x => toDate(x))) {
          node.forEach(x => days.add(toDate(x)));
          return;
        }
        node.forEach((x, i) => walk(x, path + '[' + i + ']'));
        return;
      }
      if (!node || typeof node !== 'object') return;
      const keys = Object.keys(node);
      const ctx = path + ' ' + keys.join(' ') + ' ' + keys.map(k => (typeof node[k] === 'string' ? node[k] : '')).join(' ');
      const sk = keys.find(k => START_KEY.test(k) && toDate(node[k]));
      const ek = keys.find(k => END_KEY.test(k) && k !== sk && toDate(node[k]));
      if (sk && ek && PERIOD_WORD.test(ctx)) {
        range(toDate(node[sk]), toDate(node[ek])).forEach(d => days.add(d));
      } else if (sk && !ek && PERIOD_WORD.test(ctx) && !/ovulat|fertil|pregnan/i.test(ctx)) {
        days.add(toDate(node[sk]));
      } else {
        // Losse dag met een bloeding-/menstruatielabel
        const dk = keys.find(k => /date|day|time/i.test(k) && toDate(node[k]));
        const label = keys.map(k => `${k}=${typeof node[k] === 'string' ? node[k] : ''}`).join(' ');
        if (dk && /period|menstru|bleed/i.test(label) && !/none|no_|ovulat|fertil/i.test(label)) {
          days.add(toDate(node[dk]));
        }
      }
      keys.forEach(k => walk(node[k], path + '.' + k));
    }
    walk(json, '');
    return days;
  }

  function parseText(text) {
    const days = new Set();
    const re = /(\d{4}-\d{2}-\d{2}|\d{1,2}[-\/.]\d{1,2}[-\/.]\d{4})/g;
    text.split(/\r?\n/).forEach(line => {
      if (!/period|menstru|ongesteld|bleed/i.test(line)) return;
      const ds = (line.match(re) || []).map(toDate).filter(Boolean);
      if (ds.length >= 2) range(ds[0], ds[1]).forEach(d => days.add(d));
      else if (ds.length === 1) days.add(ds[0]);
    });
    return days;
  }

  function parse(text) {
    let days;
    try { days = parseJSON(JSON.parse(text)); } catch (e) { days = parseText(text); }
    const today = new Date().toISOString().slice(0, 10);
    return Array.from(days).filter(d => d >= '2000-01-01' && d <= today).sort();
  }

  const api = { parse, toDate };
  if (typeof module !== 'undefined') module.exports = api;
  else root.FloImport = api;
})(this);
