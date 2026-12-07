/* رسومات SVG مرسومة يدوياً (بدون صور من الإنترنت) */
(function () {
  const S = (w, h, inner, extra) =>
    `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" ${extra || ''}>${inner}</svg>`;

  const T = (x, y, txt, size, fill, weight) =>
    `<text x="${x}" y="${y}" font-family="Cairo, Tahoma, sans-serif" font-size="${size || 14}" fill="${fill || '#0f172a'}" font-weight="${weight || 700}" text-anchor="middle" direction="rtl">${txt}</text>`;

  /* ---------- شعارات الجامعة والكلية ---------- */
  function uniLogo() {
    return S(120, 120, `
      <circle cx="60" cy="60" r="56" fill="#0f766e"/>
      <circle cx="60" cy="60" r="48" fill="#ffffff"/>
      <path d="M60 24 L84 36 V62 C84 78 72 90 60 96 C48 90 36 78 36 62 V36 Z" fill="#0f766e" opacity=".12" stroke="#0f766e" stroke-width="3"/>
      <circle cx="60" cy="54" r="10" fill="#facc15" stroke="#0f766e" stroke-width="2"/>
      <path d="M60 64 v18 M50 74 h20" stroke="#0f766e" stroke-width="3" stroke-linecap="round"/>
      <path d="M44 84 q16 8 32 0" stroke="#0f766e" stroke-width="3" fill="none" stroke-linecap="round"/>
    `);
  }
  function collegeLogo() {
    return S(120, 120, `
      <circle cx="60" cy="60" r="56" fill="#1d4ed8"/>
      <circle cx="60" cy="60" r="48" fill="#ffffff"/>
      <rect x="34" y="40" width="52" height="36" rx="4" fill="#1d4ed8" opacity=".12" stroke="#1d4ed8" stroke-width="3"/>
      <path d="M60 40 v36" stroke="#1d4ed8" stroke-width="3"/>
      <path d="M42 48 h12 M42 56 h12 M66 48 h12 M66 56 h12" stroke="#1d4ed8" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M40 84 h40" stroke="#1d4ed8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="30" r="6" fill="#f59e0b"/>
    `);
  }

  /* ---------- شجرة التصنيف ---------- */
  function tree() {
    const groups = [
      { t: 'الحيوانات', c: '#0f766e' },
      { t: 'النباتات', c: '#15803d' },
      { t: 'الفطريات', c: '#b45309' },
      { t: 'الطلائعيات', c: '#7c3aed' },
      { t: 'البدائيات', c: '#be123c' }
    ];
    let boxes = '';
    groups.forEach((g, i) => {
      const x = 20 + i * 108;
      boxes += `<rect x="${x}" y="120" width="96" height="44" rx="12" fill="${g.c}" opacity=".12" stroke="${g.c}" stroke-width="2"/>` +
        T(x + 48, 148, g.t, 14, g.c, 800) +
        `<path d="M250 92 C${x + 48} 92 ${x + 48} 104 ${x + 48} 118" stroke="${g.c}" stroke-width="2" fill="none" opacity=".6"/>`;
    });
    return S(580, 190, `
      <rect x="170" y="40" width="160" height="50" rx="14" fill="#0f766e"/>
      ${T(250, 72, 'الكائنات الحية', 17, '#ffffff', 900)}
      ${boxes}
    `);
  }

  /* ---------- الخلية النباتية ---------- */
  function plantCell(labels) {
    const parts = [
      { id: 'wall', cx: 300, cy: 40, t: 'الجدار الخلوي' },
      { id: 'membrane', cx: 300, cy: 100, t: 'الغشاء الخلوي' },
      { id: 'cyto', cx: 300, cy: 200, t: 'السيتوبلازم' },
      { id: 'nucleus', cx: 300, cy: 300, t: 'النواة' },
      { id: 'chloro', cx: 300, cy: 390, t: 'البلاستيدات الخضراء' },
      { id: 'vacuole', cx: 300, cy: 480, t: 'الفجوة العصارية' }
    ];
    const marks = labels ? parts.map(p => `<circle cx="${p.cx}" cy="${p.cy}" r="5" fill="#dc2626"/>`) : '';
    return S(600, 380, `
      <rect x="30" y="30" width="540" height="320" rx="26" fill="#dcfce7" stroke="#15803d" stroke-width="9"/>
      <rect x="52" y="52" width="496" height="276" rx="18" fill="#f0fdf4" stroke="#4ade80" stroke-width="4"/>
      <ellipse cx="300" cy="190" rx="150" ry="96" fill="#bbf7d0" stroke="#16a34a" stroke-width="3" opacity=".85"/>
      ${T(300, 196, 'فجوة عصارية كبيرة', 15, '#166534', 800)}
      <circle cx="150" cy="110" r="34" fill="#a5b4fc" stroke="#4338ca" stroke-width="3"/>
      <circle cx="150" cy="110" r="14" fill="#4338ca" opacity=".7"/>
      ${T(150, 74, 'نواة', 13, '#312e81', 800)}
      <ellipse cx="430" cy="110" rx="26" ry="15" fill="#22c55e" stroke="#15803d" stroke-width="2" transform="rotate(-20 430 110)"/>
      <ellipse cx="470" cy="150" rx="26" ry="15" fill="#22c55e" stroke="#15803d" stroke-width="2" transform="rotate(15 470 150)"/>
      <ellipse cx="120" cy="250" rx="26" ry="15" fill="#22c55e" stroke="#15803d" stroke-width="2" transform="rotate(25 120 250)"/>
      <ellipse cx="470" cy="270" rx="26" ry="15" fill="#22c55e" stroke="#15803d" stroke-width="2" transform="rotate(-10 470 270)"/>
      ${T(430, 128, 'بلاستيدات', 12, '#15803d', 800)}
      ${marks}
    `, 'aria-label="رسم الخلية النباتية"');
  }

  /* ---------- الخلية الحيوانية ---------- */
  function animalCell() {
    return S(600, 380, `
      <circle cx="300" cy="190" r="160" fill="#fef2f2" stroke="#be123c" stroke-width="6"/>
      <circle cx="300" cy="190" r="146" fill="#fff1f2" stroke="#fb7185" stroke-width="3"/>
      <circle cx="270" cy="170" r="52" fill="#c7d2fe" stroke="#4338ca" stroke-width="3"/>
      <circle cx="270" cy="170" r="22" fill="#4338ca" opacity=".7"/>
      ${T(270, 108, 'نواة', 13, '#312e81', 800)}
      <ellipse cx="380" cy="130" rx="24" ry="13" fill="#fda4af" stroke="#be123c" stroke-width="2"/>
      <ellipse cx="400" cy="240" rx="24" ry="13" fill="#fda4af" stroke="#be123c" stroke-width="2"/>
      <ellipse cx="200" cy="270" rx="24" ry="13" fill="#fda4af" stroke="#be123c" stroke-width="2"/>
      <circle cx="360" cy="300" r="10" fill="#7c3aed"/>
      <circle cx="382" cy="310" r="10" fill="#7c3aed"/>
      ${T(372, 336, 'سنترولات', 12, '#5b21b6', 800)}
      ${T(300, 200, 'سيتوبلازم', 14, '#9f1239', 800)}
      ${T(300, 62, 'لا يوجد جدار خلوي ولا بلاستيدات', 14, '#9f1239', 800)}
    `, 'aria-label="رسم الخلية الحيوانية"');
  }

  /* ---------- الخلايا الجذعية ---------- */
  function stem() {
    const targets = [
      { t: 'خلية عضلية', c: '#be123c', y: 70, d: 'M470 150 C520 110 560 120 600 140' },
      { t: 'خلية عصبية', c: '#7c3aed', y: 180, d: 'M470 180 C520 180 560 180 600 180' },
      { t: 'خلية دموية', c: '#b91c1c', y: 290, d: 'M470 210 C520 250 560 280 600 300' }
    ];
    let out = '';
    targets.forEach(t => {
      out += `<path d="${t.d}" stroke="${t.c}" stroke-width="3" fill="none" stroke-dasharray="7 6" marker-end="url(#ar)"/>`;
      out += `<circle cx="630" cy="${t.y + 10}" r="30" fill="${t.c}" opacity=".15" stroke="${t.c}" stroke-width="3"/>`;
      out += T(630, t.y + 16, t.t, 13, t.c, 800);
    });
    return S(720, 360, `
      <defs><marker id="ar" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
        <path d="M0 0 L8 3 L0 6 z" fill="#334155"/></marker></defs>
      <circle cx="330" cy="180" r="86" fill="#ccfbf1" stroke="#0f766e" stroke-width="4"/>
      <circle cx="330" cy="180" r="30" fill="#0f766e" opacity=".75"/>
      ${T(330, 78, 'خلية جذعية', 16, '#0f766e', 900)}
      ${T(330, 300, 'غير متخصصة', 14, '#115e59', 800)}
      ${out}
      ${T(150, 180, 'تنقسم', 14, '#334155', 800)}
      ${T(150, 210, 'وتتخصص', 14, '#334155', 800)}
    `);
  }

  /* ---------- حركة وحيدات الخلية ---------- */
  function movement() {
    return S(720, 260, `
      <g>
        <path d="M60 130 q30 -50 70 -30 q40 20 60 -10 q25 -35 60 0 q30 30 60 10 q30 -18 55 20 q-30 60 -80 50 q-50 -12 -90 8 q-45 20 -80 -8 q-30 -22 -55 -40 z"
          fill="#a7f3d0" stroke="#047857" stroke-width="3"/>
        <circle cx="215" cy="130" r="20" fill="#047857" opacity=".35"/>
        <path d="M310 120 q30 -6 44 6" stroke="#047857" stroke-width="4" fill="none" marker-end="url(#a2)"/>
        ${T(200, 220, 'الأميبا – الأقدام الكاذبة', 14, '#065f46', 800)}
      </g>
      <g transform="translate(0,0)">
        <ellipse cx="480" cy="120" rx="58" ry="26" fill="#fde68a" stroke="#b45309" stroke-width="3"/>
        <path d="M538 120 q40 -25 70 -55" stroke="#b45309" stroke-width="3" fill="none"/>
        <circle cx="452" cy="112" r="7" fill="#b45309" opacity=".5"/>
        <circle cx="470" cy="126" r="5" fill="#15803d"/>
        <circle cx="490" cy="114" r="5" fill="#15803d"/>
        ${T(480, 200, 'اليوجلينا – السوط', 14, '#92400e', 800)}
      </g>
      <g transform="translate(0,0)">
        <path d="M120 200 q40 -26 100 -6 q30 10 20 34 q-30 20 -80 8 q-40 -10 -40 -36 z" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="3" transform="translate(420,20)"/>
        <path d="M150 225 h90" stroke="#1d4ed8" stroke-width="2" opacity=".5" transform="translate(420,20)"/>
        ${T(590, 250, 'البراميسيوم – الأهداب', 13, '#1e3a8a', 800)}
      </g>
      <defs><marker id="a2" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
        <path d="M0 0 L8 3 L0 6 z" fill="#047857"/></marker></defs>
    `);
  }

  /* ---------- عينات المجهر ---------- */
  function specimen(kind) {
    const bg = `<rect x="0" y="0" width="600" height="450" fill="#0b1220"/>`;
    const glow = `<circle cx="300" cy="225" r="200" fill="url(#lamp)"/>`;
    const defs = `<defs><radialGradient id="lamp"><stop offset="0%" stop-color="#fef9c3" stop-opacity=".55"/><stop offset="70%" stop-color="#fef9c3" stop-opacity=".06"/><stop offset="100%" stop-color="#0b1220" stop-opacity="0"/></radialGradient></defs>`;
    let body = '';
    if (kind === 'amoeba') {
      body = `<path d="M300 120 q70 -70 120 -10 q55 62 10 105 q60 40 5 95 q-60 60 -125 5 q-70 40 -110 -20 q-45 -70 10 -105 q-55 -55 5 -100 q55 -40 85 30 z"
        fill="#a7f3d0" fill-opacity=".35" stroke="#5eead4" stroke-width="3"/>
        <circle cx="300" cy="225" r="34" fill="#5eead4" fill-opacity=".3" stroke="#5eead4" stroke-width="2"/>
        <circle cx="230" cy="180" r="18" fill="#5eead4" fill-opacity=".25" stroke="#5eead4" stroke-width="2"/>
        <circle cx="360" cy="280" r="14" fill="#5eead4" fill-opacity=".25" stroke="#5eead4" stroke-width="2"/>`;
    } else if (kind === 'euglena') {
      body = `<ellipse cx="300" cy="235" rx="120" ry="60" fill="#fde68a" fill-opacity=".3" stroke="#fcd34d" stroke-width="3" transform="rotate(-18 300 235)"/>
        <path d="M415 205 q70 -40 110 -95" stroke="#fcd34d" stroke-width="4" fill="none"/>
        <circle cx="240" cy="215" r="16" fill="#f59e0b" fill-opacity=".5"/>
        <circle cx="275" cy="245" r="10" fill="#4ade80" fill-opacity=".6"/>
        <circle cx="305" cy="225" r="10" fill="#4ade80" fill-opacity=".6"/>
        <circle cx="335" cy="250" r="10" fill="#4ade80" fill-opacity=".6"/>
        <circle cx="370" cy="215" r="6" fill="#ef4444"/>`;
    } else if (kind === 'paramecium') {
      body = `<path d="M190 235 q40 -90 130 -80 q110 10 130 80 q-30 80 -130 80 q-95 0 -130 -80 z" fill="#bfdbfe" fill-opacity=".3" stroke="#93c5fd" stroke-width="3"/>
        <path d="M200 235 h210" stroke="#93c5fd" stroke-width="2" opacity=".5"/>
        <circle cx="300" cy="235" r="26" fill="#93c5fd" fill-opacity=".3" stroke="#93c5fd" stroke-width="2"/>`;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const x = 300 + Math.cos(a) * 132, y = 235 + Math.sin(a) * 84;
        body += `<line x1="${x}" y1="${y}" x2="${300 + Math.cos(a) * 152}" y2="${235 + Math.sin(a) * 100}" stroke="#93c5fd" stroke-width="2" opacity=".7"/>`;
      }
    } else if (kind === 'plant') {
      body = `<rect x="150" y="95" width="300" height="270" rx="16" fill="#bbf7d0" fill-opacity=".22" stroke="#4ade80" stroke-width="6"/>
        <rect x="166" y="111" width="268" height="238" rx="10" fill="none" stroke="#86efac" stroke-width="2"/>
        <ellipse cx="300" cy="230" rx="80" ry="52" fill="#86efac" fill-opacity=".2" stroke="#86efac" stroke-width="2"/>
        <circle cx="215" cy="165" r="24" fill="#a5b4fc" fill-opacity=".5" stroke="#c7d2fe" stroke-width="2"/>
        <ellipse cx="360" cy="160" rx="20" ry="11" fill="#4ade80" fill-opacity=".5" stroke="#86efac" stroke-width="2"/>
        <ellipse cx="390" cy="200" rx="20" ry="11" fill="#4ade80" fill-opacity=".5" stroke="#86efac" stroke-width="2"/>
        <ellipse cx="210" cy="280" rx="20" ry="11" fill="#4ade80" fill-opacity=".5" stroke="#86efac" stroke-width="2"/>`;
    } else if (kind === 'animal') {
      body = `<circle cx="300" cy="235" r="130" fill="#fecdd3" fill-opacity=".22" stroke="#fb7185" stroke-width="4"/>
        <circle cx="275" cy="215" r="42" fill="#c7d2fe" fill-opacity=".45" stroke="#c7d2fe" stroke-width="2"/>
        <circle cx="275" cy="215" r="14" fill="#c7d2fe" fill-opacity=".7"/>
        <ellipse cx="360" cy="180" rx="18" ry="10" fill="#fda4af" fill-opacity=".5" stroke="#fda4af" stroke-width="2"/>
        <ellipse cx="355" cy="295" rx="18" ry="10" fill="#fda4af" fill-opacity=".5" stroke="#fda4af" stroke-width="2"/>
        <circle cx="345" cy="250" r="7" fill="#c4b5fd"/><circle cx="362" cy="258" r="7" fill="#c4b5fd"/>`;
    } else {
      body = '';
      const rods = [[210, 190, -18], [300, 160, 12], [380, 230, -8], [250, 280, 24], [340, 300, -22]];
      rods.forEach(r => {
        body += `<g transform="translate(${r[0]},${r[1]}) rotate(${r[2]})">
          <rect x="-42" y="-16" width="84" height="32" rx="16" fill="#a7f3d0" fill-opacity=".3" stroke="#5eead4" stroke-width="3"/>
          <path d="M-42 0 q-26 -16 -46 4" stroke="#5eead4" stroke-width="2.5" fill="none"/>
          <path d="M42 0 q26 16 46 -4" stroke="#5eead4" stroke-width="2.5" fill="none"/>
        </g>`;
      });
    }
    return S(600, 450, defs + bg + glow + body, 'aria-label="منظر مجهري"');
  }

  window.Diagrams = { uniLogo, collegeLogo, tree, plantCell, animalCell, stem, movement, specimen };
})();
