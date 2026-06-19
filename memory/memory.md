# 项目架构记忆

当前项目是一个学习用的 **Next.js + PostgreSQL To Do List 项目**，已经完成本地开发、GitHub 上传和腾讯云 Linux 服务器部署。

## 1. 技术栈

项目使用：

- Next.js 16
- React
- TypeScript
- Tailwind CSS
- PostgreSQL
- pg 数据库连接池
- PM2 部署运行
- 腾讯云 Linux 服务器

Next.js 版本较新，项目根目录有规则要求：修改 Next.js 相关代码前，需要参考 `node_modules/next/dist/docs/` 中对应文档，不能完全依赖旧版本经验。

## 2. 当前项目结构理解

主要文件：

- `src/app/page.tsx`：首页 To Do List 页面
- `src/app/history/page.tsx`：历史任务页面
- `src/app/api/todos/route.ts`：当前任务列表 API
- `src/app/api/todos/[id]/route.ts`：单条任务修改/删除 API
- `src/app/api/history/route.ts`：历史任务查询 API
- `src/app/api/history/[id]/route.ts`：历史任务恢复/删除 API
- `src/lib/db.ts`：PostgreSQL 连接池
- `src/lib/todo-store.ts`：数据库操作层
- `sql/init.sql`：初始化数据库表
- `sql/seed.sql`：演示数据

基本数据流是：

```text
浏览器页面
→ Next.js API
→ src/lib/todo-store.ts
→ PostgreSQL 数据库
→ API 返回 JSON
→ 前端刷新 UI
```

## 3. 当前数据库结构

目前主要有两张表：

```text
todos
deleted_todos
```

`todos` 保存当前待办任务。

`deleted_todos` 保存删除后的历史任务。

删除任务时不是直接彻底消失，而是：

```text
先从 todos 删除
再写入 deleted_todos
```

所以历史任务页面可以查看、恢复或彻底删除历史记录。

## 4. 当前已做过的重要改动

首页 UI 已经修改为作业展示版本，突出说明：

- 项目已接入 PostgreSQL 数据库
- 新增、勾选、删除会被持久保存
- 当前还没有登录功能，所以所有人共享同一份数据库数据
- 首页有一个明显入口跳转到历史任务页面

历史任务页面已修改：

- 操作按钮对齐
- “重新加入待办”和“删除此记录”按钮统一宽度和布局
- 历史筛选逻辑改为：
  - 内容输入框：只对任务内容做模糊搜索
  - 完成状态：使用单选框筛选
  - 删除日期：使用下拉框筛选

## 5. 当前安全和健壮性改动

新增任务已经增加基础校验。

前端：

- 空内容不能提交
- 最多 100 字
- 显示字数计数
- 接口失败时显示错误提示

后端：

- `/api/todos` 会校验 JSON 请求
- 拒绝 `null`
- 拒绝 `0`
- 拒绝非字符串
- 拒绝空字符串
- 拒绝超过 100 字
- `todo-store.ts` 的 `addTodo` 也做了兜底校验

首页请求接口已做轻量封装：

```ts
requestJson<T>()
```

作用：

- 统一调用 `fetch`
- 统一解析 JSON
- 统一判断 `response.ok`
- 失败时抛出错误
- 成功才返回数据

现在首页的加载、新增、勾选、删除都不再直接无脑：

```ts
const data = await response.json();
setTodos(data.todos);
```

而是通过统一请求函数处理成功和失败。

## 6. 当前部署状态

项目已经上传到 GitHub：

```text
https://github.com/ferrerowl0426/learn-next-pg-todo
```

仓库是 Public。

腾讯云服务器公网 IP：

```text
150.158.122.193
```

线上访问地址：

```text
http://150.158.122.193:3000
```

服务器项目目录：

```bash
/var/www/learn-next-pg-todo
```

服务器使用 PM2 运行项目：

```bash
pm2 restart learn-next-pg-todo
```

每次本地改完代码后，GitHub 和服务器不会自动同步。

本地提交：

```powershell
git add .
git commit -m "说明"
git push
```

服务器更新：

```bash
cd /var/www/learn-next-pg-todo
git pull
npm run build
pm2 restart learn-next-pg-todo
```

## 7. 当前最大架构问题

当前项目没有登录功能，所以所有访问者都操作同一份数据。

现状问题：

```text
任何人新增任务，所有人都能看到
任何人删除任务，所有人都会受影响
任何人修改完成状态，都会改同一份数据库
```

这是接下来最重要的架构升级点。

## 8. 下一步计划：增加最简单登录功能

用户希望增加一个简单登录系统，目标是：

```text
后端生成账号密码
开发者手动发放账号密码给用户
用户登录后只能查看和修改自己的 To Do List
```

不需要复杂注册系统，不需要用户自己注册。

推荐架构方向：

新增 `users` 表：

```text
id
username
password_hash
created_at
```

修改 `todos` 表，增加：

```text
user_id
```

修改 `deleted_todos` 表，增加：

```text
user_id
```

之后所有任务查询都必须带当前登录用户：

```text
只查当前 user_id 的 todos
只查当前 user_id 的 deleted_todos
```

登录后用 cookie/session 保存登录状态。

后续 API 必须从当前登录状态中获取用户，而不是让前端传 `user_id`，否则用户可能伪造别人的 user_id。

## 9. 登录功能的设计原则

因为这是学习项目，登录功能应尽量简单，但不能让用户互相改数据。

建议原则：

1. 不做开放注册
2. 后端或管理员手动创建账号
3. 密码不能明文存数据库，至少要 hash
4. 用户登录后只能操作自己的任务
5. API 层统一校验是否登录
6. 未登录访问 `/api/todos`、`/api/history` 应返回 401
7. 首页未登录时显示登录表单
8. 登录后显示自己的 To Do List
9. 历史页面也只能看到自己的历史记录

## 10. 后续开发时需要特别注意

如果继续使用 vibe coding / Agent 辅助开发，必须提醒 AI：

- 不要重写整个项目
- 保留现有 UI 和功能
- 在现有 `todo-store.ts` 基础上改
- 增加用户隔离，而不是只加一个假登录页面
- 不要让前端传 `user_id` 来决定数据归属
- 后端 API 必须自己识别当前登录用户
- 所有数据库查询都要按 `user_id` 过滤
- 历史任务也要按用户隔离
- 修改前先说明涉及哪些文件和数据库表

## 11. 给下一个 AI 的提示

请基于这份项目记忆继续开发，不要重构整个项目，优先实现最简单的账号密码登录和用户数据隔离。
