const express = require('express');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');
const { ITEMS, MODULES, GLOSSARY, TEACHER_STEPS } = require('./content');

const app = express();
const PORT = process.env.PORT || 3000;
// كود العرض: موجود في صفحة التسليم، بيفتح النسخة التجريبية ببيانات وهمية فقط
const TEACHER_CODE = process.env.TEACHER_CODE || 'TEACHER2026';
// كود البيانات الحقيقية: خاص، مش موجود في أي مستند متوزع، وبيتضبط من متغيرات البيئة على السيرفر
const LIVE_TEACHER_CODE = process.env.LIVE_TEACHER_CODE || '';

app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (/\.(html|js|css)$/.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
  }
}));

const now = () => new Date().toISOString();
const uid = () => crypto.randomBytes(9).toString('hex');

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

async function me(req) {
  const t = readCookie(req, 'sid') || req.headers['x-sid'];
  if (!t) return null;
  const rows = await db.query('SELECT * FROM students WHERE token = ?', [t]);
  return rows[0] || null;
}

function requireStudent(req, res, next) {
  me(req).then(s => {
    if (!s) return res.status(401).json({ error: 'من فضلك سجّل الدخول أولاً' });
    req.student = s;
    next();
  }).catch(e => res.status(500).json({ error: String(e.message || e) }));
}

// ---------- المحتوى ----------
app.get('/api/content', (req, res) => {
  res.json({
    modules: MODULES.map(m => ({
      n: m.n, title: m.title, subtitle: m.subtitle, objectives: m.objectives,
      minutes: m.minutes, tps: m.tps, content: m.content,
      itemCount: ITEMS.filter(i => i.module === m.n).length
    })),
    items: ITEMS.map(i => ({ id: i.id, module: i.module, type: i.type, text: i.text, options: i.options })),
    glossary: GLOSSARY,
    steps: TEACHER_STEPS
  });
});

