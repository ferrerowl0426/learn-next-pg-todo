import { Pool } from "pg";

// 这个文件专门负责“连接 PostgreSQL 数据库”。
// 以后其他文件想查数据库，不需要自己重新写连接代码，只需要导入这里的 pool。

// Pool 可以理解成“数据库连接管理员”。
// 如果每次请求接口都重新连接数据库，会比较浪费。
// Pool 会帮我们复用连接：
// 1. API 需要查数据库时，向 Pool 借一个连接。
// 2. 查询结束后，连接还给 Pool。
// 3. 下次请求可以继续复用这个连接。
const globalForPg = globalThis as unknown as {
  pgPool?: Pool;
};

// 数据库地址放在 .env.local 文件里：
// DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/todo_app
//
// 不直接写在代码里的原因：
// 1. 数据库密码属于敏感信息，不应该写死在代码中。
// 2. 本地数据库和线上数据库地址以后可能不同，放环境变量里更方便切换。
// 3. .env.local 已经被 .gitignore 忽略，不会上传到 GitHub。
export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

// Next.js 开发模式有“热更新”。
// 热更新时，代码模块可能会被重新加载。
// 如果每次重新加载都创建一个新的 Pool，数据库连接可能越来越多。
//
// 所以开发模式下，我们把 Pool 临时挂到 globalThis 上。
// globalThis 可以理解成“当前 Node.js 进程里的全局储物柜”。
// 下次模块重新加载时，如果储物柜里已经有 pgPool，就继续复用它。
if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}
