-- 这个文件用于给 To Do List 项目插入演示数据。
--
-- 新版本有两个默认账号：
-- 1. 管理员：admin / admin123
-- 2. 普通用户：demo / demo123
--
-- demo 用户会自带一套新手教程待办和历史任务。

TRUNCATE TABLE sessions, deleted_todos, todos, users RESTART IDENTITY CASCADE;

INSERT INTO users (username, password_hash, issued_password, role)
VALUES
  (
    'admin',
    '11111111111111111111111111111111:989679dd40d7185a949c754cec7aef0b6ecd9b4a28eadde76ff100da5a6b338ccb47068c846d8b6cca20dbe7aeedc5524ffa2bc029612ec064e47c4045f36481',
    'admin123',
    'admin'
  ),
  (
    'demo',
    '2f7659469780329fc54704e548c2d1ef:2175c9b7e8d7be480efb2b05bef5effb7df27b1584310c8b752ed4b2f3ed6bc938b404bb17f083774f742f864b47ee3eb70d53ba337e9d844523c5ec01667190',
    'demo123',
    'user'
  );

INSERT INTO todos (user_id, text, completed, created_at)
VALUES
  (2, '欢迎使用 To Do List：你可以在输入框添加一条新的任务', false, NOW() - INTERVAL '5 minutes'),
  (2, '试着勾选左侧复选框：它会把任务切换为已完成或未完成', false, NOW() - INTERVAL '4 minutes'),
  (2, '这条任务已经完成：你可以取消勾选，看看状态如何变化', true, NOW() - INTERVAL '3 minutes'),
  (2, '点击右侧删除按钮：删除后可以在历史任务页面查看记录', false, NOW() - INTERVAL '2 minutes');

INSERT INTO deleted_todos (user_id, original_todo_id, text, completed, deleted_at)
VALUES
  (2, 101, '演示：这是一条完成后被删除的历史记录', true, NOW() - INTERVAL '4 days'),
  (2, 102, '演示：这是一条未完成就被删除的历史记录', false, NOW() - INTERVAL '3 days'),
  (2, 103, '搜索演示：在搜索框输入“搜索”可以找到这条记录', false, NOW() - INTERVAL '2 days'),
  (2, 104, '恢复演示：点击“重新加入待办”会把这条历史任务复制回首页', true, NOW() - INTERVAL '1 day'),
  (2, 105, '删除演示：点击“删除此记录”只会清除这条历史，不影响当前待办', false, NOW() - INTERVAL '12 hours');
