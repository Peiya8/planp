-- Plan P 測試站：每個人一個帳號，內容在手機上先加密，伺服器只存看不懂的密文
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  auth_hash TEXT NOT NULL,
  wrapped TEXT NOT NULL,
  rec_hash TEXT NOT NULL,
  rec_wrapped TEXT NOT NULL,
  fails INTEGER NOT NULL DEFAULT 0,
  lock_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS udays (
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, date)
);
CREATE TABLE IF NOT EXISTS usettings (
  user_id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
-- 回饋不加密（畫面上有寫清楚），Peiya 看得到帳號名稱和內容
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  name TEXT,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
