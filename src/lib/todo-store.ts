import { pool } from "@/lib/db";
import { ensureDefaultUsers } from "@/lib/auth-store";

const MAX_TODO_TEXT_LENGTH = 100;

// 这个文件是“数据操作层”。
// 通俗理解：
// - 页面不直接碰数据库。
// - API route.ts 也不直接到处写 SQL。
// - 所有和 todos、deleted_todos 表有关的数据库操作，都集中写在这里。
//
// 现在项目增加了登录功能，所以每个任务都必须带 user_id。
// user_id 不是前端传来的，而是 API 从登录 cookie 里识别当前用户后传进来。

export type Todo = {
  id: number;
  text: string;
  completed: boolean;
  createdAt: string;
};

export type DeletedTodo = {
  id: number;
  originalTodoId: number;
  text: string;
  completed: boolean;
  deletedAt: string;
};

export type StatusFilter = "all" | "completed" | "unfinished";
export type DateFilter = "all" | "today" | "last7days" | "last30days";

type TodoRow = {
  id: number;
  text: string;
  completed: boolean;
  created_at: Date;
};

type DeletedTodoRow = {
  id: number;
  original_todo_id: number;
  text: string;
  completed: boolean;
  deleted_at: Date;
};

function toTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    text: row.text,
    completed: row.completed,
    createdAt: row.created_at.toISOString(),
  };
}

function toDeletedTodo(row: DeletedTodoRow): DeletedTodo {
  return {
    id: row.id,
    originalTodoId: row.original_todo_id,
    text: row.text,
    completed: row.completed,
    deletedAt: row.deleted_at.toISOString(),
  };
}

// ensureTables 继续保留这个名字，方便原来的代码理解。
// 注意：建表不在运行时代码里做，而是先在终端执行 sql/init.sql。
// 这里仅保证默认 admin/demo 账号和 demo 新手教程数据存在。
export async function ensureTables() {
  await ensureDefaultUsers();
}

// 查询当前登录用户自己的任务。
// WHERE user_id = $1 是数据隔离的关键：A 用户只能查到 A 用户的数据。
export async function getTodos(userId: number) {
  await ensureTables();

  const result = await pool.query<TodoRow>(
    `
      SELECT id, text, completed, created_at
      FROM todos
      WHERE user_id = $1
      ORDER BY id DESC;
    `,
    [userId],
  );

  return result.rows.map(toTodo);
}

export async function addTodo(userId: number, text: string) {
  const normalizedText = text.trim();

  if (!normalizedText) {
    throw new Error("待办内容不能为空");
  }

  if (normalizedText.length > MAX_TODO_TEXT_LENGTH) {
    throw new Error(`待办内容不能超过 ${MAX_TODO_TEXT_LENGTH} 个字`);
  }

  await ensureTables();

  await pool.query(
    `
      INSERT INTO todos (user_id, text)
      VALUES ($1, $2);
    `,
    [userId, normalizedText],
  );
}

export async function toggleTodo(userId: number, id: number) {
  await ensureTables();

  const result = await pool.query<TodoRow>(
    `
      UPDATE todos
      SET completed = NOT completed
      WHERE id = $1 AND user_id = $2
      RETURNING id, text, completed, created_at;
    `,
    [id, userId],
  );

  return result.rows[0] ? toTodo(result.rows[0]) : null;
}

export async function deleteTodo(userId: number, id: number) {
  await ensureTables();

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const deleteResult = await client.query<TodoRow>(
      `
        DELETE FROM todos
        WHERE id = $1 AND user_id = $2
        RETURNING id, text, completed, created_at;
      `,
      [id, userId],
    );
    const deletedTodo = deleteResult.rows[0];

    if (!deletedTodo) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `
        INSERT INTO deleted_todos (user_id, original_todo_id, text, completed)
        VALUES ($1, $2, $3, $4);
      `,
      [userId, deletedTodo.id, deletedTodo.text, deletedTodo.completed],
    );

    await client.query("COMMIT");
    return toTodo(deletedTodo);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getTodoHistory(
  userId: number,
  query = "",
  status: StatusFilter = "all",
  date: DateFilter = "all",
) {
  await ensureTables();

  const keyword = query.trim();
  const values: (string | number)[] = [userId];
  const conditions: string[] = ["user_id = $1"];

  if (keyword) {
    values.push(`%${keyword}%`);
    conditions.push(`text ILIKE $${values.length}`);
  }

  if (status === "completed") {
    conditions.push("completed = true");
  } else if (status === "unfinished") {
    conditions.push("completed = false");
  }

  if (date === "today") {
    conditions.push("deleted_at >= CURRENT_DATE");
  } else if (date === "last7days") {
    conditions.push("deleted_at >= NOW() - INTERVAL '7 days'");
  } else if (date === "last30days") {
    conditions.push("deleted_at >= NOW() - INTERVAL '30 days'");
  }

  const deletedResult = await pool.query<DeletedTodoRow>(
    `
      SELECT id, original_todo_id, text, completed, deleted_at
      FROM deleted_todos
      WHERE ${conditions.join(" AND ")}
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

export async function deleteHistoryRecord(userId: number, id: number) {
  await ensureTables();

  const result = await pool.query<DeletedTodoRow>(
    `
      DELETE FROM deleted_todos
      WHERE id = $1 AND user_id = $2
      RETURNING id, original_todo_id, text, completed, deleted_at;
    `,
    [id, userId],
  );

  return result.rows[0] ? toDeletedTodo(result.rows[0]) : null;
}

export async function restoreHistoryRecord(userId: number, id: number) {
  await ensureTables();

  const result = await pool.query<TodoRow>(
    `
      INSERT INTO todos (user_id, text, completed)
      SELECT user_id, text, false
      FROM deleted_todos
      WHERE id = $1 AND user_id = $2
      RETURNING id, text, completed, created_at;
    `,
    [id, userId],
  );

  return result.rows[0] ? toTodo(result.rows[0]) : null;
}