// ---------- الدخول ----------
app.post('/api/login', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim().replace(/\s+/g, ' ');
    const grp = String(req.body.group || '').trim().replace(/\s+/g, ' ');
    if (name.length < 3) return res.status(400).json({ error: 'اكتب اسمك بالكامل (٣ حروف على الأقل)' });
    if (!grp) return res.status(400).json({ error: 'اكتب كود المجموعة الذي أعطاه لك المعلم' });

    let rows = await db.query('SELECT * FROM students WHERE name = ? AND grp = ?', [name, grp]);
    let s = rows[0];
    const token = crypto.randomBytes(18).toString('hex');
    if (s) {
      await db.query('UPDATE students SET token = ?, last_seen = ? WHERE id = ?', [token, now(), s.id]);
      s.token = token;
    } else {
      s = { id: uid(), name, grp, token };
      await db.query(
        'INSERT INTO students (id, name, grp, token, created_at, last_seen) VALUES (?,?,?,?,?,?)',
        [s.id, name, grp, token, now(), now()]
      );
    }
    res.setHeader('Set-Cookie', `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    res.json({ student: { id: s.id, name: s.name, group: s.grp }, token });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- الحالة ----------
async function buildState(student) {
  const attempts = await db.query(
    'SELECT kind, module, score, total, passed, created_at FROM attempts WHERE student_id = ? ORDER BY created_at',
    [student.id]
  );
  const prog = await db.query('SELECT pkey FROM progress WHERE student_id = ?', [student.id]);
  const done = prog.map(p => p.pkey);
  const latest = {};
  for (const a of attempts) latest[`${a.kind}:${a.module}`] = a;

  const pre = latest['pretest:0'];
  const prePassed = !!(pre && pre.passed);

  const modules = MODULES.map(m => {
    const post = latest[`module:${m.n}`];
    const prevPost = m.n > 1 ? latest[`module:${m.n - 1}`] : null;
    const unlocked = prePassed || m.n === 1 || (prevPost && prevPost.passed);
    return {
      n: m.n,
      pretestScore: pre ? Math.round((pre.score / pre.total) * ITEMS.filter(i => i.module === m.n).length * 10) / 10 : null,
      posttest: post ? { score: post.score, total: post.total, passed: !!post.passed } : null,
      unlocked: !!unlocked,
      contentDone: done.includes(`m${m.n}:content`),
      activityDone: done.includes(`m${m.n}:activity`),
      tpsDone: done.includes(`m${m.n}:tps`)
    };
  });

  const allPostsPassed = modules.every(m => m.posttest && m.posttest.passed);
  const final = latest['posttest:0'];

  const stepsDone = done.length;
  const progress = Math.round((stepsDone / TEACHER_STEPS.length) * 100);

  return {
    student: { id: student.id, name: student.name, group: student.grp },
    pretest: pre ? { score: pre.score, total: pre.total, passed: !!pre.passed, at: pre.created_at } : null,
    modules,
    finalPosttest: final ? { score: final.score, total: final.total, passed: !!final.passed, at: final.created_at } : null,
    finalUnlocked: allPostsPassed || prePassed,
    progress,
    stepsDone,
    stepsTotal: TEACHER_STEPS.length,
    doneKeys: done
  };
}

app.get('/api/state', requireStudent, async (req, res) => {
  try {
    await db.query('UPDATE students SET last_seen = ? WHERE id = ?', [now(), req.student.id]);
    res.json(await buildState(req.student));
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- التصحيح ----------
function poolFor(kind, module) {
  if (kind === 'module') return ITEMS.filter(i => i.module === Number(module));
  return ITEMS;
}

function grade(kind, module, answers) {
  const pool = poolFor(kind, module);
  let score = 0;
  const detail = pool.map((it, idx) => {
    const chosen = Array.isArray(answers) ? answers[idx] : undefined;
    const ok = chosen !== undefined && chosen !== null && Number(chosen) === it.answer;
    if (ok) score++;
    return { id: it.id, chosen: chosen === undefined ? null : chosen, correct: it.answer, ok, model: it.model };
  });
  const total = pool.length;
  return { score, total, passed: score / total >= 0.75, detail };
}

app.post('/api/attempt', requireStudent, async (req, res) => {
  try {
    const kind = String(req.body.kind || '');
    const module = Number(req.body.module || 0);
    if (!['pretest', 'module', 'posttest'].includes(kind)) {
      return res.status(400).json({ error: 'نوع اختبار غير معروف' });
    }
    const g = grade(kind, module, req.body.answers || []);
    const prevRows = await db.query('SELECT COUNT(*) AS c FROM attempts WHERE student_id = ? AND kind = ? AND module = ?', [req.student.id, kind, module]);
    const prevCount = prevRows[0] ? Number(prevRows[0].c !== undefined ? prevRows[0].c : prevRows[0].C) || 0 : 0;
    const attemptNo = prevCount + 1;
    if (kind === 'pretest' && attemptNo > 1) {
      return res.status(409).json({ error: 'الاختبار القبلي مسموح بمحاولة واحدة فقط، ودرجتك مسجلة بالفعل عند معلمك.', state: await buildState(req.student) });
    }
    const id = uid();
    await db.query(
      'INSERT INTO attempts (id, student_id, kind, module, score, total, passed, answers, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
      [id, req.student.id, kind, module, g.score, g.total, g.passed ? 1 : 0, JSON.stringify(req.body.answers || []), now()]
    );
    const progKey = kind === 'module' ? `m${module}:posttest` : kind;
    await db.query('INSERT INTO progress (student_id, pkey, updated_at) VALUES (?,?,?) ON CONFLICT (student_id, pkey) DO NOTHING',
      [req.student.id, progKey, now()]);
    const poolItems = poolFor(kind, module);
    for (let idx = 0; idx < poolItems.length; idx++) {
      const it = poolItems[idx];
      const raw = Array.isArray(req.body.answers) ? req.body.answers[idx] : null;
      const chosen = (raw === undefined || raw === null || raw === '') ? null : Number(raw);
      const ok = chosen !== null && chosen === it.answer;
      await db.query(
        'INSERT INTO item_responses (id, student_id, item_id, chosen_answer, is_correct, module, attempt, kind, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
        [uid(), req.student.id, it.id, chosen, ok ? 1 : 0, Number(module) || 0, attemptNo, kind, now()]
      );
    }
    const state = await buildState(req.student);
    res.json({ result: g, state });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- التقدم ----------
app.post('/api/progress', requireStudent, async (req, res) => {
  try {
    const key = String(req.body.key || '');
    if (!TEACHER_STEPS.includes(key)) return res.status(400).json({ error: 'خطوة غير معروفة' });
    await db.query(
      'INSERT INTO progress (student_id, pkey, updated_at) VALUES (?,?,?) ON CONFLICT (student_id, pkey) DO NOTHING',
      [req.student.id, key, now()]
    );
    res.json(await buildState(req.student));
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- فكر – زاوج – شارك ----------
app.post('/api/think', requireStudent, async (req, res) => {
  try {
    const module = Number(req.body.module || 0);
    const text = String(req.body.text || '').trim().slice(0, 1200);
    if (text.length < 3) return res.status(400).json({ error: 'اكتب فكرتك أولاً' });
    await db.query('INSERT INTO notes (id, student_id, module, text, created_at) VALUES (?,?,?,?,?)',
      [uid(), req.student.id, module, text, now()]);
    await db.query('INSERT INTO progress (student_id, pkey, updated_at) VALUES (?,?,?) ON CONFLICT (student_id, pkey) DO NOTHING',
      [req.student.id, `m${module}:tps`, now()]);
    const rows = await db.query(
      `SELECT n.text, n.created_at, s.name FROM notes n JOIN students s ON s.id = n.student_id
       WHERE n.module = ? AND s.grp = ? ORDER BY n.created_at DESC LIMIT 40`,
      [module, req.student.grp]
    );
    res.json({ notes: rows, state: await buildState(req.student) });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get('/api/think', requireStudent, async (req, res) => {
  try {
    const module = Number(req.query.module || 0);
    const rows = await db.query(
      `SELECT n.text, n.created_at, s.name FROM notes n JOIN students s ON s.id = n.student_id
       WHERE n.module = ? AND s.grp = ? ORDER BY n.created_at DESC LIMIT 40`,
      [module, req.student.grp]
    );
    res.json({ notes: rows });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post('/api/share', requireStudent, async (req, res) => {
  try {
    const module = Number(req.body.module || 0);
    const text = String(req.body.text || '').trim().slice(0, 1200);
    if (text.length < 3) return res.status(400).json({ error: 'اكتب إجابة المجموعة أولاً' });
    await db.query('INSERT INTO shares (id, student_id, module, text, created_at) VALUES (?,?,?,?,?)',
      [uid(), req.student.id, module, text, now()]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get('/api/share', requireStudent, async (req, res) => {
  try {
    const module = Number(req.query.module || 0);
    const rows = await db.query(
      `SELECT sh.text, sh.created_at, s.name, s.grp FROM shares sh JOIN students s ON s.id = sh.student_id
       WHERE sh.module = ? ORDER BY sh.created_at DESC LIMIT 40`, [module]
    );
    res.json({ shares: rows });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- منتدى النقاش ----------
app.get('/api/forum', requireStudent, async (req, res) => {
  try {
    const rows = await db.query('SELECT name, text, created_at FROM posts ORDER BY created_at DESC LIMIT 60');
    res.json({ posts: rows });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post('/api/forum', requireStudent, async (req, res) => {
  try {
    const text = String(req.body.text || '').trim().slice(0, 1500);
    if (text.length < 2) return res.status(400).json({ error: 'اكتب سؤالك أو مشاركتك أولاً' });
    await db.query('INSERT INTO posts (id, student_id, name, text, created_at) VALUES (?,?,?,?,?)',
      [uid(), req.student.id, req.student.name, text, now()]);
    const rows = await db.query('SELECT name, text, created_at FROM posts ORDER BY created_at DESC LIMIT 60');
    res.json({ posts: rows });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ---------- لوحة المعلم ----------
// نسخة العرض التجريبية: بيانات وهمية ثابتة. مش بتقرا من قاعدة البيانات ولا بتخص أي طالب حقيقي.
const DEMO_STUDENTS = [
  { name: 'طالب تجريبي ١', group: '١', pretest: '14/20', pretestPassed: false, m1: '4/5', m2: '5/5', m3: '3/5', m4: '—', final: '—', progress: 45 },
  { name: 'طالب تجريبي ٢', group: '١', pretest: '17/20', pretestPassed: true, m1: '5/5', m2: '5/5', m3: '4/5', m4: '4/5', final: '16/20', progress: 100 },
  { name: 'طالب تجريبي ٣', group: '٢', pretest: '11/20', pretestPassed: false, m1: '3/5', m2: '—', m3: '—', m4: '—', final: '—', progress: 20 },
  { name: 'طالب تجريبي ٤', group: '٢', pretest: '16/20', pretestPassed: true, m1: '4/5', m2: '5/5', m3: '5/5', m4: '5/5', final: '19/20', progress: 100 },
  { name: 'طالب تجريبي ٥', group: '٣', pretest: '9/20', pretestPassed: false, m1: '2/5', m2: '4/5', m3: '—', m4: '—', final: '—', progress: 30 },
  { name: 'طالب تجريبي ٦', group: '٣', pretest: '15/20', pretestPassed: true, m1: '5/5', m2: '4/5', m3: '4/5', m4: '3/5', final: '15/20', progress: 85 }
];

function demoRows() {
  const t = Date.now();
  return DEMO_STUDENTS.map((s, i) => Object.assign({}, s, {
    lastSeen: new Date(t - (i + 1) * 41 * 60000).toISOString()
  }));
}

function sameCode(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.get('/api/teacher', async (req, res) => {
  const code = String(req.query.code || '');

  // الكود الخاص: البيانات الحقيقية (أسماء ودرجات الطلاب)
  if (LIVE_TEACHER_CODE && sameCode(code, LIVE_TEACHER_CODE)) {
  try {
    const students = await db.query('SELECT id, name, grp, created_at, last_seen FROM students ORDER BY grp, name');
    const attempts = await db.query('SELECT student_id, kind, module, score, total, passed, created_at FROM attempts ORDER BY created_at');
    const prog = await db.query('SELECT student_id, pkey FROM progress');
    const out = students.map(s => {
      const mine = attempts.filter(a => a.student_id === s.id);
      const pre = mine.filter(a => a.kind === 'pretest').slice(-1)[0] || null;
      const mods = {};
      for (const a of mine.filter(a => a.kind === 'module')) mods[a.module] = a;
      const fin = mine.filter(a => a.kind === 'posttest').slice(-1)[0] || null;
      const done = prog.filter(p => p.student_id === s.id).length;
      return {
        name: s.name, group: s.grp, lastSeen: s.last_seen,
        pretest: pre ? `${pre.score}/${pre.total}` : '—',
        pretestPassed: pre ? !!pre.passed : null,
        m1: mods[1] ? `${mods[1].score}/${mods[1].total}` : '—',
        m2: mods[2] ? `${mods[2].score}/${mods[2].total}` : '—',
        m3: mods[3] ? `${mods[3].score}/${mods[3].total}` : '—',
        m4: mods[4] ? `${mods[4].score}/${mods[4].total}` : '—',
        final: fin ? `${fin.score}/${fin.total}` : '—',
        progress: Math.round((done / TEACHER_STEPS.length) * 100)
      };
    });
    return res.json({ students: out, count: out.length, generatedAt: now(), canExport: false, demo: false });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
  }

  // كود العرض (اللي في صفحة التسليم): نسخة تجريبية ببيانات وهمية فقط، من غير أي لمس للداتابيز
  if (sameCode(code, TEACHER_CODE)) {
    const students = demoRows();
    return res.json({ students, count: students.length, generatedAt: now(), canExport: false, demo: true });
  }

  return res.status(403).json({ error: 'كود المعلم غير صحيح' });
});

// ---------- تصدير إجابات المفردات (CSV) ----------
// كود الـPDF: يصدّر صفوف الداتا الوهمية بس. الكود الخاص: يصدّر بيانات الطلاب الحقيقية. من غير كود: 403.
function csvEsc(v) {
  const t = String(v === null || v === undefined ? '' : v);
  return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}

function csvHeader() {
  return ['اسم الطالب', 'كود المجموعة', 'رقم المحاولة']
    .concat(ITEMS.map(it => `م${it.module}-${it.id}`))
    .concat(['الدرجة الكلية', 'النسبة %', 'من']);
}

function csvLine(name, grp, attemptNo, cells, score) {
  const total = ITEMS.length;
  const pct = Math.round((score / total) * 100);
  return [name, grp, attemptNo].concat(cells)
    .concat([score, pct, total]).map(csvEsc).join(',');
}

function demoCsv() {
  const lines = [csvHeader().map(csvEsc).join(',')];
  for (const s of DEMO_STUDENTS) {
    const score = Number(String(s.pretest).split('/')[0]) || 0;
    const cells = ITEMS.map((it, idx) => (idx < score ? 1 : 0));
    lines.push(csvLine(s.name, s.group, 1, cells, score));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

app.get('/api/teacher/export', async (req, res) => {
  const code = String(req.query.code || '');

  // الكود الخاص: تصدير إجابات الطلاب الحقيقية
  if (LIVE_TEACHER_CODE && sameCode(code, LIVE_TEACHER_CODE)) {
    try {
      const students = await db.query('SELECT id, name, grp FROM students ORDER BY grp, name');
      const rows = await db.query('SELECT student_id, item_id, chosen_answer, is_correct, module, attempt, kind FROM item_responses');
      const lines = [csvHeader().map(csvEsc).join(',')];
      for (const s of students) {
        const mine = rows.filter(r => r.student_id === s.id && r.kind === 'pretest');
        const attemptNo = mine.length ? Math.max.apply(null, mine.map(r => Number(r.attempt) || 1)) : null;
        const byItem = {};
        for (const r of mine) {
          if (Number(r.attempt) === (attemptNo || 1)) byItem[Number(r.item_id)] = Number(r.is_correct) ? 1 : 0;
        }
        const cells = ITEMS.map(it => (byItem[it.id] === undefined ? '' : byItem[it.id]));
        const score = cells.reduce((acc, v) => acc + (v === 1 ? 1 : 0), 0);
        lines.push(attemptNo
          ? csvLine(s.name, s.grp, attemptNo, cells, score)
          : [s.name, s.grp, ''].concat(cells).concat(['', '', ITEMS.length]).map(csvEsc).join(','));
      }
      const csv = '\uFEFF' + lines.join('\r\n') + '\r\n';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="item-responses.csv"');
      return res.send(csv);
    } catch (e) {
      return res.status(500).json({ error: String(e.message || e) });
    }
  }

  // كود العرض (اللي في صفحة التسليم): تصدير نسخة تجريبية من نفس الأعمدة
  if (sameCode(code, TEACHER_CODE)) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="item-responses-demo.csv"');
    return res.send(demoCsv());
  }

  return res.status(403).json({
    error: 'تصدير إجابات المفردات متاح بكود المتابعة فقط.'
  });
});

// ---------- تصفير بيانات الفصل: مقفول نهائياً من الموقع ----------
// البيانات بتاعت الطلاب متتحذفش من أي حد عنده كود المعلم. أي تصفير يتم من مسؤول النظام على قاعدة البيانات مباشرة.
app.post('/api/admin/reset', (req, res) => {
  res.status(403).json({
    error: 'تصفير بيانات الفصل غير متاح من الموقع. البيانات محفوظة، وأي تصفير لازم يتم من مسؤول النظام على قاعدة البيانات مباشرة.'
  });
});

app.get('/api/health', (req, res) => res.json({ ok: true, db: db.kind, at: now() }));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

db.init().then(kind => {
  app.listen(PORT, () => console.log(`axis3 running on ${PORT} (db: ${kind})`));
}).catch(e => {
  console.error('db init failed', e);
  app.listen(PORT, () => console.log(`axis3 running on ${PORT} (db: failed, ${e.message})`));
});
