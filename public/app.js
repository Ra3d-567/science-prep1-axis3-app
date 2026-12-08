'use strict';

const appEl = document.getElementById('app');
const S = {
  content: null,
  state: null,
  token: localStorage.getItem('axis3_token') || null,
  timer: null,
  testCtx: null
};

/* ---------------- helpers ---------------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function el(html) {
  const d = document.createElement('div');
  d.innerHTML = html.trim();
  return d.firstElementChild;
}
function toast(msg, ms) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(t._id);
  t._id = setTimeout(() => { t.hidden = true; }, ms || 2600);
}
async function api(path, opts) {
  opts = opts || {};
  const headers = { 'Content-Type': 'application/json' };
  if (S.token) headers['x-sid'] = S.token;
  const res = await fetch(path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin'
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* ignore */ }
  if (!res.ok) throw new Error((data && data.error) || ('خطأ في الاتصال (' + res.status + ')'));
  return data;
}
function nav(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}
function stopTimer() {
  if (S.timer) { clearInterval(S.timer); S.timer = null; }
  const pill = document.getElementById('timerPill');
  if (pill) pill.hidden = true;
}
function startTimer(seconds, onEnd) {
  stopTimer();
  const pill = document.getElementById('timerPill');
  const txt = document.getElementById('timerText');
  if (!pill || !txt) return;
  pill.hidden = false;
  let left = seconds;
  const paint = () => {
    const m = String(Math.floor(left / 60)).padStart(2, '0');
    const s = String(left % 60).padStart(2, '0');
    txt.textContent = m + ':' + s;
    pill.classList.toggle('timer-warn', left <= 60);
    const big = document.querySelector('[data-big-timer]');
    if (big) big.textContent = m + ':' + s;
  };
  paint();
  S.timer = setInterval(() => {
    left--;
    if (left <= 0) { left = 0; paint(); stopTimer(); onEnd && onEnd(); return; }
    paint();
  }, 1000);
}

/* ---------------- أرقام LTR داخل واجهة RTL ---------------- */
const ltr = s => `<bdi class="ltr-num">${s}</bdi>`;
const sc = (a, b) => ltr(`${a} / ${b}`);
const pc = n => ltr(`${n}%`);

/* ---------------- header / progress ---------------- */
function paintHeader() {
  const top = document.getElementById('topbar');
  const pill = document.getElementById('studentPill');
  const fill = document.getElementById('progressFill');
  const label = document.getElementById('progressLabel');
  const menu = document.getElementById('menu');
  if (!S.state) { top.hidden = true; return; }
  top.hidden = false;
  pill.hidden = false;
  pill.textContent = S.state.student.name + ' · ' + S.state.student.group;
  const p = S.state.progress || 0;
  fill.style.width = p + '%';
  label.textContent = p + '%';
  const links = [
    ['#/home', 'الرئيسية'], ['#/modules', 'الموديولات'], ['#/pretest', 'الاختبار القبلي'],
    ['#/microscope', 'المجهر الافتراضي'], ['#/glossary', 'المعجم'], ['#/forum', 'منتدى النقاش'],
    ['#/posttest', 'الاختبار البعدي'], ['#/credits', 'فريق العمل']
  ];
  menu.innerHTML = links.map(l => `<a href="${l[0]}">${l[1]}</a>`).join('');
}

/* ---------------- boot ---------------- */
async function boot() {
  try {
    S.content = await api('/api/content');
    if (S.token) {
      try { S.state = await api('/api/state'); }
      catch (e) { S.token = null; localStorage.removeItem('axis3_token'); S.state = null; }
    }
    paintHeader();
    render();
  } catch (e) {
    appEl.innerHTML = `<div class="card center"><h2>تعذر تحميل الموقع</h2>
      <p class="muted">${esc(e.message)}</p>
      <button class="btn btn-primary" onclick="location.reload()">إعادة المحاولة</button></div>`;
  }
}

