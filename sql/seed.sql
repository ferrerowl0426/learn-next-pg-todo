-- 这个文件用于给 To Do List 项目插入演示数据。
--
-- 它不是用户真实的待办事项，而是“引导用户了解功能”的示例内容。
-- 上传 GitHub 时可以保留这个文件，方便别人 clone 项目后快速看到页面效果。
--
-- 使用前建议先执行 sql/init.sql，确保 todos 和 deleted_todos 表已经存在。

-- 清空旧的演示数据。
-- TRUNCATE 会删除表里的所有数据，并把自增 id 从 1 重新开始。
-- CASCADE 在这里不是必须的，但可以避免以后加外键时清空失败。
TRUNCATE TABLE deleted_todos, todos RESTART IDENTITY CASCADE;

-- todos 表保存“当前还在待办列表里”的任务。
-- 这些数据会显示在首页。
INSERT INTO todos (text, completed, created_at)
VALUES
  (
    '欢迎使用 To Do List：你可以在输入框添加一条新的任务',
    false,
    NOW() - INTERVAL '5 minutes'
  ),
  (
    '试着勾选左侧复选框：它会把任务切换为已完成或未完成',
    false,
    NOW() - INTERVAL '4 minutes'
  ),
  (
    '这条任务已经完成：你可以取消勾选，看看状态如何变化',
    true,
    NOW() - INTERVAL '3 minutes'
  ),
  (
    '点击右侧删除按钮：删除后可以在历史任务页面查看记录',
    false,
    NOW() - INTERVAL '2 minutes'
  );

-- deleted_todos 表保存“已经被删除的历史任务”。
-- 这些数据会显示在 /history 历史页面。
INSERT INTO deleted_todos (original_todo_id, text, completed, deleted_at)
VALUES
  (
    101,
    '演示：这是一条完成后被删除的历史记录',
    true,
    NOW() - INTERVAL '4 days'
  ),
  (
    102,
    '演示：这是一条未完成就被删除的历史记录',
    false,
    NOW() - INTERVAL '3 days'
  ),
  (
    103,
    '搜索演示：在搜索框输入“搜索”可以找到这条记录',
    false,
    NOW() - INTERVAL '2 days'
  ),
  (
    104,
    '恢复演示：点击“重新加入待办”会把这条历史任务复制回首页',
    true,
    NOW() - INTERVAL '1 day'
  ),
  (
    105,
    '删除演示：点击“删除此记录”只会清除这条历史，不影响当前待办',
    false,
    NOW() - INTERVAL '12 hours'
  );
