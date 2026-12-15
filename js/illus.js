// Getij · eigen illustraties (SVG), getekend in de kleuren van de app
window.Illus = (function () {
  // Kleurpaletten per fase: [lucht boven, lucht onder, heuvel ver, heuvel dichtbij, accent]
  const P = {
    menstruatie: ['#7a3b3a', '#c0634d', '#9a4a42', '#6e2f2f', '#f6d9c8'],
    folliculair: ['#e9b872', '#f6dcb0', '#cf9a5a', '#b9844a', '#fff4dc'],
    eisprong: ['#a9c08f', '#e8eccf', '#8faa78', '#6f8c5c', '#fff6c9'],
    luteaal: ['#6f5470', '#b48aa9', '#7d5c7b', '#57405a', '#f1dcec'],
  };

  function grad(id, a, b) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }
  // Pseudo-willekeurig maar vast (zelfde tekening elke keer)
  function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  function scene(phase, w, h) {
    w = w || 360; h = h || 200;
    const c = P[phase] || P.menstruatie;
    const id = 'g' + phase + w;
    const r = rnd(phase.length * 31 + w);
    let extra = '';
    if (phase === 'menstruatie') {
      // Maan, sterren, zachte sneeuw
      extra += `<circle cx="${w * 0.74}" cy="${h * 0.3}" r="${h * 0.14}" fill="${c[4]}" opacity=".95"/>`;
      extra += `<circle cx="${w * 0.74 + h * 0.05}" cy="${h * 0.27}" r="${h * 0.13}" fill="${c[0]}" opacity=".55"/>`;
      for (let i = 0; i < 26; i++) extra += `<circle class="il-twinkle" style="animation-delay:${(r() * 4).toFixed(2)}s" cx="${(r() * w).toFixed(1)}" cy="${(r() * h * 0.6).toFixed(1)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="#fff" opacity=".8"/>`;
    } else if (phase === 'folliculair') {
      // Laagstaande zon en ontspruitende blaadjes
      extra += `<circle cx="${w * 0.22}" cy="${h * 0.52}" r="${h * 0.16}" fill="${c[4]}" opacity=".9"/>`;
      for (let i = 0; i < 7; i++) {
        const x = w * (0.42 + i * 0.08), y = h * (0.78 - (i % 3) * 0.04);
        extra += `<g class="il-sway" style="transform-origin:${x}px ${y}px;animation-delay:${i * 0.3}s"><path d="M${x} ${y} q 0 -${h * 0.12} 0 -${h * 0.16}" stroke="#7d8f55" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M${x} ${y - h * 0.12} c ${h * 0.06} -${h * 0.04} ${h * 0.1} -${h * 0.02} ${h * 0.1} 0 c -${h * 0.05} ${h * 0.03} -${h * 0.08} ${h * 0.02} -${h * 0.1} 0z" fill="#9fb07a"/><path d="M${x} ${y - h * 0.08} c -${h * 0.06} -${h * 0.04} -${h * 0.1} -${h * 0.02} -${h * 0.1} 0 c ${h * 0.05} ${h * 0.03} ${h * 0.08} ${h * 0.02} ${h * 0.1} 0z" fill="#b5c48e"/></g>`;
      }
    } else if (phase === 'eisprong') {
      // Volle zon met stralen, bloemetjes
      const sx = w * 0.7, sy = h * 0.32, sr = h * 0.15;
      extra += `<g class="il-spin" style="transform-origin:${sx}px ${sy}px">`;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        extra += `<line x1="${sx + Math.cos(a) * sr * 1.3}" y1="${sy + Math.sin(a) * sr * 1.3}" x2="${sx + Math.cos(a) * sr * 1.75}" y2="${sy + Math.sin(a) * sr * 1.75}" stroke="${c[4]}" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
      }
      extra += `</g><circle cx="${sx}" cy="${sy}" r="${sr}" fill="#fff2b8"/>`;
      for (let i = 0; i < 9; i++) {
        const x = w * (0.08 + r() * 0.5), y = h * (0.82 + r() * 0.1);
        extra += `<g><circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".9"/><circle cx="${x}" cy="${y}" r="1.8" fill="#e8b85b"/></g>`;
      }
    } else {
      // Halve maan en vallende blaadjes
      extra += `<circle cx="${w * 0.2}" cy="${h * 0.28}" r="${h * 0.12}" fill="${c[4]}" opacity=".9"/><circle cx="${w * 0.2 + h * 0.06}" cy="${h * 0.25}" r="${h * 0.11}" fill="${c[0]}"/>`;
      const cols = ['#d9895f', '#c96d4f', '#e2a861', '#a8564a'];
      for (let i = 0; i < 10; i++) {
        const x = w * (0.3 + r() * 0.65), y = h * (0.08 + r() * 0.55), rot = Math.round(r() * 180);
        extra += `<path class="il-fall" style="animation-delay:${(r() * 6).toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})" d="M0 0 c 6 -6 14 -6 18 0 c -4 6 -12 6 -18 0z" fill="${cols[i % 4]}" opacity=".9"/>`;
      }
    }
    return `<svg class="illus" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>${grad(id, c[0], c[1])}</defs>
      <rect width="${w}" height="${h}" fill="url(#${id})"/>
      ${extra}
      <path d="M0 ${h * 0.72} C ${w * 0.2} ${h * 0.6}, ${w * 0.4} ${h * 0.66}, ${w * 0.58} ${h * 0.7} S ${w * 0.88} ${h * 0.62}, ${w} ${h * 0.68} V ${h} H 0 Z" fill="${c[2]}" opacity=".85"/>
      <path d="M0 ${h * 0.84} C ${w * 0.25} ${h * 0.76}, ${w * 0.5} ${h * 0.9}, ${w * 0.75} ${h * 0.82} S ${w * 0.95} ${h * 0.8}, ${w} ${h * 0.84} V ${h} H 0 Z" fill="${c[3]}"/>
    </svg>`;
  }

  // Welkomstillustraties
  function intro(n) {
    const W = 300, H = 260;
    if (n === 0) {
      // Golven en maan: het logo groot
      return `<svg class="intro-ill" viewBox="0 0 ${W} ${H}"><circle cx="150" cy="130" r="110" fill="var(--accent-soft)"/>
        <circle class="il-float" cx="190" cy="80" r="26" fill="var(--accent)"/>
        <path class="il-wave" d="M40 150 C 70 120, 100 120, 130 150 S 190 180, 260 150" stroke="var(--accent)" stroke-width="14" fill="none" stroke-linecap="round"/>
        <path class="il-wave2" d="M60 190 C 85 170, 110 170, 135 190 S 185 210, 240 190" stroke="var(--c-foll)" stroke-width="10" fill="none" stroke-linecap="round"/></svg>`;
    }
    if (n === 1) {
      // Ring met vier fasen
      const cols = ['var(--c-mens)', 'var(--c-foll)', 'var(--c-ovu)', 'var(--c-lut)'];
      let arcs = '';
      const R = 90, cx = 150, cy = 130;
      const pt = a => [cx + R * Math.cos((a - 90) * Math.PI / 180), cy + R * Math.sin((a - 90) * Math.PI / 180)];
      [[0, 60], [64, 160], [164, 200], [204, 356]].forEach(([a, b], i) => {
        const [x0, y0] = pt(a), [x1, y1] = pt(b);
        arcs += `<path class="il-draw" style="animation-delay:${i * 0.25}s" d="M${x0} ${y0} A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}" stroke="${cols[i]}" stroke-width="22" fill="none" stroke-linecap="round"/>`;
      });
      return `<svg class="intro-ill" viewBox="0 0 ${W} ${H}">${arcs}<text x="150" y="128" text-anchor="middle" font-family="ui-serif, Georgia" font-size="40" font-weight="600" fill="var(--ink)">14</text><text x="150" y="152" text-anchor="middle" font-size="13" fill="var(--muted)">cyclusdag</text></svg>`;
    }
    if (n === 2) {
      // Twee cirkels met een hartje: samen
      return `<svg class="intro-ill" viewBox="0 0 ${W} ${H}"><circle cx="115" cy="130" r="72" fill="var(--c-mens)" opacity=".75"/><circle cx="185" cy="130" r="72" fill="var(--c-lut)" opacity=".7"/>
        <path class="il-beat" d="M150 165 C 150 165, 118 145, 118 124 C 118 112, 128 104, 138 104 C 144 104, 148 108, 150 112 C 152 108, 156 104, 162 104 C 172 104, 182 112, 182 124 C 182 145, 150 165, 150 165 Z" fill="#fff" style="transform-origin:150px 135px"/></svg>`;
    }
    // Schild met blaadje: privacy
    return `<svg class="intro-ill" viewBox="0 0 ${W} ${H}"><circle cx="150" cy="130" r="105" fill="var(--accent-soft)"/>
      <path d="M150 50 L210 72 V 128 C 210 170, 182 196, 150 210 C 118 196, 90 170, 90 128 V 72 Z" fill="var(--card)" stroke="var(--accent)" stroke-width="6" stroke-linejoin="round"/>
      <path class="il-sway" style="transform-origin:150px 160px" d="M150 160 C 150 130, 165 112, 185 106 C 182 130, 170 150, 150 160 Z M150 160 C 150 136, 138 120, 120 114 C 122 136, 134 152, 150 160 Z" fill="var(--c-ovu)"/></svg>`;
  }

  // Omslagen voor artikelen per categorie
  const CAT = {
    basis: ['#c0634d', '#f3ddd3'], fases: ['#d6a464', '#f6e6cc'], klachten: ['#b9644c', '#f1d6cc'],
    pms: ['#9c7a98', '#ecdde9'], zelfzorg: ['#93a883', '#e3ead9'], voeding: ['#cf8f4e', '#f6e2cc'],
    partner: ['#8a6f9e', '#e7def0'], huisarts: ['#6f8c8a', '#dce8e6'],
  };
  function cover(cat, seed, w, h) {
    w = w || 300; h = h || 170;
    const [a, b] = CAT[cat] || CAT.basis;
    const r = rnd(seed * 7 + 3);
    let blobs = '';
    for (let i = 0; i < 4; i++) {
      const x = r() * w, y = r() * h, rr = 30 + r() * 70;
      blobs += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr.toFixed(0)}" fill="${a}" opacity="${(0.12 + r() * 0.25).toFixed(2)}"/>`;
    }
    const icons = {
      basis: `<circle cx="0" cy="0" r="26" fill="none" stroke="${a}" stroke-width="8" stroke-dasharray="40 8"/>`,
      fases: `<circle cx="-14" cy="0" r="14" fill="${a}"/><circle cx="14" cy="0" r="14" fill="${a}" opacity=".5"/>`,
      klachten: `<path d="M-22 6 C -10 -16, 10 -16, 22 6" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="0" cy="14" r="5" fill="${a}"/>`,
      pms: `<path d="M-24 10 C -12 -10, 0 20, 12 0 S 24 -6, 28 -2" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
      zelfzorg: `<path d="M0 22 C 0 0, 12 -14, 28 -18 C 26 4, 16 18, 0 22 Z M0 22 C 0 2, -10 -10, -24 -14 C -22 6, -12 18, 0 22 Z" fill="${a}"/>`,
      voeding: `<circle cx="0" cy="4" r="20" fill="${a}"/><path d="M0 -16 C 4 -26, 12 -28, 16 -26" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      partner: `<circle cx="-12" cy="0" r="18" fill="${a}" opacity=".7"/><circle cx="12" cy="0" r="18" fill="${a}"/>`,
      huisarts: `<rect x="-7" y="-24" width="14" height="48" rx="4" fill="${a}"/><rect x="-24" y="-7" width="48" height="14" rx="4" fill="${a}"/>`,
    };
    return `<svg class="cover" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${w}" height="${h}" fill="${b}"/>${blobs}<g transform="translate(${w / 2} ${h / 2})">${icons[cat] || icons.basis}</g></svg>`;
  }

  return { scene, intro, cover, CAT };
})();
