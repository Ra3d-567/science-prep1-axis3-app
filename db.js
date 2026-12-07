// طبقة البيانات: Postgres عند وجود DATABASE_URL، وإلا SQLite محلي
const path = require('path');

let impl;

const url = process.env.DATABASE_URL;

if (url) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: url,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
    max: 5
  });
  impl = {
    kind: 'pg',
    async query(text, params = []) {
      let i = 0;
      const sql = text.replace(/\?/g, () => `$${++i}`);
      const r = await pool.query(sql, params);
      return r.rows;
    },
    async exec(text) { await pool.query(text); }
  };
} else {
  const { DatabaseSync } = require('node:sqlite');
  const file = process.env.SQLITE_FILE || path.join(__dirname, 'data.db');
  const d = new DatabaseSync(file);
  impl = {
    kind: 'sqlite',
    async query(text, params = []) {
      const st = d.prepare(text);
      if (/^\s*(insert|update|delete)/i.test(text)) return st.all(...params);
      return st.all(...params);
    },
    async exec(text) { d.exec(text); }
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY, name TEXT, grp TEXT, token TEXT,
  created_at TEXT, last_seen TEXT
);
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY, student_id TEXT, kind TEXT, module INTEGER,
  score INTEGER, total INTEGER, passed INTEGER, answers TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS progress (
  student_id TEXT, pkey TEXT, updated_at TEXT,
  PRIMARY KEY (student_id, pkey)
);
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY, student_id TEXT, module INTEGER, text TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS shares (
  id TEXT PRIMARY KEY, student_id TEXT, module INTEGER, text TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS item_responses (
  id TEXT PRIMARY KEY, student_id TEXT, item_id INTEGER, chosen_answer INTEGER,
  is_correct INTEGER, module INTEGER, attempt INTEGER, kind TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY, student_id TEXT, name TEXT, text TEXT, created_at TEXT
);
`;

async function init() {
  const stmts = SCHEMA.split(';').map(s => s.trim()).filter(Boolean);
  for (const s of stmts) await impl.exec(s);
  return impl.kind;
}

module.exports = { query: impl.query, exec: impl.exec, init, kind: impl.kind };
