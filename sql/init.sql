-- 这个文件用于初始化 To Do List 项目的 PostgreSQL 数据库表。
--
-- 使用场景：
-- 1. 你把项目上传到 GitHub。
-- 2. 其他人 clone 项目后，先创建 PostgreSQL 数据库。
-- 3. 再执行这个文件，就能创建项目需要的数据表。
--
-- 注意：这个文件只创建表结构，不包含你的真实任务数据。
-- 真实数据应该保存在你自己的 PostgreSQL 数据库里，不建议上传到 GitHub。

-- todos 表：保存当前还在待办列表里的任务。
CREATE TABLE IF NOT EXISTS todos (
  -- id 是每条任务的唯一编号。
  -- SERIAL 表示 PostgreSQL 会自动递增生成数字。
  id SERIAL PRIMARY KEY,

  -- text 是任务内容，例如“学习 PostgreSQL”。
  -- NOT NULL 表示这个字段不能为空。
  text TEXT NOT NULL,

  -- completed 表示任务是否完成。
  -- false 表示未完成，true 表示已完成。
  -- DEFAULT false 表示新任务默认是未完成。
  completed BOOLEAN NOT NULL DEFAULT false,

  -- created_at 表示任务创建时间。
  -- DEFAULT NOW() 表示新增任务时自动记录当前时间。
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- deleted_todos 表：保存已经被删除的任务历史。
CREATE TABLE IF NOT EXISTS deleted_todos (
  -- id 是每条历史记录自己的唯一编号。
  id SERIAL PRIMARY KEY,

  -- original_todo_id 表示这条任务被删除前，在 todos 表里的原始 id。
  original_todo_id INTEGER NOT NULL,

  -- text 保存被删除任务的内容。
  text TEXT NOT NULL,

  -- completed 保存任务被删除前是否已经完成。
  -- true 表示删除前已经完成。
  -- false 表示还没完成就被删除。
  completed BOOLEAN NOT NULL,

  -- deleted_at 表示任务被删除的时间。
  deleted_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 给常用查询字段加索引。
-- 索引可以理解成数据库的“目录”，数据多了以后查询会更快。
CREATE INDEX IF NOT EXISTS idx_todos_created_at ON todos (created_at);
CREATE INDEX IF NOT EXISTS idx_deleted_todos_deleted_at ON deleted_todos (deleted_at);
CREATE INDEX IF NOT EXISTS idx_deleted_todos_completed ON deleted_todos (completed);
