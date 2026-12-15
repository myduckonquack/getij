// Getij · cycluslogica (geen DOM, ook te testen met node)
(function (root) {
  const DAY = 86400000;

  function parseDate(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  function fmt(d) { return d.toISOString().slice(0, 10); }
  function addDays(s, n) { return fmt(new Date(parseDate(s).getTime() + n * DAY)); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / DAY); }
  function todayStr() {
    const n = new Date();
    return fmt(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
  }

  // Menstruatiedagen → periodes. Dagen met max. 1 dag ertussen horen bij elkaar.
  function groupPeriods(periodDays) {
    const days = Array.from(new Set(periodDays || [])).sort();
    const out = [];
    for (const d of days) {
      const last = out[out.length - 1];
      if (last && diffDays(last.end, d) <= 2) last.end = d;
      else out.push({ start: d, end: d });
    }
    out.forEach(p => (p.days = diffDays(p.start, p.end) + 1));
    return out;
  }

  function mean(a) { return a.reduce((s, x) => s + x, 0) / a.length; }
  function sd(a) {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
  }
  // Recente cycli tellen zwaarder mee (gewicht 1, 2, 3, ...)
  function weightedMean(a) {
    let s = 0, w = 0;
    a.forEach((x, i) => { s += x * (i + 1); w += i + 1; });
    return s / w;
  }

  function stats(data) {
    const settings = (data && data.settings) || {};
    const periods = groupPeriods(data.periodDays);
    const lengths = [];
    for (let i = 1; i < periods.length; i++) {
      const len = diffDays(periods[i - 1].start, periods[i].start);
      if (len >= 15 && len <= 60) lengths.push(len);
    }
    const recent = lengths.slice(-6);
    const periodLens = periods.slice(0, -1).map(p => p.days).filter(n => n >= 1 && n <= 12).slice(-6);
    const cycleLen = recent.length ? Math.round(weightedMean(recent)) : settings.defaultCycle || 28;
    const periodLen = periodLens.length ? Math.round(mean(periodLens)) : settings.defaultPeriod || 5;
    const dev = sd(recent);
    const spread = recent.length >= 3 ? Math.max(1, Math.round(dev)) : recent.length ? 3 : 4;
    const shortest = recent.length ? Math.min(...recent) : null;
    const longest = recent.length ? Math.max(...recent) : null;
    const irregular = recent.length >= 3 && longest - shortest > 7;
    let confidence = 'laag';
    if (recent.length >= 3 && dev <= 2) confidence = 'hoog';
    else if (recent.length >= 2 && dev <= 4) confidence = 'gemiddeld';
    return {
      periods, cycleLengths: lengths, cycleLen, periodLen, spread,
      basedOn: recent.length, shortest, longest, irregular, confidence, sd: dev,
    };
  }

  // Fase voor een cyclusdag. Eisprong ≈ 14 dagen vóór de volgende menstruatie.
  function ovulationDay(cycleLen, periodLen) { return Math.max(periodLen + 2, cycleLen - 14); }
  function phaseFor(cycleDay, cycleLen, periodLen) {
    const ov = ovulationDay(cycleLen, periodLen);
    if (cycleDay <= periodLen) return 'menstruatie';
    if (cycleDay < ov - 1) return 'folliculair';
    if (cycleDay <= ov + 1) return 'eisprong';
    return 'luteaal';
  }

  // Vruchtbaar venster: met ≥3 cycli op basis van kortste en langste cyclus (ruimer en eerlijker),
  // anders rond de geschatte eisprong.
  function fertileWindow(st, start) {
    if (st.basedOn >= 3) {
      return { from: addDays(start, Math.max(st.periodLen, st.shortest - 18)), to: addDays(start, st.longest - 11 - 1) };
    }
    const ov = ovulationDay(st.cycleLen, st.periodLen);
    return { from: addDays(start, ov - 6), to: addDays(start, ov) };
  }

  function status(data, today) {
    today = today || todayStr();
    const st = stats(data);
    const past = st.periods.filter(p => p.start <= today);
    if (!past.length) return { known: false, stats: st, today };
    const last = past[past.length - 1];
    const cycleDay = diffDays(last.start, today) + 1;
    const inPeriod = today >= last.start && today <= last.end;
    const nextStart = addDays(last.start, st.cycleLen);
    const late = !inPeriod && nextStart < today ? diffDays(nextStart, today) : 0;
    const daysUntil = diffDays(today, nextStart);
    let phase = inPeriod ? 'menstruatie' : phaseFor(cycleDay, st.cycleLen, st.periodLen);
    if (!inPeriod && phase === 'menstruatie') phase = 'folliculair';
    if (late) phase = 'luteaal';
    const ovulation = addDays(last.start, ovulationDay(st.cycleLen, st.periodLen) - 1);
    const fw = fertileWindow(st, last.start);
    return {
      known: true, today, stats: st,
      lastStart: last.start, lastEnd: last.end, cycleDay, inPeriod, phase,
      nextStart, nextEarliest: addDays(nextStart, -st.spread), nextLatest: addDays(nextStart, st.spread),
      daysUntil, late, ovulation, fertileStart: fw.from, fertileEnd: fw.to,
      pmsStart: addDays(nextStart, -5),
    };
  }

  function predictions(data, count, today) {
    const s = status(data, today);
    if (!s.known) return [];
    const out = [];
    const base = s.late ? s.today : s.nextStart;
    for (let i = 0; i < count; i++) {
      const start = addDays(base, s.stats.cycleLen * i);
      const fw = fertileWindow(s.stats, start);
      out.push({
        start, end: addDays(start, s.stats.periodLen - 1),
        ovulation: addDays(start, ovulationDay(s.stats.cycleLen, s.stats.periodLen) - 1),
        fertileStart: fw.from, fertileEnd: fw.to,
        // let op: dit venster hoort bij de cyclus die op 'start' begint
      });
    }
    return out;
  }

  // Info per kalenderdag
  function dayInfo(data, date, today, cache) {
    today = today || todayStr();
    const st = (cache && cache.st) || stats(data);
    const preds = (cache && cache.preds) || predictions(data, 8, today);
    const isPeriod = (data.periodDays || []).includes(date);
    let phase = null, predicted = false, fertile = false, ovulation = false;
    if (isPeriod) phase = 'menstruatie';
    // Startpunt van de cyclus waar deze dag in valt
    let cycleStart = null;
    for (const p of st.periods) if (p.start <= date) cycleStart = p;
    if (date > today) {
      for (const p of preds) {
        if (date >= p.start && date <= p.end) predicted = true;
        if (p.start <= date) cycleStart = { start: p.start, end: p.end, predicted: true };
      }
    }
    if (cycleStart) {
      const cd = diffDays(cycleStart.start, date) + 1;
      if (cd <= st.cycleLen + 10) {
        if (!phase) {
          phase = date <= cycleStart.end ? 'menstruatie' : phaseFor(cd, st.cycleLen, st.periodLen);
          if (phase === 'menstruatie' && date > cycleStart.end) phase = 'folliculair';
        }
        const fw = fertileWindow(st, cycleStart.start);
        if (date >= fw.from && date <= fw.to && !isPeriod) fertile = true;
        if (cd === ovulationDay(st.cycleLen, st.periodLen)) ovulation = true;
      }
    }
    if (predicted) phase = 'menstruatie';
    return { isPeriod, predicted, phase, fertile, ovulation };
  }

  function startPeriod(data, date, len) {
    const days = new Set(data.periodDays || []);
    for (let i = 0; i < len; i++) days.add(addDays(date, i));
    return Array.from(days).sort();
  }
  function endPeriodOn(data, date) {
    const p = groupPeriods(data.periodDays).find(x => date >= x.start && date <= x.end);
    if (!p) return data.periodDays || [];
    return (data.periodDays || []).filter(d => !(d > date && d <= p.end));
  }

  // Waar in de cyclus viel een (verleden) datum? cyclusdag + dagen tot de volgende menstruatie
  function cyclePosition(st, date) {
    let idx = -1;
    st.periods.forEach((p, i) => { if (p.start <= date) idx = i; });
    if (idx < 0) return null;
    const p = st.periods[idx];
    const next = st.periods[idx + 1];
    const cd = diffDays(p.start, date) + 1;
    if (!next && cd > st.cycleLen + 10) return null;
    const before = next ? diffDays(date, next.start) : null;
    let phase;
    if (date <= p.end) phase = 'menstruatie';
    else if (next && before <= 15 && before >= 12 && phaseFor(cd, st.cycleLen, st.periodLen) !== 'luteaal') phase = 'eisprong';
    else if (next && before < 12) phase = 'luteaal';
    else phase = phaseFor(cd, st.cycleLen, st.periodLen);
    if (phase === 'menstruatie' && date > p.end) phase = 'folliculair';
    return { cycleDay: cd, daysBefore: before, phase, complete: !!next };
  }

  // Persoonlijke patronen uit de check-ins
  function patterns(data) {
    const st = stats(data);
    const logs = data.logs || {};
    const byPhase = {};
    const energyByDay = {};
    const premens = {}; // klachten in de 7 dagen vóór de menstruatie
    const premensDays = { n: 0 };
    const otherDays = { n: 0 };
    const other = {};
    let logCount = 0;
    Object.entries(logs).forEach(([date, log]) => {
      const pos = cyclePosition(st, date);
      if (!pos) return;
      logCount++;
      const items = [...(log.symptoms || []), ...(log.moods || [])];
      byPhase[pos.phase] = byPhase[pos.phase] || { n: 0, items: {}, energy: [], pain: [] };
      const b = byPhase[pos.phase];
      b.n++;
      items.forEach(x => (b.items[x] = (b.items[x] || 0) + 1));
      if (log.energy) {
        b.energy.push(log.energy);
        energyByDay[pos.cycleDay] = energyByDay[pos.cycleDay] || [];
        energyByDay[pos.cycleDay].push(log.energy);
      }
      if (log.pain != null) b.pain.push(log.pain);
      if (pos.daysBefore != null && pos.daysBefore >= 1 && pos.daysBefore <= 7) {
        premensDays.n++;
        items.forEach(x => (premens[x] = (premens[x] || 0) + 1));
      } else if (pos.phase !== 'menstruatie') {
        otherDays.n++;
        items.forEach(x => (other[x] = (other[x] || 0) + 1));
      }
    });
    const insights = [];
    // Klachten die duidelijk vaker vóór de menstruatie voorkomen
    if (premensDays.n >= 4) {
      const pm = Object.entries(premens)
        .map(([k, c]) => [k, c / premensDays.n, otherDays.n ? (other[k] || 0) / otherDays.n : 0])
        .filter(([, r, o]) => r >= 0.3 && r >= o * 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      if (pm.length) insights.push({ kind: 'pms', items: pm.map(x => x[0]), text: `In de week voor je menstruatie noteer je vaker: ${pm.map(x => x[0].toLowerCase()).join(', ')}.` });
    }
    // Energie: dal en piek per cyclusdag (vloeiend over 3 dagen)
    const days = Object.keys(energyByDay).map(Number);
    if (days.reduce((s, d) => s + energyByDay[d].length, 0) >= 8) {
      const smooth = {};
      for (let d = 1; d <= st.cycleLen; d++) {
        const vals = [d - 1, d, d + 1].flatMap(x => energyByDay[x] || []);
        if (vals.length >= 2) smooth[d] = mean(vals);
      }
      const ks = Object.keys(smooth).map(Number);
      if (ks.length >= 4) {
        const low = ks.reduce((a, b) => (smooth[b] < smooth[a] ? b : a));
        const high = ks.reduce((a, b) => (smooth[b] > smooth[a] ? b : a));
        if (smooth[high] - smooth[low] >= 1) {
          insights.push({ kind: 'energy', low, high, text: `Je energie is meestal het laagst rond dag ${Math.max(1, low - 1)}–${low + 1} en het hoogst rond dag ${Math.max(1, high - 1)}–${high + 1}.` });
        }
      }
    }
    // Pijn tijdens menstruatie
    const mp = byPhase.menstruatie && byPhase.menstruatie.pain;
    if (mp && mp.length >= 3) {
      const avg = mean(mp);
      insights.push({ kind: 'pain', avg, text: `Je gemiddelde pijnscore tijdens je menstruatie is ${avg.toFixed(1)} van 10.` });
    }
    return { byPhase, energyByDay, insights, logCount };
  }

  // Verwachte energie voor een cyclusdag op basis van eigen check-ins
  function expectedEnergy(pat, cycleDay) {
    const vals = [cycleDay - 1, cycleDay, cycleDay + 1].flatMap(x => pat.energyByDay[x] || []);
    return vals.length >= 2 ? Math.round(mean(vals)) : null;
  }

  // Signalen om eens met de huisarts te bespreken. Bewust voorzichtig geformuleerd.
  function signals(data, today) {
    today = today || todayStr();
    const st = stats(data);
    const out = [];
    const last3 = st.cycleLengths.slice(-3);
    if (last3.length >= 2 && last3.filter(l => l < 21).length >= 2) out.push('kort');
    if (last3.length >= 2 && last3.filter(l => l > 35).length >= 2) out.push('lang');
    const lastP = st.periods[st.periods.length - 1];
    const finished = st.periods.filter(p => p.end < today);
    if (finished.slice(-3).some(p => p.days > 8)) out.push('langeMenstruatie');
    if (lastP && st.periods.length >= 2 && diffDays(lastP.start, today) > 90) out.push('uitgebleven');
    // Hevig bloedverlies op 4+ dagen in een van de laatste menstruaties
    const logs = data.logs || {};
    if (finished.slice(-3).some(p => {
      let n = 0;
      for (let d = p.start; d <= p.end; d = addDays(d, 1)) if (logs[d] && logs[d].flow === 'hevig') n++;
      return n >= 4;
    })) out.push('hevig');
    // Veel pijn (≥7) in minstens 2 van de laatste 3 menstruaties
    if (finished.slice(-3).filter(p => {
      for (let d = p.start; d <= p.end; d = addDays(d, 1)) if (logs[d] && logs[d].pain >= 7) return true;
      return false;
    }).length >= 2) out.push('pijn');
    if (st.irregular) out.push('onregelmatig');
    return out;
  }

  // Verwachting voor een cyclusdag op basis van eerdere check-ins (±1 dag)
  function dayForecast(data, cycleDay) {
    const st = stats(data);
    const logs = data.logs || {};
    let n = 0;
    const counts = {};
    const energy = [];
    Object.entries(logs).forEach(([date, log]) => {
      const pos = cyclePosition(st, date);
      if (!pos || Math.abs(pos.cycleDay - cycleDay) > 1) return;
      n++;
      [...(log.symptoms || []), ...(log.moods || [])].forEach(x => (counts[x] = (counts[x] || 0) + 1));
      if (log.energy) energy.push(log.energy);
    });
    const probs = Object.entries(counts).map(([name, c]) => ({ name, p: c / n }))
      .filter(x => x.p >= 0.25).sort((a, b) => b.p - a.p).slice(0, 3);
    return { n, energy: energy.length >= 2 ? mean(energy) : null, probs };
  }

  // Terugblik op de laatste volledige cyclus
  function recap(data) {
    const st = stats(data);
    if (st.periods.length < 2) return null;
    const prev = st.periods[st.periods.length - 2];
    const cur = st.periods[st.periods.length - 1];
    const len = diffDays(prev.start, cur.start);
    if (len < 15 || len > 60) return null;
    const logs = data.logs || {};
    let best = null, checkins = 0;
    const counts = {};
    for (let d = prev.start; d < cur.start; d = addDays(d, 1)) {
      const l = logs[d];
      if (!l) continue;
      checkins++;
      if (l.energy && (!best || l.energy > best.e)) best = { d, e: l.energy, cd: diffDays(prev.start, d) + 1 };
      (l.symptoms || []).forEach(x => (counts[x] = (counts[x] || 0) + 1));
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return { start: prev.start, end: addDays(cur.start, -1), len, periodDays: prev.days, checkins, best, topSymptom: top ? top[0] : null, avg: st.cycleLen, curStart: cur.start };
  }

  const api = {
    parseDate, fmt, addDays, diffDays, todayStr, mean,
    groupPeriods, stats, phaseFor, ovulationDay, fertileWindow, status, predictions, dayInfo,
    startPeriod, endPeriodOn, cyclePosition, patterns, expectedEnergy, signals, dayForecast, recap,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cycle = api;
})(this);