/* ---------------- router ---------------- */
function render() {
  stopTimer();
  const rawFull = (location.hash || '#/').replace(/^#\/?/, '');
  const raw = rawFull.split('?')[0];
  const parts = raw.split('/').filter(Boolean);
  const page = parts[0] || 'splash';
  paintHeader();
  window.scrollTo({ top: 0 });

  if (!S.content) return;
  switch (page) {
    case 'splash': return screenSplash();
    case 'login': return screenLogin();
    case 'intro': return screenIntro();
    case 'home': return screenHome();
    case 'modules': return screenModules();
    case 'credits': return screenCredits();
    case 'pretest-intro': return screenPretestIntro();
    case 'pretest': return screenTest('pretest', 0);
    case 'posttest': return screenTest('posttest', 0);
    case 'module': return screenModule(Number(parts[1] || 1));
    case 'moduletest': return screenTest('module', Number(parts[1] || 1));
    case 'microscope': return screenMicroscope();
    case 'glossary': return screenGlossary();
    case 'forum': return screenForum();
    case 'teacher': return screenTeacher();
    default: return screenSplash();
  }
}
window.addEventListener('hashchange', render);

/* ---------------- 1) الشاشة الافتتاحية ---------------- */
function screenSplash() {
  appEl.innerHTML = `
    <section class="splash">
      <div class="logos">
        <img class="logo-img" src="/assets/logo-univ.png" alt="شعار جامعة المنوفية">
        <img class="logo-img" src="/assets/logo-fac.png" alt="شعار كلية التربية النوعية">
        <img class="logo-img" src="/assets/logo-dept.png" alt="شعار قسم تكنولوجيا التعليم والحاسب الآلي">
      </div>
      <p class="muted" style="margin:0">جامعة المنوفية · كلية التربية النوعية · قسم تكنولوجيا التعليم والحاسب الآلي</p>
      <h1>مقرر العلوم – الصف الأول الإعدادي</h1>
      <p class="sub">الفصل الدراسي الأول – المحور الثالث: <strong>الكائنات الحية وتركيبها وعملياتها</strong></p>
      <div class="badge-line">
        <span class="pill">٤ موديولات</span>
        <span class="pill">اختبار قبلي وبعدي</span>
        <span class="pill">مجهر افتراضي</span>
        <span class="pill">فكر – زاوج – شارك</span>
      </div>
      <button class="btn btn-primary" id="startBtn">ابدأ التعلم</button>
      <a class="btn btn-ghost btn-sm" href="#/teacher">لوحة المعلم</a>
    </section>`;
  document.getElementById('startBtn').addEventListener('click', () => {
    nav(S.state ? '#/home' : '#/login');
  });
}

/* ---------------- 2) شاشة الدخول ---------------- */
function screenLogin() {
  appEl.innerHTML = `
    <div class="card" style="max-width:520px;margin:1rem auto">
      <h2>تسجيل الدخول</h2>
      <p class="muted">اكتب اسمك بالكامل وكود المجموعة الذي أعطاه لك المعلم. تُحفظ درجاتك وتقدمك على السيرفر لتظهر في لوحة المعلم.</p>
      <form id="loginForm">
        <label for="name">الاسم بالكامل</label>
        <input id="name" type="text" autocomplete="name" placeholder="مثال: محمد كمال السيد" required>
        <label for="group">كود المجموعة</label>
        <input id="group" type="text" placeholder="مثال: مجموعة 1 أو G1" required>
        <div class="form-error" id="loginErr" hidden></div>
        <div class="row" style="margin-top:1rem">
          <button class="btn btn-primary" type="submit">دخول</button>
          <a class="btn btn-ghost btn-sm" href="#/splash">رجوع</a>
        </div>
      </form>
    </div>`;
  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = document.getElementById('loginErr');
    err.hidden = true;
    try {
      const name = document.getElementById('name').value.trim();
      const group = document.getElementById('group').value.trim();
      const out = await api('/api/login', { method: 'POST', body: { name, group } });
      S.token = out.token;
      localStorage.setItem('axis3_token', S.token);
      S.state = await api('/api/state');
      paintHeader();
      nav('#/intro');
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    }
  });
}

/* ---------------- 3) المقدمة ---------------- */
function screenIntro() {
  appEl.innerHTML = `
    <div class="card">
      <h2>أهلاً بكم أبطال الصف الأول الإعدادي 👋</h2>
      <p>في رحلة علمية تفاعلية لاستكشاف أسرار الكائنات الحية من <strong>الخلية</strong> حتى <strong>الميكروبات</strong>!
      هتتعلم في المحور الثالث: تصنيف الكائنات الحية، وتركيب الخلية والخلايا الجذعية، والصفات العامة للكائنات الحية،
      والميكروبات وطرق الوقاية منها.</p>
      <div class="diagram">${window.Diagrams.tree()}</div>
      <div class="callout">خطواتك: احل <strong>الاختبار القبلي</strong> (٢٠ مفردة – ٢٠ دقيقة – نسبة الإتقان ٧٥٪)،
      ثم ادرس الموديولات وأنشطتها، وبعدها حل <strong>الاختبار البعدي</strong> لتعرف نتيجة تقدمك فوراً.</div>
      <div class="row">
        <button class="btn btn-primary" onclick="location.hash='#/home'">التالي: العناصر الرئيسية</button>
        <a class="btn btn-ghost" href="#/splash">الصفحة الرئيسية</a>
      </div>
    </div>`;
}

/* ---------------- 4) العناصر الرئيسية ---------------- */
function screenHome() {
  const st = S.state;
  const cards = [
    { h: '#/pretest-intro', t: 'الاختبار القبلي', d: '٢٠ مفردة · ٢٠ دقيقة · إتقان ٧٥٪', i: '📝' },
    { h: '#/modules', t: 'الموديولات الأربعة', d: 'المحتوى التفاعلي والأنشطة', i: '📚' },
    { h: '#/microscope', t: 'المجهر الافتراضي', d: 'افحص ٦ عينات دقيقة', i: '🔬' },
    { h: '#/forum', t: 'منتدى النقاش', d: 'اسأل معلمك وزملاءك', i: '💬' },
    { h: '#/glossary', t: 'معجم المصطلحات', d: '١٩ مصطلحاً علمياً', i: '📖' },
    { h: '#/posttest', t: 'الاختبار البعدي', d: 'النتيجة والتغذية الراجعة فوراً', i: '🏁' },
    { h: '#/credits', t: 'فريق العمل', d: 'إعداد وتصميم وإشراف', i: '👥' }
  ];
  appEl.innerHTML = `
    <div class="card">
      <h2>العناصر الرئيسية</h2>
      <p class="muted">اختر ما تريد البدء به. تقدمك الحالي: <strong>${pc(st ? st.progress : 0)}</strong></p>
      <div class="grid grid-4">
        ${cards.map(c => `<a class="mod-card" href="${c.h}" style="text-decoration:none;color:inherit">
          <div class="row" style="gap:.5rem"><span style="font-size:1.5rem">${c.i}</span><h3>${c.t}</h3></div>
          <div class="meta">${c.d}</div></a>`).join('')}
      </div>
      <div class="callout amber" style="margin-top:1rem">لاحظ: محتوى الموديولات يُفتح بعد تحقيق نسبة الإتقان في الاختبار القبلي أو في اختبار الموديول السابق.</div>
    </div>`;
}

