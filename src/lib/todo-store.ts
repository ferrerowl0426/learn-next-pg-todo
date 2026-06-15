import { pool } from "@/lib/db";

// 这个文件是“数据操作层”。
// 通俗理解：
// - 页面不直接碰数据库。
// - API route.ts 也不直接到处写 SQL。
// - 所有和 todos、deleted_todos 表有关的数据库操作，都集中写在这里。
//
// 这样做的好处是：以后如果要改表结构、换数据库、调整 SQL，主要改这个文件就行。

// Todo 是前端页面最终需要的一条任务数据。
// 注意这里用 createdAt，是 JavaScript 常见的驼峰命名。
export type Todo = {
  id: number;
  text: string;
  completed: boolean;
  createdAt: string;
};

// DeletedTodo 是历史页需要的一条“已删除任务”。
// originalTodoId 表示：这条历史记录原来在 todos 表里的 id。
export type DeletedTodo = {
  id: number;
  originalTodoId: number;
  text: string;
  completed: boolean;
  deletedAt: string;
};

// SearchField 表示历史页允许按哪些字段搜索。
// all：所有字段里找。
// text：只按任务内容找。
// status：按删除前状态找，例如“已完成”或“未完成”。
// deletedAt：按删除时间找，例如输入 2026 或 6/15。
export type SearchField = "all" | "text" | "status" | "deletedAt";

// TodoRow 表示 PostgreSQL 从 todos 表查出来的原始字段。
// 数据库里字段常用下划线命名，比如 created_at。
type TodoRow = {
  id: number;
  text: string;
  completed: boolean;
  created_at: Date;
};

// DeletedTodoRow 表示 PostgreSQL 从 deleted_todos 表查出来的原始字段。
type DeletedTodoRow = {
  id: number;
  original_todo_id: number;
  text: string;
  completed: boolean;
  deleted_at: Date;
};

// toTodo 的作用是“格式转换”。
// 把数据库风格的数据：created_at
// 转成前端更习惯的数据：createdAt
function toTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    text: row.text,
    completed: row.completed,
    createdAt: row.created_at.toISOString(),
  };
}

// toDeletedTodo 也是格式转换。
// 它把 deleted_todos 表里的下划线字段，转成前端页面更好使用的驼峰字段。
function toDeletedTodo(row: DeletedTodoRow): DeletedTodo {
  return {
    id: row.id,
    originalTodoId: row.original_todo_id,
    text: row.text,
    completed: row.completed,
    deletedAt: row.deleted_at.toISOString(),
  };
}

