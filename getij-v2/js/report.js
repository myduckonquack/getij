// Getij · overzicht voor de huisarts (printbaar / bewaren als PDF)
window.Report = {
  build(data, name) {
    const C = window.Cycle, T = window.CONTENT;
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const st = C.stats(data);
    const today = C.todayStr();
    const logs = data.logs || {};
    const periods = st.periods.slice(-6);
    const nl = s => { const d = C.parseDate(s); return d.getUTCDate() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCFullYear(); };

    // Rijen per menstruatie
    const rows = periods.map((p, i) => {
      const next = st.periods[st.periods.indexOf(p) + 1];
      let heavy = 0, maxPain = null, pk = 0;
      for (let d = p.start; d <= p.end; d = C.addDays(d, 1)) {
        const l = logs[d];
        if (!l) continue;
        if (l.flow === 'hevig') heavy++;
        if (l.pain != null) maxPain = Math.max(maxPain || 0, l.pain);
        if (l.painkiller) pk++;
      }
      return `<tr><td>${nl(p.start)}</td><td>${p.days}</td><td>${next ? C.diffDays(p.start, next.start) : '–'}</td><td>${heavy}</td><td>${maxPain == null ? '–' : maxPain}</td><td>${pk}</td></tr>`;
    }).join('');

    // Klachtenkalender: laatste 3 cycli, per cyclusdag
    const recent = st.periods.slice(-4);
    const symptomSet = {};
    Object.entries(logs).forEach(([d, l]) => {
      if (recent.length && d >= recent[0].start) [...(l.symptoms || []), ...(l.moods || [])].forEach(s => (symptomSet[s] = (symptomSet[s] || 0) + 1));
    });
    const topSymptoms = Object.entries(symptomSet).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);
    const maxLen = Math.min(40, Math.max(st.cycleLen, ...st.cycleLengths.slice(-3), 28));
    let grid = '';
    recent.slice(0, -1).concat(recent.slice(-1)).forEach((p, idx) => {
      const next = recent[idx + 1];
      const len = next ? C.diffDays(p.start, next.start) : Math.min(maxLen, C.diffDays(p.start, today) + 1);
      grid += `<tr class="cyc"><th colspan="${maxLen + 1}">Cyclus vanaf ${nl(p.start)}</th></tr>`;
      topSymptoms.forEach(s => {
        let cells = '';
        for (let cd = 1; cd <= maxLen; cd++) {
          const d = C.addDays(p.start, cd - 1);
          const l = logs[d];
          const has = cd <= len && l && [...(l.symptoms || []), ...(l.moods || [])].includes(s);
          const bleed = cd <= len && (data.periodDays || []).includes(d);
          cells += `<td class="${has ? 'x' : ''} ${bleed ? 'b' : ''}">${has ? '●' : ''}</td>`;
        }
        grid += `<tr><td class="lbl">${esc(s)}</td>${cells}</tr>`;
      });
    });
    let head = '<tr><td class="lbl">Cyclusdag</td>';
    for (let cd = 1; cd <= maxLen; cd++) head += `<td class="h">${cd}</td>`;
    head += '</tr>';

    const sig = C.signals(data, today).map(k => `<li>${esc(T.signals[k].t)}</li>`).join('');
    const pat = C.patterns(data).insights.map(i => `<li>${esc(i.text)}</li>`).join('');
    const notes = Object.entries(logs).filter(([d, l]) => l.note && recent.length && d >= recent[0].start).sort().slice(-12)
      .map(([d, l]) => `<li><b>${nl(d)}</b>: ${esc(l.note)}</li>`).join('');

    return `
      <div class="report">
        <h1>Cyclusoverzicht${name ? ' · ' + esc(name) : ''}</h1>
        <p class="meta">Gemaakt met Getij op ${nl(today)}. Gegevens zijn zelf bijgehouden.</p>
        <div class="kpis">
          <div><b>${st.cycleLen}</b><span>gem. cycluslengte (dagen)</span></div>
          <div><b>${st.shortest ? st.shortest + '–' + st.longest : '–'}</b><span>kortste–langste</span></div>
          <div><b>${st.periodLen}</b><span>gem. duur menstruatie</span></div>
          <div><b>${st.basedOn}</b><span>cycli gemeten</span></div>
        </div>
        <h2>Menstruaties</h2>
        <table class="t"><thead><tr><th>Start</th><th>Duur</th><th>Cyclus</th><th>Dagen hevig</th><th>Max. pijn (0–10)</th><th>Dagen pijnstiller</th></tr></thead><tbody>${rows || '<tr><td colspan="6">Nog geen gegevens</td></tr>'}</tbody></table>
        ${topSymptoms.length ? `<h2>Klachtenkalender</h2><p class="meta">● = klacht genoteerd · gekleurde achtergrond = bloedverlies</p><div class="gridwrap"><table class="g">${head}${grid}</table></div>` : ''}
        ${pat ? `<h2>Opvallende patronen</h2><ul>${pat}</ul>` : ''}
        ${sig ? `<h2>Om te bespreken</h2><ul>${sig}</ul>` : ''}
        ${notes ? `<h2>Notities</h2><ul class="notes">${notes}</ul>` : ''}
      </div>`;
  },
};
