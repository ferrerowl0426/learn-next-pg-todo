-- 这个文件用于初始化 To Do List 项目的 PostgreSQL 数据库表。
--
-- 新版本增加了最简单的登录系统：
-- 1. users 保存账号、密码哈希、管理员发放密码和角色。
-- 2. sessions 保存登录状态。
-- 3. todos 和 deleted_todos 都增加 user_id，用来区分每个用户自己的数据。

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  issued_password TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS issued_password TEXT;

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deleted_todos (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_todo_id INTEGER NOT NULL,
  text TEXT NOT NULL,
  completed BOOLEAN NOT NULL,
  deleted_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions (token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos (user_id);
CREATE INDEX IF NOT EXISTS idx_todos_created_at ON todos (created_at);
CREATE INDEX IF NOT EXISTS idx_deleted_todos_user_id ON deleted_todos (user_id);
CREATE INDEX IF NOT EXISTS idx_deleted_todos_deleted_at ON deleted_todos (deleted_at);
CREATE INDEX IF NOT EXISTS idx_deleted_todos_completed ON deleted_todos (completed);