// ensureTables 的作用是“确保数据库表存在”。
// 如果表已经存在，CREATE TABLE IF NOT EXISTS 不会重复创建，也不会报错。
// 如果表不存在，它会自动创建。
//
// 这样你第一次运行项目时，不需要手动去 pgAdmin 里建表。
export async function ensureTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id SERIAL PRIMARY KEY,
      text TEXT NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS deleted_todos (
      id SERIAL PRIMARY KEY,
      original_todo_id INTEGER NOT NULL,
      text TEXT NOT NULL,
      completed BOOLEAN NOT NULL,
      deleted_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

// getTodos 负责查询当前任务列表。
// 对应 SQL 里的 SELECT。
//
// 执行流程：
// 1. 确保表存在。
// 2. 查询 todos 表。
// 3. 按 id 倒序，让新任务显示在前面。
// 4. 把数据库字段格式转换成前端需要的格式。
export async function getTodos() {
  await ensureTables();

  const result = await pool.query<TodoRow>(`
    SELECT id, text, completed, created_at
    FROM todos
    ORDER BY id DESC;
  `);

  return result.rows.map(toTodo);
}

// addTodo 负责新增任务。
// 对应 SQL 里的 INSERT。
//
// 这里的 $1 是参数占位符。
// 真正的任务内容通过 [text] 传进去。
// 这样比直接拼字符串更安全，可以避免 SQL 注入。
export async function addTodo(text: string) {
  await ensureTables();

  await pool.query(
    `
      INSERT INTO todos (text)
      VALUES ($1);
    `,
    [text],
  );
}

// toggleTodo 负责切换任务完成状态。
// 对应 SQL 里的 UPDATE。
//
// completed = NOT completed 的意思是：
// - 原来是 false，就变成 true。
// - 原来是 true，就变成 false。
//
// RETURNING 表示“修改完成后，把被修改的那行数据返回给我”。
export async function toggleTodo(id: number) {
  await ensureTables();

  const result = await pool.query<TodoRow>(
    `
      UPDATE todos
      SET completed = NOT completed
      WHERE id = $1
      RETURNING id, text, completed, created_at;
    `,
    [id],
  );

  // 如果 id 不存在，rows[0] 就是 undefined，所以返回 null 表示没找到。
  return result.rows[0] ? toTodo(result.rows[0]) : null;
}

// deleteTodo 负责删除任务。
// 但这里不是简单删除：
// 1. 先从 todos 表删除任务。
// 2. 用 RETURNING 拿到被删除任务的内容和完成状态。
// 3. 再把这条任务写入 deleted_todos 历史表。
//
// 这样历史页才能知道：
// - 完成后删除了多少条。
// - 哪些任务还没完成就被删除了。
export async function deleteTodo(id: number) {
  await ensureTables();

  // client 是从连接池里借出来的一个数据库连接。
  // 因为下面要执行多条 SQL，并且要用事务，所以这里不用 pool.query，而是单独借 client。
  const client = await pool.connect();

  try {
    // BEGIN 表示开始事务。
    // 事务可以理解成“打包执行一组操作”。
    await client.query("BEGIN");

    const deleteResult = await client.query<TodoRow>(
      `
        DELETE FROM todos
        WHERE id = $1
        RETURNING id, text, completed, created_at;
      `,
      [id],
    );
    const deletedTodo = deleteResult.rows[0];

    if (!deletedTodo) {
      // 如果没有找到要删除的任务，就撤销本次事务。
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `
        INSERT INTO deleted_todos (original_todo_id, text, completed)
        VALUES ($1, $2, $3);
      `,
      [deletedTodo.id, deletedTodo.text, deletedTodo.completed],
    );

    // COMMIT 表示确认提交事务。
    // 到这里说明：删除任务成功，写入历史也成功。
    await client.query("COMMIT");
    return toTodo(deletedTodo);
  } catch (error) {
    // 如果中途任何一步报错，就 ROLLBACK 回滚。
    // 回滚后，数据库会恢复到 BEGIN 之前的状态。
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // 不管成功还是失败，最后都要把连接还给连接池。
    // 如果不 release，连接可能会被一直占用。
    client.release();
  }
}

// getTodoHistory 负责给历史页准备数据。
// 它会读取 deleted_todos 表，然后在 JavaScript 里统计：
// - 删除前已经完成的数量。
// - 未完成就删除的数量。
// - 未完成就删除的任务列表。
//
// 参数说明：
// query：用户在搜索框输入的关键词。
// field：用户选择按哪个字段搜索。
export async function getTodoHistory(query = "", field: SearchField = "all") {
  await ensureTables();

  const keyword = query.trim();
  const values: string[] = [];
  let whereSql = "";

  // 如果用户输入了搜索关键词，就拼接 WHERE 条件。
  // 注意：这里没有把用户输入直接拼进 SQL，而是用 $1 参数传入。
  // 这样可以避免 SQL 注入，更安全。
  if (keyword) {
    values.push(`%${keyword}%`);

    if (field === "text") {
      // ILIKE 是 PostgreSQL 的模糊搜索，并且不区分大小写。
      whereSql = "WHERE text ILIKE $1";
    } else if (field === "status") {
      // completed 是布尔值，不能直接和中文比较。
      // 所以这里用 CASE 把 true/false 临时显示成中文文字，再做模糊搜索。
      whereSql = `
        WHERE CASE
          WHEN completed THEN '已完成 完成后删除 completed true'
          ELSE '未完成 未完成就删除 unfinished false'
        END ILIKE $1
      `;
    } else if (field === "deletedAt") {
      // deleted_at 是时间类型。
      // 为了方便新手搜索，这里把时间转成文字再匹配。
      whereSql = "WHERE deleted_at::text ILIKE $1";
    } else {
      // all 表示在多个字段里一起找。
      whereSql = `
        WHERE text ILIKE $1
          OR deleted_at::text ILIKE $1
          OR CASE
            WHEN completed THEN '已完成 完成后删除 completed true'
            ELSE '未完成 未完成就删除 unfinished false'
          END ILIKE $1
      `;
    }
  }

  const deletedResult = await pool.query<DeletedTodoRow>(
    `
      SELECT id, original_todo_id, text, completed, deleted_at
      FROM deleted_todos
      ${whereSql}
      ORDER BY deleted_at DESC;
    `,
    values,
  );

  const deletedTodos = deletedResult.rows.map(toDeletedTodo);
  const unfinishedDeletedTodos = deletedTodos.filter((todo) => !todo.completed);

  return {
    completedDeletedCount: deletedTodos.filter((todo) => todo.completed).length,
    unfinishedDeletedCount: unfinishedDeletedTodos.length,
    unfinishedDeletedTodos,
    deletedTodos,
  };
}

// deleteHistoryRecord 负责只删除一条历史记录。
// 注意：它删除的是 deleted_todos 表里的历史，不会影响当前 todos 表里的任务。
//
// 适合历史页上的“删除此记录”按钮使用。
export async function deleteHistoryRecord(id: number) {
  await ensureTables();

  const result = await pool.query<DeletedTodoRow>(
    `
      DELETE FROM deleted_todos
      WHERE id = $1
      RETURNING id, original_todo_id, text, completed, deleted_at;
    `,
    [id],
  );

  return result.rows[0] ? toDeletedTodo(result.rows[0]) : null;
}

// restoreHistoryRecord 负责把一条历史任务“重新加入待办列表”。
// 它会做两件事：
// 1. 根据历史记录 id 找到 deleted_todos 里的任务内容。
// 2. 把这个任务内容重新 INSERT 到 todos 表里，completed 默认设为 false。
//
// 注意：这里不会自动删除历史记录。
// 因为“重新加入待办”和“删除历史记录”是两个不同动作，给用户更多控制权。
export async function restoreHistoryRecord(id: number) {
  await ensureTables();

  const result = await pool.query<TodoRow>(
    `
      INSERT INTO todos (text, completed)
      SELECT text, false
      FROM deleted_todos
      WHERE id = $1
      RETURNING id, text, completed, created_at;
    `,
    [id],
  );

  return result.rows[0] ? toTodo(result.rows[0]) : null;
}
