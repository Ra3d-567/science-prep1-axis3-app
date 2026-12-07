/* الأنشطة التفاعلية: سحب وإفلات، استكشاف الخلية، مقارنة، مطابقة */
(function () {
  const CFG = {
    sort1: {
      title: 'صنّف الكائنات التالية في مجموعتها الصحيحة',
      bins: ['الحيوانات', 'النباتات', 'الفطريات', 'الطلائعيات', 'البدائيات'],
      cards: [
        { t: 'الصقر', b: 'الحيوانات' },
        { t: 'الضفدع', b: 'الحيوانات' },
        { t: 'القمح', b: 'النباتات' },
        { t: 'عيش الغراب', b: 'الفطريات' },
        { t: 'الأميبا', b: 'الطلائعيات' },
        { t: 'البكتيريا', b: 'البدائيات' }
      ]
    },
    sort2: {
      title: 'صنّف الميكروبات: نافع أم ضار؟',
      bins: ['نافع', 'ضار'],
      cards: [
        { t: 'بكتيريا العقد الجذرية', b: 'نافع' },
        { t: 'الخميرة (الخبز)', b: 'نافع' },
        { t: 'بكتيريا اللبن (الزبادي)', b: 'نافع' },
        { t: 'البنسيليوم (مضاد حيوي)', b: 'نافع' },
        { t: 'فيروس الإنفلونزا', b: 'ضار' },
        { t: 'سالمونيلا التيفويد', b: 'ضار' },
        { t: 'أميبا الدوسنتاريا', b: 'ضار' },
        { t: 'بكتيريا التسمم الغذائي', b: 'ضار' }
      ]
    }
  };

  function el(html) {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  /* ---------- سحب وإفلات + اختيار باللمس ---------- */
  function sort(container, key, onDone) {
    const cfg = CFG[key];
    container.innerHTML = '';
    const wrap = el(`<div>
      <h4 style="margin:.2rem 0 .4rem">${cfg.title}</h4>
      <p class="muted" style="font-size:.85rem;margin:0 0 .4rem">اسحب البطاقة إلى الصندوق، أو اضغط البطاقة ثم اضغط الصندوق (يعمل على الموبايل).</p>
      <div class="chips" data-chips></div>
      <div class="bins" data-bins></div>
      <div class="row" style="margin-top:.6rem">
        <button class="btn btn-sm btn-ghost" data-reset>إعادة المحاولة</button>
        <span class="spacer"></span>
        <span class="muted" style="font-size:.85rem" data-count>0 / ${cfg.cards.length}</span>
      </div>
      <div class="feedback" data-fb></div>
    </div>`);
    container.appendChild(wrap);

    const chipsBox = wrap.querySelector('[data-chips]');
    const binsBox = wrap.querySelector('[data-bins]');
    const fb = wrap.querySelector('[data-fb]');
    const counter = wrap.querySelector('[data-count]');
    let placed = 0;
    let selected = null;

    const cards = cfg.cards.map((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.draggable = true;
      b.textContent = c.t;
      b.dataset.idx = i;
      b.dataset.bin = c.b;
      b.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', i); selected = b; });
      b.addEventListener('click', () => {
        if (b.classList.contains('done')) return;
        chipsBox.querySelectorAll('.chip').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
        selected = b;
      });
      chipsBox.appendChild(b);
      return b;
    });

    const bins = cfg.bins.map(name => {
      const bin = el(`<div class="bin" data-name="${name}">
        <h4>${name}</h4><div class="placed"></div>
      </div>`);
      bin.addEventListener('dragover', e => { e.preventDefault(); bin.classList.add('over'); });
      bin.addEventListener('dragleave', () => bin.classList.remove('over'));
      bin.addEventListener('drop', e => {
        e.preventDefault(); bin.classList.remove('over');
        const i = Number(e.dataTransfer.getData('text/plain'));
        place(cards[i], bin);
      });
      bin.addEventListener('click', () => { if (selected) place(selected, bin); });
      binsBox.appendChild(bin);
      return bin;
    });

    function place(card, bin) {
      if (!card || card.classList.contains('done')) return;
      const ok = card.dataset.bin === bin.dataset.name;
      const chip = document.createElement('span');
      chip.textContent = card.textContent;
      bin.querySelector('.placed').appendChild(chip);
      card.classList.add('done');
      card.classList.remove('selected');
      card.style.display = 'none';
      selected = null;
      placed++;
      counter.textContent = `${placed} / ${cfg.cards.length}`;
      if (!ok) {
        bin.classList.add('bad');
        fb.className = 'feedback no';
        fb.textContent = 'مش دقيق: ' + card.textContent + ' مش من ' + bin.dataset.name + '. جرّب تاني.';
        setTimeout(() => {
          chip.remove();
          card.style.display = '';
          card.classList.remove('done');
          bin.classList.remove('bad');
          placed--;
          counter.textContent = `${placed} / ${cfg.cards.length}`;
        }, 1400);
      } else {
        bin.classList.add('good');
        fb.className = 'feedback ok';
        fb.textContent = 'صح! ' + card.textContent + ' من ' + bin.dataset.name + '.';
      }
      if (placed === cfg.cards.length) {
        fb.className = 'feedback ok';
        fb.textContent = 'ممتاز! صنّفت كل الكائنات بشكل صحيح ✅';
        bins.forEach(b => b.classList.add('good'));
        onDone && onDone();
      }
    }

    wrap.querySelector('[data-reset]').addEventListener('click', () => sort(container, key, onDone));
  }

  /* ---------- استكشاف أجزاء الخلية ---------- */
  const ORGANELLES = [
    { id: 'wall', name: 'الجدار الخلوي', info: 'جدار صلب يحيط بالخلية النباتية ويدعمها ويحميها. لا يوجد في الخلية الحيوانية.' },
    { id: 'membrane', name: 'الغشاء الخلوي', info: 'غشاء يحيط بالخلية وينظّم دخول المواد وخروجها. يوجد في النباتية والحيوانية.' },
    { id: 'cyto', name: 'السيتوبلازم', info: 'مادة هلامية تتم فيها معظم التفاعلات الحيوية، وتحتوي على العضيات.' },
    { id: 'nucleus', name: 'النواة', info: 'تحتوي المادة الوراثية (DNA) وتنظّم أنشطة الخلية كلها.' },
    { id: 'chloro', name: 'البلاستيدات الخضراء', info: 'تحتوي الكلوروفيل وتقوم بالبناء الضوئي لصنع الغذاء. توجد في الخلية النباتية فقط.' },
    { id: 'vacuole', name: 'الفجوة العصارية', info: 'تجويف كبير في الخلية النباتية يخزن الماء والأملاح، ويكون صغيراً في الخلية الحيوانية.' }
  ];

  function cellExplorer(container, onDone) {
    container.innerHTML = '';
    const wrap = el(`<div>
      <h4 style="margin:.2rem 0 .4rem">اضغط على أي جزء في الرسم أو على اسمه لتقرأ وظيفته</h4>
      <div class="grid grid-2" style="align-items:start">
        <div data-cell></div>
        <div>
          <div class="row" data-btns style="gap:.35rem"></div>
          <div class="callout" data-info style="margin-top:.6rem">اختر جزءاً من الخلية لعرض وظيفته.</div>
          <div class="muted" style="font-size:.85rem" data-progress>0 / ${ORGANELLES.length}</div>
        </div>
      </div>
    </div>`);
    container.appendChild(wrap);
    wrap.querySelector('[data-cell]').innerHTML = window.Diagrams.plantCell(false);

    const seen = new Set();
    const info = wrap.querySelector('[data-info]');
    const prog = wrap.querySelector('[data-progress]');
    const svg = wrap.querySelector('svg');

    function show(o) {
      info.innerHTML = `<strong>${o.name}:</strong> ${o.info}`;
      if (!seen.has(o.id)) {
        seen.add(o.id);
        prog.textContent = `${seen.size} / ${ORGANELLES.length}`;
      }
      if (seen.size === ORGANELLES.length) {
        info.innerHTML += '<br><strong style="color:#15803d">أتممت استكشاف كل أجزاء الخلية ✅</strong>';
        onDone && onDone();
      }
    }

    ORGANELLES.forEach(o => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-sm btn-ghost';
      b.textContent = o.name;
      b.addEventListener('click', () => show(o));
      wrap.querySelector('[data-btns]').appendChild(b);
    });

    // نقاط قابلة للضغط داخل الرسم
    const hotspots = [
      { id: 'wall', x: 30, y: 190 },
      { id: 'membrane', x: 60, y: 190 },
      { id: 'cyto', x: 300, y: 320 },
      { id: 'nucleus', x: 150, y: 110 },
      { id: 'chloro', x: 430, y: 110 },
      { id: 'vacuole', x: 300, y: 190 }
    ];
    hotspots.forEach(h => {
      const o = ORGANELLES.find(x => x.id === h.id);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      g.setAttribute('cx', h.x); g.setAttribute('cy', h.y); g.setAttribute('r', 16);
      g.setAttribute('fill', '#0f766e'); g.setAttribute('fill-opacity', '.18');
      g.setAttribute('stroke', '#0f766e'); g.setAttribute('stroke-width', '2');
      g.style.cursor = 'pointer';
      g.addEventListener('click', () => show(o));
      svg.appendChild(g);
    });
  }

  /* ---------- جدول المقارنة ---------- */
  const CMP = [
    { s: 'الجدار الخلوي', a: 'نباتية فقط' },
    { s: 'البلاستيدات الخضراء', a: 'نباتية فقط' },
    { s: 'السنترولات (المركزات)', a: 'حيوانية فقط' },
    { s: 'الغشاء الخلوي', a: 'كلتاهما' },
    { s: 'السيتوبلازم', a: 'كلتاهما' },
    { s: 'فجوة عصارية كبيرة', a: 'نباتية فقط' }
  ];

  function compare(container, onDone) {
    container.innerHTML = '';
    const opts = ['نباتية فقط', 'حيوانية فقط', 'كلتاهما'];
    const wrap = el(`<div>
      <h4 style="margin:.2rem 0 .4rem">اختر الإجابة الصحيحة لكل صفة</h4>
      <div data-rows></div>
      <div class="row" style="margin-top:.5rem">
        <button class="btn btn-sm btn-primary" data-check>تحقق من الإجابة</button>
        <button class="btn btn-sm btn-ghost" data-reset>إعادة</button>
      </div>
      <div class="feedback" data-fb></div>
    </div>`);
    container.appendChild(wrap);
    const rows = wrap.querySelector('[data-rows]');
    CMP.forEach((r, i) => {
      const row = el(`<div class="row" style="justify-content:space-between;background:#fff;border:1px solid var(--line);border-radius:12px;padding:.45rem .6rem;margin:.35rem 0">
        <span style="font-weight:700">${r.s}</span>
        <select data-i="${i}" style="max-width:190px;padding:.35rem .5rem">
          <option value="">— اختر —</option>
          ${opts.map(o => `<option value="${o}">${o}</option>`).join('')}
        </select>
      </div>`);
      rows.appendChild(row);
    });
    wrap.querySelector('[data-check]').addEventListener('click', () => {
      const fb = wrap.querySelector('[data-fb]');
      let ok = 0;
      rows.querySelectorAll('select').forEach(sel => {
        const i = Number(sel.dataset.i);
        const good = sel.value === CMP[i].a;
        sel.style.borderColor = good ? '#15803d' : '#dc2626';
        sel.style.background = good ? '#f0fdf4' : '#fef2f2';
        if (good) ok++;
      });
      if (ok === CMP.length) {
        fb.className = 'feedback ok';
        fb.textContent = 'رائع! كل المقارنة صحيحة ✅';
        onDone && onDone();
      } else {
        fb.className = 'feedback no';
        fb.textContent = `صحيح ${ok} من ${CMP.length}. راجع الصفوف الملوّنة بالأحمر وحاول تاني.`;
      }
    });
    wrap.querySelector('[data-reset]').addEventListener('click', () => compare(container, onDone));
  }

  /* ---------- مطابقة وسيلة الحركة ---------- */
  const MATCH = [
    { a: 'الأميبا', b: 'الأقدام الكاذبة' },
    { a: 'اليوجلينا', b: 'السوط' },
    { a: 'البراميسيوم', b: 'الأهداب' }
  ];

  function match(container, onDone) {
    container.innerHTML = '';
    const wrap = el(`<div>
      <h4 style="margin:.2rem 0 .4rem">اضغط الكائن ثم اضغط وسيلة الحركة الصحيحة</h4>
      <div class="grid grid-2">
        <div><p class="muted" style="font-size:.85rem;margin:0">الكائنات</p><div class="chips" data-a></div></div>
        <div><p class="muted" style="font-size:.85rem;margin:0">وسائل الحركة</p><div class="chips" data-b></div></div>
      </div>
      <div class="feedback" data-fb></div>
    </div>`);
    container.appendChild(wrap);
    let pickedA = null, solved = 0;
    const fb = wrap.querySelector('[data-fb]');

    MATCH.forEach(m => {
      const a = document.createElement('button');
      a.type = 'button'; a.className = 'chip'; a.textContent = m.a; a.dataset.k = m.a;
      a.addEventListener('click', () => {
        if (a.classList.contains('done')) return;
        wrap.querySelectorAll('[data-a] .chip').forEach(x => x.classList.remove('selected'));
        a.classList.add('selected'); pickedA = m.a;
      });
      wrap.querySelector('[data-a]').appendChild(a);
    });

    MATCH.slice().sort(() => Math.random() - .5).forEach(m => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = m.b; b.dataset.k = m.a;
      b.addEventListener('click', () => {
        if (!pickedA) { fb.className = 'feedback no'; fb.textContent = 'اختر الكائن أولاً.'; return; }
        if (b.dataset.k === pickedA) {
          b.classList.add('done'); b.style.background = '#dcfce7';
          const a = wrap.querySelector(`[data-a] .chip[data-k="${pickedA}"]`);
          a.classList.add('done'); a.classList.remove('selected');
          solved++;
          fb.className = 'feedback ok'; fb.textContent = 'صح!';
          if (solved === MATCH.length) {
            fb.textContent = 'أتممت المطابقة ✅';
            onDone && onDone();
          }
        } else {
          fb.className = 'feedback no'; fb.textContent = 'مش صح، جرّب وسيلة تانية.';
        }
        pickedA = null;
      });
      wrap.querySelector('[data-b]').appendChild(b);
    });
  }

  window.Activities = {
    render(container, type, onDone) {
      if (type === 'sort1' || type === 'sort2') return sort(container, type, onDone);
      if (type === 'cell-explorer') return cellExplorer(container, onDone);
      if (type === 'compare') return compare(container, onDone);
      if (type === 'match-move') return match(container, onDone);
      container.textContent = 'نشاط غير معروف';
    }
  };
})();
