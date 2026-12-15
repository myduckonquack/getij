// Getij · cycluslogica (geen DOM, ook te testen met node)
(function (root) {
  const DAY = 86400000;

  function parseDate(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  function fmt(d) {
    return d.toISOString().slice(0, 10);
  }
  function addDays(s, n) {
    return fmt(new Date(parseDate(s).getTime() + n * DAY));
  }
  function diffDays(a, b) {
    // b - a in dagen
    return Math.round((parseDate(b) - parseDate(a)) / DAY);
  }
  function todayStr() {
    const n = new Date();
    return fmt(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
  }

  // Menstruatiedagen (set van datums) → periodes [{start, end, days}]
  // Dagen met maximaal 1 dag ertussen horen bij dezelfde periode.
  function groupPeriods(periodDays) {
    const days = Array.from(new Set(periodDays)).sort();
    const out = [];
    for (const d of days) {
      const last = out[out.length - 1];
      if (last && diffDays(last.end, d) <= 2) {
        last.end = d;
      } else {
        out.push({ start: d, end: d });
      }
    }
    out.forEach(p => (p.days = diffDays(p.start, p.end) + 1));
    return out;
  }

  function mean(a) {
    return a.reduce((s, x) => s + x, 0) / a.length;
  }
  function sd(a) {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
  }

  // Statistieken op basis van de laatste (max 6) volledige cycli.
  function stats(data) {
    const settings = data.settings || {};
    const periods = groupPeriods(data.periodDays || []);
    const lengths = [];
    for (let i = 1; i < periods.length; i++) {
      const len = diffDays(periods[i - 1].start, periods[i].start);
      if (len >= 15 && len <= 60) lengths.push(len);
    }
    const recent = lengths.slice(-6);
    const periodLens = periods
      .slice(0, -1)
      .map(p => p.days)
      .filter(n => n >= 1 && n <= 12)
      .slice(-6);
    const cycleLen = recent.length ? Math.round(mean(recent)) : settings.defaultCycle || 28;
    const periodLen = periodLens.length ? Math.round(mean(periodLens)) : settings.defaultPeriod || 5;
    const spread = recent.length >= 3 ? Math.max(1, Math.round(sd(recent))) : recent.length ? 3 : 4;
    return {
      periods,
      cycleLengths: lengths,
      cycleLen,
      periodLen,
      spread,
      basedOn: recent.length,
      shortest: recent.length ? Math.min(...recent) : null,
      longest: recent.length ? Math.max(...recent) : null,
    };
  }

  // Fase voor een bepaalde cyclusdag.
  // Eisprong ≈ 14 dagen vóór de volgende menstruatie.
  function phaseFor(cycleDay, cycleLen, periodLen) {
    const ov = Math.max(periodLen + 2, cycleLen - 14);
    if (cycleDay <= periodLen) return 'menstruatie';
    if (cycleDay < ov - 1) return 'folliculair';
    if (cycleDay <= ov + 1) return 'eisprong';
    return 'luteaal';
  }

  // Alles wat het scherm "Vandaag" nodig heeft.
  function status(data, today) {
    today = today || todayStr();
    const st = stats(data);
    const pastPeriods = st.periods.filter(p => p.start <= today);
    if (!pastPeriods.length) {
      return { known: false, stats: st, today };
    }
    const last = pastPeriods[pastPeriods.length - 1];
    const cycleDay = diffDays(last.start, today) + 1;
    const inPeriod = today >= last.start && today <= last.end;
    let nextStart = addDays(last.start, st.cycleLen);
    // Als de voorspelde datum al voorbij is: "te laat", schuif niet stilletjes op.
    const late = !inPeriod && nextStart < today ? diffDays(nextStart, today) : 0;
    const daysUntil = diffDays(today, nextStart);
    let phase = inPeriod ? 'menstruatie' : phaseFor(cycleDay, st.cycleLen, st.periodLen);
    if (!inPeriod && phase === 'menstruatie') phase = 'folliculair'; // menstruatie korter dan gemiddeld
    if (late) phase = 'luteaal';
    const ovulation = addDays(last.start, Math.max(st.periodLen + 2, st.cycleLen - 14) - 1);
    return {
      known: true,
      today,
      stats: st,
      lastStart: last.start,
      lastEnd: last.end,
      cycleDay,
      inPeriod,
      phase,
      nextStart,
      nextEarliest: addDays(nextStart, -st.spread),
      nextLatest: addDays(nextStart, st.spread),
      daysUntil,
      late,
      ovulation,
      fertileStart: addDays(ovulation, -5),
      fertileEnd: addDays(ovulation, 1),
    };
  }

  // Voorspelde menstruaties vooruit (voor kalender en agenda-herinneringen)
  function predictions(data, count, today) {
    const s = status(data, today);
    if (!s.known) return [];
    const out = [];
    let start = s.nextStart;
    if (s.late) start = s.today; // verwacht "elk moment"
    for (let i = 0; i < count; i++) {
      const st = i === 0 ? start : addDays(start, s.stats.cycleLen * i);
      const ov = addDays(st, -14);
      out.push({
        start: st,
        end: addDays(st, s.stats.periodLen - 1),
        ovulation: ov,
        fertileStart: addDays(ov, -5),
        fertileEnd: addDays(ov, 1),
      });
    }
    return out;
  }

  // Info per kalenderdag
  function dayInfo(data, date, today) {
    today = today || todayStr();
    const isPeriod = (data.periodDays || []).includes(date);
    const st = stats(data);
    const past = st.periods.filter(p => p.start <= date);
    let phase = null;
    let predicted = false;
    let fertile = false;
    let ovulation = false;
    if (isPeriod) phase = 'menstruatie';
    if (date > today) {
      for (const p of predictions(data, 8, today)) {
        if (date >= p.start && date <= p.end) {
          predicted = true;
        }
        if (date >= p.fertileStart && date <= p.fertileEnd) fertile = true;
        if (date === p.ovulation) ovulation = true;
      }
    }
    if (!phase && past.length) {
      const last = past[past.length - 1];
      const cd = diffDays(last.start, date) + 1;
      if (cd <= st.cycleLen + 7) {
        phase = date <= last.end ? 'menstruatie' : phaseFor(cd, st.cycleLen, st.periodLen);
        if (phase === 'menstruatie' && date > last.end) phase = 'folliculair';
        if (date <= today) {
          const ov = addDays(last.start, Math.max(st.periodLen + 2, st.cycleLen - 14) - 1);
          if (date >= addDays(ov, -5) && date <= addDays(ov, 1)) fertile = true;
          if (date === ov) ovulation = true;
        }
      }
    }
    if (predicted) phase = 'menstruatie';
    return { isPeriod, predicted, phase, fertile, ovulation };
  }

  // Een nieuwe menstruatie starten op datum: vult de gemiddelde lengte in (aanpasbaar).
  function startPeriod(data, date, len) {
    const days = new Set(data.periodDays || []);
    for (let i = 0; i < len; i++) days.add(addDays(date, i));
    return Array.from(days).sort();
  }

  // Menstruatie eerder laten stoppen: verwijder dagen na 'date' binnen dezelfde periode
  function endPeriodOn(data, date) {
    const periods = groupPeriods(data.periodDays || []);
    const p = periods.find(x => date >= x.start && date <= x.end);
    if (!p) return data.periodDays || [];
    return (data.periodDays || []).filter(d => !(d > date && d <= p.end));
  }

  const api = {
    parseDate, fmt, addDays, diffDays, todayStr,
    groupPeriods, stats, phaseFor, status, predictions, dayInfo, startPeriod, endPeriodOn,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cycle = api;
})(this);