/* ---------------- 5) الموديولات ---------------- */
function screenModules() {
  const st = S.state;
  const mods = S.content.modules;
  appEl.innerHTML = `
    <div class="card">
      <h2>الموديولات (الموضوعات)</h2>
      <p class="muted">لكل موديول: الاختبار القبلي ← الأهداف ← المحتوى التفاعلي ← الأنشطة والتكليفات ← الاختبار البعدي.</p>
      <div class="grid grid-2">
        ${mods.map(m => {
          const ms = st ? st.modules.find(x => x.n === m.n) : null;
          const locked = ms ? !ms.unlocked : m.n > 1;
          const post = ms && ms.posttest ? sc(ms.posttest.score, ms.posttest.total) : '—';
          return `<div class="mod-card ${locked ? 'locked' : ''}">
            <div class="row" style="gap:.5rem">
              <div class="num">${m.n}</div>
              <h3>${esc(m.title)}</h3>
            </div>
            <div class="meta">${esc(m.subtitle)} · ⏱ ${m.minutes} دقائق · ${m.itemCount} مفردات</div>
            ${locked
              ? `<div class="lock-note">مقفول: لازم تحقق ٧٥٪ في اختبار الموديول السابق</div>`
              : `<div class="meta">اختبار الموديول: <strong>${post}</strong></div>
                 <a class="btn btn-sm btn-primary" href="#/module/${m.n}">ادخل الموديول</a>`}
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

/* ---------------- 6) فريق العمل ---------------- */
function screenCredits() {
  const team = [
    ['محمد كمال السيد', 'مدير المشروع والمشرف العام على خطة العمل والجدول الزمني'],
    ['كريم محمود عيد جميل', 'خبير تكنولوجيا في التصميم التعليمي وصياغة الأهداف والسيناريو'],
    ['محمد سيد احمد', 'خبير المادة العلمية (مقرر العلوم للصف الأول الإعدادي – المحور الثالث)'],
    ['محمد عزيز علي', 'خبير تكنولوجي في مصادر التعلم وإدارة المعلومات وتنظيم المحتوى'],
    ['مروان ابراهيم احمد', 'خبير تكنولوجي في نظم تأليف الوسائط المتعددة والمحاكاة العلمية'],
    ['مروان سعيد', 'مطور ومصمم الموقع التعليمي التفاعلي (البرمجة وواجهة التفاعل والاختبارات)']
  ];
  appEl.innerHTML = `
    <div class="card">
      <h2>الإعداد والإشراف</h2>
      <p><strong>إعداد وتصميم:</strong> محمد كمال السيد، كريم محمود عيد جميل، محمد سيد احمد، محمد عزيز علي، مروان ابراهيم احمد، مروان سعيد.</p>
      <p><strong>إشراف:</strong> د/ يسرية – أ/ سمر طاحون.</p>
      <div class="table-scroll">
        <table class="nice-table">
          <thead><tr><th>عضو فريق العمل</th><th>المسؤولية والمهام</th></tr></thead>
          <tbody>${team.map(t => `<tr><td>${t[0]}</td><td>${t[1]}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      <p class="muted" style="font-size:.85rem">كلية التربية النوعية – جامعة المنوفية · قسم تكنولوجيا التعليم والحاسب الآلي · وفق نموذج محمد عطية خميس للتصميم التعليمي.</p>
      <a class="btn btn-ghost" href="#/home">الرئيسية</a>
    </div>`;
}

/* ---------------- 7) تعليمات الاختبار القبلي ---------------- */
function screenPretestIntro() {
  const st = S.state;
  appEl.innerHTML = `
    <div class="card">
      <h2>تعليمات الاختبار القبلي</h2>
      <p>عزيزي الطالب: يجب حل <strong>الاختبار القبلي</strong> (٢٠ مفردة – مدة ٢٠ دقيقة – نسبة الإتقان ٧٥٪) قبل فتح محتوى الموديول.</p>
      <ul>
        <li>عدد المفردات: ٢٠ مفردة، لكل مفردة درجة واحدة (المجموع ٢٠ درجة).</li>
        <li>زمن الاختبار: ٢٠ دقيقة، ويظهر المؤقت أعلى الشاشة.</li>
        <li>نسبة الإتقان: ٧٥٪ (١٥ درجة فأكثر).</li>
        <li>لو حققت الإتقان تُفتح لك الموديولات مباشرة، ولو لم تحققه تدرس محتوى الموديول ثم تحل اختباره البعدي.</li>
        <li>لن يظهر لك التصحيح قبل إرسال الإجابات.</li>
        <li>الاختبار القبلي <strong>محاولة واحدة فقط</strong> لكل طالب، فاحرص على الإجابة عن كل المفردات قبل الإرسال.</li>
      </ul>
      ${st && st.pretest ? `<div class="callout">محاولتك السابقة: <strong>${sc(st.pretest.score, st.pretest.total)}</strong> — ${st.pretest.passed ? 'حققت الإتقان ✅' : 'لم تحقق الإتقان'} · لا يمكن إعادة الاختبار القبلي، ودرجتك مسجلة عند معلمك.</div>` : ''}
      <div class="row">
        ${st && st.pretest
          ? `<a class="btn btn-primary" href="#/modules">انتقل إلى الموديولات</a>`
          : `<button class="btn btn-primary" id="goPretest">ابدأ المحاولة الآن</button>`}
        <a class="btn btn-ghost" href="#/home">رجوع</a>
      </div>
    </div>`;
  const goPre = document.getElementById('goPretest');
  if (goPre) goPre.addEventListener('click', () => nav('#/pretest'));
}

/* ---------------- 8) محرك الاختبارات ---------------- */
function itemsFor(kind, module) {
  const all = S.content.items;
  if (kind === 'module') return all.filter(i => i.module === module);
  return all;
}

function screenTest(kind, module) {
  if (!S.state) return nav('#/login');
  if (kind === 'pretest' && S.state.pretest) {
    toast('الاختبار القبلي محاولة واحدة فقط، ودرجتك مسجلة بالفعل.', 4000);
    return nav('#/pretest-intro');
  }
  const items = itemsFor(kind, module);
  const minutes = kind === 'module' ? Math.max(3, Math.round(items.length * 1.2)) : 20;
  const titles = {
    pretest: 'الاختبار القبلي (٢٠ مفردة – ٢٠ دقيقة – إتقان ٧٥٪)',
    posttest: 'الاختبار البعدي (٢٠ مفردة – إتقان ٧٥٪)',
    module: 'الاختبار البعدي للموديول ' + module
  };
  appEl.innerHTML = `
    <div class="card">
      <div class="test-head">
        <div>
          <h2 style="margin:0">${titles[kind]}</h2>
          <p class="muted" style="margin:.2rem 0 0">عدد المفردات: ${items.length} · الزمن: ${minutes} دقيقة · درجة لكل مفردة</p>
        </div>
        <div class="pill">⏱ <span data-big-timer>--:--</span></div>
      </div>
      <form id="testForm">
        ${items.map((it, idx) => `
          <div class="qbox">
            <div class="qtext"><span class="qnum">${idx + 1}</span>${esc(it.text)}</div>
            ${it.options.map((o, oi) => `
              <label class="opt" data-opt>
                <input type="radio" name="q${idx}" value="${oi}">
                <span>${esc(o)}</span>
              </label>`).join('')}
          </div>`).join('')}
        <div class="row" style="position:sticky;bottom:0;background:#fff;padding:.8rem 0;border-top:1px solid var(--line)">
          <button class="btn btn-primary" type="submit" id="submitTest">إرسال الإجابات وعرض النتيجة</button>
          <span class="spacer"></span>
          <span class="muted" id="answeredCount" dir="ltr">${sc(0, items.length)}</span>
        </div>
      </form>
    </div>`;

  const form = document.getElementById('testForm');
  const counter = document.getElementById('answeredCount');
  const draftKey = 'axis3_draft_' + kind + '_' + module;
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch (e) { draft = null; }
  const startedAt = (draft && draft.startedAt) ? draft.startedAt : Date.now();
  if (draft && Array.isArray(draft.answers)) {
    draft.answers.forEach((v, idx) => {
      if (v === null || v === undefined) return;
      const el = form.querySelector(`input[name="q${idx}"][value="${v}"]`);
      if (el) { el.checked = true; const lab = el.closest('.opt'); if (lab) lab.classList.add('chosen'); }
    });
    const n0 = new Set(Array.from(form.querySelectorAll('input:checked')).map(i => i.name)).size;
    counter.textContent = n0 + ' / ' + items.length;
  }
  const collectAnswers = () => items.map((_, idx) => {
    const c = form.querySelector(`input[name="q${idx}"]:checked`);
    return c ? Number(c.value) : null;
  });
  const saveDraft = () => {
    try { localStorage.setItem(draftKey, JSON.stringify({ startedAt, answers: collectAnswers() })); } catch (e) {}
  };
  form.addEventListener('change', () => {
    form.querySelectorAll('.opt').forEach(l => l.classList.toggle('chosen', !!l.querySelector('input').checked));
    const n = new Set(Array.from(form.querySelectorAll('input:checked')).map(i => i.name)).size;
    counter.textContent = n + ' / ' + items.length;
    saveDraft();
  });
  window.addEventListener('beforeunload', saveDraft);

  let submitted = false;
  const doSubmit = async () => {
    if (submitted) return;
    submitted = true;
    stopTimer();
    const answers = collectAnswers();
    try {
      const out = await api('/api/attempt', { method: 'POST', body: { kind, module, answers } });
      S.state = out.state;
      paintHeader();
      try { localStorage.removeItem(draftKey); } catch (e) {}
      showResult(kind, module, out.result);
    } catch (e) {
      submitted = false;
      toast(e.message, 4000);
    }
  };
  form.addEventListener('submit', e => { e.preventDefault(); doSubmit(); });
  const remaining = Math.max(0, minutes * 60 - Math.floor((Date.now() - startedAt) / 1000));
  if (remaining <= 0) {
    toast('انتهى وقت هذه المحاولة، جارٍ إرسال إجاباتك…', 4000);
    doSubmit();
  } else {
    startTimer(remaining, () => { toast('انتهى الوقت، جارٍ إرسال إجاباتك…'); doSubmit(); });
  }
}

/* ---------------- 9) النتيجة والتغذية الراجعة ---------------- */
function showResult(kind, module, res) {
  const pct = Math.round((res.score / res.total) * 100);
  const items = itemsFor(kind, module);
  const nextStep = kind === 'pretest'
    ? (res.passed ? '#/modules' : '#/module/1')
    : kind === 'module'
      ? (res.passed ? '#/modules' : '#/module/' + module)
      : '#/modules';
  const nextLabel = kind === 'pretest'
    ? (res.passed ? 'انتقل إلى الموديولات' : 'ابدأ دراسة الموديول الأول')
    : kind === 'module'
      ? (res.passed ? 'الموديول التالي / قائمة الموديولات' : 'أعد دراسة المحتوى وحاول مرة أخرى')
      : 'رجوع إلى الموديولات';

  appEl.innerHTML = `
    <div class="card">
      <div class="result-hero">
        <p class="muted" style="margin:0">${kind === 'pretest' ? 'نتيجة الاختبار القبلي' : kind === 'module' ? 'نتيجة اختبار الموديول ' + module : 'نتيجة الاختبار البعدي'}</p>
        <div class="result-score">${sc(res.score, res.total)}</div>
        <p style="font-size:1.1rem;font-weight:800;margin:.2rem 0 .6rem">${pc(pct)}</p>
        ${res.passed
          ? '<span class="badge-pass">حققت نسبة الإتقان ٧٥٪ فأكثر ✅</span>'
          : '<span class="badge-fail">لم تحقق نسبة الإتقان (٧٥٪) — راجع المحتوى وحاول مرة أخرى</span>'}
      </div>
      <div class="row" style="justify-content:center;margin:1rem 0">
        <button class="btn btn-primary" onclick="location.hash='${nextStep}'">${nextLabel}</button>
        <a class="btn btn-ghost" href="#/home">الرئيسية</a>
      </div>
      <h3>التغذية الراجعة: مراجعة الإجابات</h3>
      ${res.detail.map((d, i) => {
        const it = items[i];
        const chosen = d.chosen == null ? 'لم تجب' : it.options[d.chosen];
        return `<div class="review-item">
          <div><span class="qnum">${i + 1}</span><strong>${esc(it.text)}</strong></div>
          <div style="margin-top:.3rem;color:${d.ok ? '#15803d' : '#b91c1c'};font-weight:700">
            ${d.ok ? '✔ إجابتك صحيحة' : '✘ إجابتك: ' + esc(chosen)}
          </div>
          ${d.ok ? '' : `<div style="font-weight:700;color:#14532d">الإجابة الصحيحة: ${esc(it.options[d.correct])}</div>`}
          <div class="model">الإجابة النموذجية: ${esc(d.model)}</div>
        </div>`;
      }).join('')}
    </div>`;
}

/* ---------------- 10) شاشة الموديول ---------------- */
function screenModule(n) {
  if (!S.state) return nav('#/login');
  const m = S.content.modules.find(x => x.n === n);
  const ms = S.state.modules.find(x => x.n === n);
  if (!m) return nav('#/modules');
  if (ms && !ms.unlocked) {
    appEl.innerHTML = `<div class="card center"><h2>هذا الموديول مقفول</h2>
      <p class="muted">لازم تحقق نسبة إتقان ٧٥٪ في اختبار الموديول السابق أولاً.</p>
      <a class="btn btn-primary" href="#/modules">رجوع للموديولات</a></div>`;
    return;
  }
  const pre = S.state.pretest;
  const modulePre = pre ? S.content.items.filter(i => i.module === n).length : 0;

  appEl.innerHTML = `
    <div class="card">
      <div class="row" style="justify-content:space-between">
        <div>
          <h2 style="margin:0">الموديول ${m.n}: ${esc(m.title)}</h2>
          <p class="muted" style="margin:.2rem 0 0">${esc(m.subtitle)}</p>
        </div>
        <span class="pill">⏱ ${m.minutes} دقائق</span>
      </div>
      <div class="steps">
        <span class="step ${pre ? 'done' : 'active'}">الاختبار القبلي</span>
        <span class="step ${ms && ms.contentDone ? 'done' : ''}">الأهداف</span>
        <span class="step ${ms && ms.contentDone ? 'done' : ''}">المحتوى التفاعلي</span>
        <span class="step ${ms && ms.activityDone ? 'done' : ''}">الأنشطة</span>
        <span class="step ${ms && ms.posttest ? 'done' : ''}">الاختبار البعدي</span>
      </div>
    </div>

    <div class="card">
      <h3>١) الاختبار القبلي</h3>
      ${pre
        ? `<p>نتيجتك في الاختبار القبلي العام: <strong>${sc(pre.score, pre.total)}</strong> ${pre.passed ? '(حققت الإتقان ✅)' : '(لم تحقق الإتقان)'}</p>
           <p class="muted">عدد مفردات هذا الموديول في الاختبار القبلي: ${modulePre} مفردات.</p>`
        : `<p>لم تحل الاختبار القبلي بعد. الموقع يفتح المحتوى بعد الإجابة عليه.</p>`}
      <a class="btn btn-sm btn-ghost" href="#/pretest">${pre ? 'إعادة الاختبار القبلي' : 'ابدأ الاختبار القبلي'}</a>
    </div>

    <div class="card">
      <h3>٢) الأهداف التعليمية</h3>
      <ul>${m.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>
    </div>

    <div class="card">
      <h3>٣) المحتوى التفاعلي</h3>
      <div data-content>${m.content}</div>
      <div class="row" style="margin-top:.8rem">
        <button class="btn btn-primary btn-sm" id="contentDone">${ms && ms.contentDone ? '✔ تم إنهاء المحتوى' : 'أنهيت قراءة المحتوى'}</button>
      </div>
    </div>

    <div class="card">
      <h3>٤) الأنشطة والتكليفات — استراتيجية فكر – زاوج – شارك</h3>
      <div class="callout"><strong>فكّر:</strong> ${esc(m.tps)}</div>
      <label for="thinkBox">صندوق (فكرتي) — اكتب إجابتك الفردية</label>
      <textarea id="thinkBox" placeholder="اكتب فكرتك هنا…"></textarea>
      <div class="row" style="margin-top:.5rem">
        <button class="btn btn-sm btn-primary" id="saveThink">حفظ فكرتي</button>
        <span class="muted" style="font-size:.85rem">تُعرض أفكار مجموعتك للمزاوجة (Pair).</span>
      </div>
      <div data-notes style="margin-top:.7rem"></div>

      <hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">
      <h4>شارك: لوحة مشاركة المجموعات (Share)</h4>
      <p class="muted" style="font-size:.9rem">اكتب إجابة مجموعتك النهائية بعد النقاش الثنائي، وستظهر لجميع المجموعات ولوحة المعلم.</p>
      <textarea id="shareBox" placeholder="إجابة المجموعة النهائية…"></textarea>
      <div class="row" style="margin-top:.5rem"><button class="btn btn-sm btn-ghost" id="saveShare">نشر إجابة المجموعة</button></div>
      <div data-shares style="margin-top:.7rem"></div>
    </div>

    <div class="card">
      <h3>٥) الاختبار البعدي للموديول</h3>
      ${ms && ms.posttest
        ? `<p>نتيجتك السابقة: <strong>${sc(ms.posttest.score, ms.posttest.total)}</strong> ${ms.posttest.passed ? '✅' : '— أعد المحاولة بعد مراجعة المحتوى'}</p>`
        : `<p class="muted">حل اختبار الموديول (${m.itemCount} مفردات) للتحقق من إتقانك ٧٥٪ قبل الانتقال للموديول التالي.</p>`}
      <div class="row">
        <a class="btn btn-primary" href="#/moduletest/${n}">${ms && ms.posttest ? 'إعادة اختبار الموديول' : 'ابدأ اختبار الموديول'}</a>
        <a class="btn btn-ghost" href="#/modules">قائمة الموديولات</a>
      </div>
    </div>`;

  // تعبئة الرسومات والأنشطة داخل المحتوى
  appEl.querySelectorAll('[data-diagram]').forEach(node => {
    const kind = node.dataset.diagram;
    const D = window.Diagrams;
    node.innerHTML = kind === 'tree' ? D.tree() : kind === 'stem' ? D.stem() : kind === 'movement' ? D.movement() : '';
  });
  appEl.querySelectorAll('[data-activity]').forEach(node => {
    const kind = node.dataset.activity;
    window.Activities.render(node, kind, async () => {
      try {
        S.state = await api('/api/progress', { method: 'POST', body: { key: `m${n}:activity` } });
        paintHeader();
        toast('تم تسجيل إنجاز النشاط ✅');
      } catch (e) { toast(e.message); }
    });
  });

  document.getElementById('contentDone').addEventListener('click', async () => {
    try {
      S.state = await api('/api/progress', { method: 'POST', body: { key: `m${n}:content` } });
      paintHeader();
      toast('تم تسجيل إنهاء المحتوى ✅');
    } catch (e) { toast(e.message); }
  });

  const notesBox = appEl.querySelector('[data-notes]');
  const sharesBox = appEl.querySelector('[data-shares]');
  const loadNotes = async () => {
    try {
      const out = await api('/api/think?module=' + n);
      notesBox.innerHTML = out.notes.length
        ? `<p class="muted" style="font-size:.85rem;margin:0 0 .3rem">أفكار مجموعة (${esc(S.state.student.group)}):</p>` +
          out.notes.map(x => `<div class="post"><span class="who">${esc(x.name)}</span> <span class="when">${new Date(x.created_at).toLocaleString('ar-EG')}</span><p>${esc(x.text)}</p></div>`).join('')
        : '<p class="muted" style="font-size:.85rem">لا توجد أفكار بعد — كن أول من يكتب.</p>';
    } catch (e) { /* ignore */ }
  };
  const loadShares = async () => {
    try {
      const out = await api('/api/share?module=' + n);
      sharesBox.innerHTML = out.shares.length
        ? out.shares.map(x => `<div class="post"><span class="who">${esc(x.name)} — ${esc(x.grp)}</span> <span class="when">${new Date(x.created_at).toLocaleString('ar-EG')}</span><p>${esc(x.text)}</p></div>`).join('')
        : '<p class="muted" style="font-size:.85rem">لا توجد مشاركات بعد.</p>';
    } catch (e) { /* ignore */ }
  };
  loadNotes(); loadShares();

  document.getElementById('saveThink').addEventListener('click', async () => {
    const text = document.getElementById('thinkBox').value.trim();
    if (text.length < 3) return toast('اكتب فكرتك أولاً');
    try {
      const out = await api('/api/think', { method: 'POST', body: { module: n, text } });
      S.state = out.state; paintHeader();
      document.getElementById('thinkBox').value = '';
      toast('تم حفظ فكرتك ✅');
      loadNotes();
    } catch (e) { toast(e.message); }
  });

  document.getElementById('saveShare').addEventListener('click', async () => {
    const text = document.getElementById('shareBox').value.trim();
    if (text.length < 3) return toast('اكتب إجابة المجموعة أولاً');
    try {
      await api('/api/share', { method: 'POST', body: { module: n, text } });
      document.getElementById('shareBox').value = '';
      toast('تم نشر إجابة المجموعة ✅');
      loadShares();
    } catch (e) { toast(e.message); }
  });
}

/* ---------------- 11) المجهر الافتراضي ---------------- */
const SPECIMENS = [
  { k: 'amoeba', t: 'أميبا', note: 'كائن وحيد الخلية يتحرك بالأقدام الكاذبة، ويعيش في المياه العذبة.' },
  { k: 'euglena', t: 'يوجلينا', note: 'وحيد الخلية، يتحرك بالسوط، وله بلاستيدات خضراء.' },
  { k: 'paramecium', t: 'براميسيوم', note: 'وحيد الخلية، يتحرك بالأهداب، ويعيش في مياه البرك.' },
  { k: 'plant', t: 'خلية نباتية', note: 'جدار خلوي – بلاستيدات خضراء – فجوة عصارية كبيرة.' },
  { k: 'animal', t: 'خلية حيوانية', note: 'غشاء خلوي – نواة – لا جدار خلوي ولا بلاستيدات.' },
  { k: 'bacteria', t: 'بكتيريا', note: 'أوليات النواة: لا نواة حقيقية ولا عضيات محاطة بغشاء.' }
];

function screenMicroscope() {
  const st = S.state;
  appEl.innerHTML = `
    <div class="card">
      <h2>المجهر الافتراضي</h2>
      <p class="muted">اختر عينة، اضبط التكبير والتركيز والإضاءة، واقرأ ملاحظات الفحص. المطلوب فحص ٣ عينات على الأقل.</p>
      <div class="micro-wrap">
        <div>
          <div class="micro-stage" id="stage">${window.Diagrams.specimen('amoeba')}</div>
          <div class="samples" id="samples" style="margin-top:.6rem">
            ${SPECIMENS.map((s, i) => `<button type="button" data-s="${s.k}" class="${i === 0 ? 'active' : ''}">${s.t}</button>`).join('')}
          </div>
        </div>
        <div class="micro-controls">
          <div>
            <label>التكبير <span data-v="zoom">1.0×</span></label>
            <input type="range" id="zoom" min="1" max="3" step="0.1" value="1">
          </div>
          <div>
            <label>التركيز <span data-v="focus">5</span></label>
            <input type="range" id="focus" min="0" max="10" step="1" value="5">
          </div>
          <div>
            <label>الإضاءة <span data-v="light">60</span></label>
            <input type="range" id="light" min="20" max="100" step="1" value="60">
          </div>
          <div class="callout" data-note style="margin:0"></div>
          <div>
            <label for="ann">تدوين ملاحظة الفحص</label>
            <textarea id="ann" class="annotation" placeholder="اكتب ما تلاحظه في العينة…"></textarea>
          </div>
          <button class="btn btn-primary btn-sm" id="logExam">تسجيل الفحص</button>
          <p class="muted" style="font-size:.85rem" data-examined>تم فحص 0 من 6 عينات</p>
        </div>
      </div>
      <div class="row" style="margin-top:1rem">
        <a class="btn btn-ghost" href="#/modules">رجوع للموديولات</a>
        ${st && st.doneKeys.includes('microscope') ? '<span class="pill">✔ تم تسجيل نشاط المجهر</span>' : ''}
      </div>
    </div>`;

  const stage = document.getElementById('stage');
  const note = appEl.querySelector('[data-note]');
  const examined = new Set();
  const examinedLabel = appEl.querySelector('[data-examined]');
  let current = 'amoeba';

  const zoom = document.getElementById('zoom');
  const focus = document.getElementById('focus');
  const light = document.getElementById('light');

  function applyView() {
    const svg = stage.querySelector('svg');
    if (!svg) return;
    const z = Number(zoom.value);
    const f = Number(focus.value);
    const l = Number(light.value);
    const blur = Math.abs(5 - f) * 1.6;
    svg.style.transform = `scale(${z})`;
    svg.style.filter = `blur(${blur}px) brightness(${0.55 + l / 140})`;
    appEl.querySelector('[data-v="zoom"]').textContent = z.toFixed(1) + '×';
    appEl.querySelector('[data-v="focus"]').textContent = f;
    appEl.querySelector('[data-v="light"]').textContent = l;
  }

  function pick(k) {
    current = k;
    const s = SPECIMENS.find(x => x.k === k);
    stage.innerHTML = window.Diagrams.specimen(k);
    note.innerHTML = `<strong>${s.t}:</strong> ${s.note}`;
    appEl.querySelectorAll('#samples button').forEach(b => b.classList.toggle('active', b.dataset.s === k));
    applyView();
  }

  appEl.querySelectorAll('#samples button').forEach(b => {
    b.addEventListener('click', () => pick(b.dataset.s));
  });
  [zoom, focus, light].forEach(r => r.addEventListener('input', applyView));
  pick('amoeba');

  document.getElementById('logExam').addEventListener('click', async () => {
    examined.add(current);
    examinedLabel.textContent = `تم فحص ${examined.size} من 6 عينات`;
    if (examined.size >= 3) {
      try {
        S.state = await api('/api/progress', { method: 'POST', body: { key: 'microscope' } });
        paintHeader();
        toast('تم تسجيل نشاط المجهر الافتراضي ✅');
      } catch (e) { toast(e.message); }
    } else {
      toast('سجّلنا فحص هذه العينة. افحص عينتين أخريين على الأقل.');
    }
  });
}

/* ---------------- 12) المعجم ---------------- */
function screenGlossary() {
  appEl.innerHTML = `
    <div class="card">
      <h2>معجم المصطلحات العلمية</h2>
      <input type="text" id="gsearch" placeholder="ابحث عن مصطلح…" style="max-width:380px">
      <div data-list style="margin-top:.8rem"></div>
      <a class="btn btn-ghost" href="#/home" style="margin-top:1rem">الرئيسية</a>
    </div>`;
  const list = appEl.querySelector('[data-list]');
  const draw = q => {
    const items = S.content.glossary.filter(g => !q || g.term.includes(q) || g.def.includes(q));
    list.innerHTML = items.map(g => `<div class="post"><span class="who">${esc(g.term)}</span><p>${esc(g.def)}</p></div>`).join('') ||
      '<p class="muted">لا يوجد مصطلح مطابق.</p>';
  };
  draw('');
  document.getElementById('gsearch').addEventListener('input', e => draw(e.target.value.trim()));
}

/* ---------------- 13) منتدى النقاش ---------------- */
async function screenForum() {
  appEl.innerHTML = `
    <div class="card">
      <h2>منتدى النقاش</h2>
      <p class="muted">اسأل معلمك أو شارك زملاءك ما تعلمته. المشاركات تُحفظ على السيرفر وتظهر للجميع.</p>
      <textarea id="postBox" placeholder="اكتب سؤالك أو مشاركتك…"></textarea>
      <div class="row" style="margin-top:.5rem"><button class="btn btn-primary btn-sm" id="sendPost">نشر</button></div>
      <div data-posts style="margin-top:1rem"><p class="muted">جارٍ التحميل…</p></div>
      <a class="btn btn-ghost" href="#/home" style="margin-top:1rem">الرئيسية</a>
    </div>`;
  const box = appEl.querySelector('[data-posts]');
  const draw = posts => {
    box.innerHTML = posts.length
      ? posts.map(p => `<div class="post"><span class="who">${esc(p.name)}</span> <span class="when">${new Date(p.created_at).toLocaleString('ar-EG')}</span><p>${esc(p.text)}</p></div>`).join('')
      : '<p class="muted">لا توجد مشاركات بعد — كن أول من يشارك.</p>';
  };
  try { draw((await api('/api/forum')).posts); } catch (e) { box.innerHTML = '<p class="muted">' + esc(e.message) + '</p>'; }
  document.getElementById('sendPost').addEventListener('click', async () => {
    const text = document.getElementById('postBox').value.trim();
    if (text.length < 2) return toast('اكتب مشاركتك أولاً');
    try {
      const out = await api('/api/forum', { method: 'POST', body: { text } });
      document.getElementById('postBox').value = '';
      draw(out.posts);
      toast('تم نشر مشاركتك ✅');
    } catch (e) { toast(e.message); }
  });
}

/* ---------------- 14) لوحة المعلم ---------------- */
// كود التصدير بيتقرأ من هاش الصفحة (#/teacher?export=CODE) ويتخزن للجلسة بس، عشان الزرار يظهر لصاحب الكود فقط.
function exportUnlock() {
  try {
    const m = /[?&]export=([^&]+)/.exec(location.hash || '');
    if (m) sessionStorage.setItem('axis3_export', decodeURIComponent(m[1]));
    return sessionStorage.getItem('axis3_export') || '';
  } catch (e) { return ''; }
}

function screenTeacher() {
  appEl.innerHTML = `
    <div class="card">
      <h2>لوحة تحكم المعلم</h2>
      <p class="muted">أدخل كود المعلم لعرض تقدم الطلاب ودرجاتهم الحقيقية المسجلة على السيرفر.</p>
      <div class="row">
        <input type="password" id="tcode" placeholder="كود المعلم" style="max-width:240px">
        <button class="btn btn-primary btn-sm" id="tload">عرض اللوحة</button>
        <button class="btn btn-ghost btn-sm" id="trefresh" hidden>تحديث</button>
      </div>
      <div class="form-error" id="terr" hidden style="margin-top:.6rem"></div>
      <div data-dash style="margin-top:1rem"></div>
    </div>`;

  const err = document.getElementById('terr');
  const dash = appEl.querySelector('[data-dash]');
  const refresh = document.getElementById('trefresh');

  async function load() {
    err.hidden = true;
    const code = document.getElementById('tcode').value.trim();
    if (!code) { err.textContent = 'اكتب كود المعلم'; err.hidden = false; return; }
    try {
      const ex = exportUnlock();
      const out = await api('/api/teacher?code=' + encodeURIComponent(code) + (ex ? '&export=' + encodeURIComponent(ex) : ''));
      refresh.hidden = false;
      if (!out.students.length) {
        dash.innerHTML = '<p class="empty">لا يوجد طلاب مسجلون بعد. عندما يسجّل الطلاب دخولهم ستظهر بياناتهم هنا.</p>';
        return;
      }
      dash.innerHTML = `
        <p class="muted" style="font-size:.85rem">عدد الطلاب: <strong>${out.count}</strong> · آخر تحديث: ${new Date(out.generatedAt).toLocaleString('ar-EG')}</p>
        ${out.canExport ? `<div class="row" style="margin:.2rem 0 .8rem">
          <a class="btn btn-ghost btn-sm" href="/api/teacher/export?code=${encodeURIComponent(exportUnlock())}">تصدير إجابات المفردات (CSV)</a>
          <span class="muted" style="font-size:.8rem">صف لكل طالب، وعمود لكل مفردة: 1 صح و0 غلط.</span>
        </div>` : ''}
        <div class="table-scroll">
          <table class="dash-table">
            <thead><tr>
              <th>الطالب</th><th>المجموعة</th><th>القبلي</th><th>م1</th><th>م2</th><th>م3</th><th>م4</th><th>البعدي</th><th>التقدم</th><th>آخر دخول</th>
            </tr></thead>
            <tbody>
              ${out.students.map(s => `<tr>
                <td class="name">${esc(s.name)}</td>
                <td>${esc(s.group)}</td>
                <td>${ltr(s.pretest)} ${s.pretestPassed === true ? '✅' : s.pretestPassed === false ? '✖' : ''}</td>
                <td>${ltr(s.m1)}</td><td>${ltr(s.m2)}</td><td>${ltr(s.m3)}</td><td>${ltr(s.m4)}</td>
                <td>${ltr(s.final)}</td>
                <td><div class="mini-bar"><span style="width:${s.progress}%"></span></div><small>${pc(s.progress)}</small></td>
                <td><small>${s.lastSeen ? new Date(s.lastSeen).toLocaleString('ar-EG') : '—'}</small></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } catch (e) {
      err.textContent = e.message;
      err.hidden = false;
    }
  }
  document.getElementById('tload').addEventListener('click', load);
  refresh.addEventListener('click', load);
  document.getElementById('tcode').addEventListener('keydown', e => { if (e.key === 'Enter') load(); });
}

/* ---------------- menu / brand ---------------- */
document.getElementById('brandBtn').addEventListener('click', () => nav(S.state ? '#/home' : '#/splash'));
document.getElementById('menuBtn').addEventListener('click', () => {
  const menu = document.getElementById('menu');
  menu.hidden = !menu.hidden;
});
document.addEventListener('click', e => {
  const menu = document.getElementById('menu');
  if (!menu.hidden && !menu.contains(e.target) && e.target.id !== 'menuBtn') menu.hidden = true;
});

boot();
