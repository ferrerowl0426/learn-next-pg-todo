import { randomBytes, pbkdf2Sync, timingSafeEqual, createHash } from "node:crypto";
import { pool } from "@/lib/db";

// 这个文件负责“用户、密码、登录会话”的数据库操作。
// 教学说明：
// - password_hash 是真正用于登录校验的密码哈希。
// - issued_password 是管理员发放给用户的明文密码，方便教学项目查看和重发。
// - 真实生产项目一般不保存明文密码，而是提供“重置密码”功能。

export type UserRole = "admin" | "user";

export type AuthUser = {
  id: number;
  username: string;
  role: UserRole;
  createdAt: string;
};

export type AdminUser = AuthUser & {
  issuedPassword: string | null;
};

type UserRow = {
  id: number;
  username: string;
  password_hash: string;
  issued_password: string | null;
  role: UserRole;
  created_at: Date;
};

type SessionRow = {
  id: number;
  user_id: number;
  username: string;
  role: UserRole;
  created_at: Date;
};

const SESSION_DAYS = 7;
const MAX_USERNAME_LENGTH = 30;
const MAX_PASSWORD_LENGTH = 72;

function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    createdAt: row.created_at.toISOString(),
  };
}

function toAdminUser(row: UserRow): AdminUser {
  return {
    ...toAuthUser(row),
    issuedPassword: row.issued_password,
  };
}

function toAuthUserFromSession(row: SessionRow): AuthUser {
  return {
    id: row.user_id,
    username: row.username,
    role: row.role,
    createdAt: row.created_at.toISOString(),
  };
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");

  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, passwordHash: string) {
  const [salt, storedHash] = passwordHash.split(":");

  if (!salt || !storedHash) {
    return false;
  }

  const hash = pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  const storedBuffer = Buffer.from(storedHash, "hex");
  const hashBuffer = Buffer.from(hash, "hex");

  if (storedBuffer.length !== hashBuffer.length) {
    return false;
  }

  return timingSafeEqual(storedBuffer, hashBuffer);
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createSessionToken() {
  return randomBytes(32).toString("hex");
}

function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

function assertPlainObject(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("请求内容必须是对象，不能是 null、0 或数组");
  }
}

export function readRequiredString(body: unknown, fieldName: string, label: string) {
  assertPlainObject(body);

  const value = fieldName in body ? body[fieldName] : null;

  if (typeof value !== "string") {
    throw new Error(`${label}必须是文字，不能是 null、0、true 或 false`);
  }

  const text = value.trim();

  if (!text) {
    throw new Error(`${label}不能为空`);
  }

  if (text === "0") {
    throw new Error(`${label}不能只写 0`);
  }

  if (text.toLowerCase() === "null") {
    throw new Error(`${label}不能写 null`);
  }

  if (/return\s*0/i.test(text)) {
    throw new Error(`${label}不能包含 return0 或 return 0 这类特殊内容`);
  }

  return text;
}

export function readOptionalString(body: unknown, fieldName: string, label: string) {
  assertPlainObject(body);

  const value = fieldName in body ? body[fieldName] : undefined;

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new Error(`${label}必须是文字，不能是 0、true 或 false`);
  }

  const text = value.trim();

  if (!text) {
    return undefined;
  }

  if (text === "0") {
    throw new Error(`${label}不能只写 0`);
  }

  if (text.toLowerCase() === "null") {
    throw new Error(`${label}不能写 null`);
  }

  if (/return\s*0/i.test(text)) {
    throw new Error(`${label}不能包含 return0 或 return 0 这类特殊内容`);
  }

  return text;
}

function validateUsername(username: string) {
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername) {
    throw new Error("账号不能为空");
  }

  if (normalizedUsername.length > MAX_USERNAME_LENGTH) {
    throw new Error(`账号不能超过 ${MAX_USERNAME_LENGTH} 个字符`);
  }

  if (normalizedUsername === "0" || normalizedUsername === "null") {
    throw new Error("账号不能是 0 或 null");
  }

  if (/return\s*0/i.test(normalizedUsername)) {
    throw new Error("账号不能包含 return0 或 return 0");
  }

  if (!/^[a-z0-9_-]+$/.test(normalizedUsername)) {
    throw new Error("账号只能使用小写字母、数字、下划线和短横线");
  }

  return normalizedUsername;
}

function validatePassword(password: string) {
  if (!password) {
    throw new Error("密码不能为空");
  }

  if (password.length < 6) {
    throw new Error("密码至少 6 个字符");
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`密码不能超过 ${MAX_PASSWORD_LENGTH} 个字符`);
  }

  if (password === "0" || password.toLowerCase() === "null") {
    throw new Error("密码不能是 0 或 null");
  }

  if (/return\s*0/i.test(password)) {
    throw new Error("密码不能包含 return0 或 return 0");
  }
}

// 这组数据就是每个新用户第一次登录后看到的新手教程。
// 管理员创建普通用户时，会自动复制一份到这个用户自己的 user_id 下。
const sampleTodos = [
  {
    text: "欢迎使用 To Do List：你可以在输入框添加一条新的任务",
    completed: false,
    createdAgo: "5 minutes",
  },
  {
    text: "试着勾选左侧复选框：它会把任务切换为已完成或未完成",
    completed: false,
    createdAgo: "4 minutes",
  },
  {
    text: "这条任务已经完成：你可以取消勾选，看看状态如何变化",
    completed: true,
    createdAgo: "3 minutes",
  },
  {
    text: "点击右侧删除按钮：删除后可以在历史任务页面查看记录",
    completed: false,
    createdAgo: "2 minutes",
  },
];

const sampleDeletedTodos = [
  {
    originalTodoId: 101,
    text: "演示：这是一条完成后被删除的历史记录",
    completed: true,
    deletedAgo: "4 days",
  },
  {
    originalTodoId: 102,
    text: "演示：这是一条未完成就被删除的历史记录",
    completed: false,
    deletedAgo: "3 days",
  },
  {
    originalTodoId: 103,
    text: "搜索演示：在搜索框输入“搜索”可以找到这条记录",
    completed: false,
    deletedAgo: "2 days",
  },
  {
    originalTodoId: 104,
    text: "恢复演示：点击“重新加入待办”会把这条历史任务复制回首页",
    completed: true,
    deletedAgo: "1 day",
  },
  {
    originalTodoId: 105,
    text: "删除演示：点击“删除此记录”只会清除这条历史，不影响当前待办",
    completed: false,
    deletedAgo: "12 hours",
  },
];

async function createSampleDataForUser(userId: number) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const todo of sampleTodos) {
      await client.query(
        `
          INSERT INTO todos (user_id, text, completed, created_at)
          VALUES ($1, $2, $3, NOW() - ($4)::INTERVAL);
        `,
        [userId, todo.text, todo.completed, todo.createdAgo],
      );
    }

    for (const todo of sampleDeletedTodos) {
      await client.query(
        `
          INSERT INTO deleted_todos (user_id, original_todo_id, text, completed, deleted_at)
          VALUES ($1, $2, $3, $4, NOW() - ($5)::INTERVAL);
        `,
        [userId, todo.originalTodoId, todo.text, todo.completed, todo.deletedAgo],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function ensureSampleDataForUser(userId: number) {
  const existingTodos = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM todos WHERE user_id = $1;",
    [userId],
  );

  const existingDeletedTodos = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM deleted_todos WHERE user_id = $1;",
    [userId],
  );

  if (Number(existingTodos.rows[0].count) === 0 && Number(existingDeletedTodos.rows[0].count) === 0) {
    await createSampleDataForUser(userId);
  }
}

export async function ensureDefaultUsers() {
  const adminUsername = normalizeUsername(process.env.ADMIN_USERNAME ?? "admin");
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";
  const demoUsername = "demo";
  const demoPassword = "demo123";

  const adminResult = await pool.query<{ id: number }>(
    "SELECT id FROM users WHERE username = $1;",
    [adminUsername],
  );

  if (!adminResult.rows[0]) {
    await pool.query(
      `
        INSERT INTO users (username, password_hash, issued_password, role)
        VALUES ($1, $2, $3, 'admin');
      `,
      [adminUsername, hashPassword(adminPassword), adminPassword],
    );
  }

  const demoResult = await pool.query<{ id: number }>(
    "SELECT id FROM users WHERE username = $1;",
    [demoUsername],
  );

  let demoId = demoResult.rows[0]?.id;

  if (!demoId) {
    const createdDemo = await pool.query<{ id: number }>(
      `
        INSERT INTO users (username, password_hash, issued_password, role)
        VALUES ($1, $2, $3, 'user')
        RETURNING id;
      `,
      [demoUsername, hashPassword(demoPassword), demoPassword],
    );

    demoId = createdDemo.rows[0].id;
  }

  await ensureSampleDataForUser(demoId);
}

export async function getAllUsers() {
  await ensureDefaultUsers();

  const result = await pool.query<UserRow>(`
    SELECT id, username, password_hash, issued_password, role, created_at
    FROM users
    ORDER BY id ASC;
  `);

  return result.rows.map(toAdminUser);
}

export async function createUser(username: string, password: string, role: UserRole = "user") {
  await ensureDefaultUsers();

  const normalizedUsername = validateUsername(username);
  validatePassword(password);

  if (role !== "admin" && role !== "user") {
    throw new Error("角色不正确");
  }

  const result = await pool.query<UserRow>(
    `
      INSERT INTO users (username, password_hash, issued_password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, username, password_hash, issued_password, role, created_at;
    `,
    [normalizedUsername, hashPassword(password), password, role],
  );

  const user = toAdminUser(result.rows[0]);

  if (role === "user") {
    await createSampleDataForUser(user.id);
  }

  return user;
}

export async function updateUser(id: number, username: string, password: string, role: UserRole) {
  await ensureDefaultUsers();

  const normalizedUsername = validateUsername(username);
  validatePassword(password);

  if (role !== "admin" && role !== "user") {
    throw new Error("角色不正确");
  }

  const target = await pool.query<UserRow>(
    "SELECT id, username, password_hash, issued_password, role, created_at FROM users WHERE id = $1;",
    [id],
  );

  const user = target.rows[0];

  if (!user) {
    return null;
  }

  if (user.role === "admin" && role !== "admin") {
    const adminCount = await pool.query<{ count: string }>(
      "SELECT COUNT(*) FROM users WHERE role = 'admin';",
    );

    if (Number(adminCount.rows[0].count) <= 1) {
      throw new Error("至少需要保留一个管理员");
    }
  }

  const result = await pool.query<UserRow>(
    `
      UPDATE users
      SET username = $1,
          password_hash = $2,
          issued_password = $3,
          role = $4
      WHERE id = $5
      RETURNING id, username, password_hash, issued_password, role, created_at;
    `,
    [normalizedUsername, hashPassword(password), password, role, id],
  );

  return result.rows[0] ? toAdminUser(result.rows[0]) : null;
}

export async function deleteUser(id: number) {
  await ensureDefaultUsers();

  const adminCount = await pool.query<{ count: string }>(
    "SELECT COUNT(*) FROM users WHERE role = 'admin';",
  );

  const target = await pool.query<UserRow>(
    "SELECT id, username, password_hash, issued_password, role, created_at FROM users WHERE id = $1;",
    [id],
  );

  const user = target.rows[0];

  if (!user) {
    return null;
  }

  if (user.role === "admin" && Number(adminCount.rows[0].count) <= 1) {
    throw new Error("不能删除最后一个管理员");
  }

  await pool.query("DELETE FROM users WHERE id = $1;", [id]);

  return toAdminUser(user);
}

export async function loginUser(username: string, password: string, expectedRole: UserRole) {
  await ensureDefaultUsers();

  const normalizedUsername = validateUsername(username);
  validatePassword(password);

  const result = await pool.query<UserRow>(
    `
      SELECT id, username, password_hash, issued_password, role, created_at
      FROM users
      WHERE username = $1;
    `,
    [normalizedUsername],
  );

  const user = result.rows[0];

  if (!user || user.role !== expectedRole || !verifyPassword(password, user.password_hash)) {
    return null;
  }

  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);

  await pool.query(
    `
      INSERT INTO sessions (token_hash, user_id, expires_at)
      VALUES ($1, $2, NOW() + ($3 || ' days')::INTERVAL);
    `,
    [tokenHash, user.id, SESSION_DAYS],
  );

  return {
    user: toAuthUser(user),
    token,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export async function getUserBySessionToken(token: string) {
  await ensureDefaultUsers();

  const result = await pool.query<SessionRow>(
    `
      SELECT sessions.id, sessions.user_id, users.username, users.role, users.created_at
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = $1
        AND sessions.expires_at > NOW();
    `,
    [hashSessionToken(token)],
  );

  return result.rows[0] ? toAuthUserFromSession(result.rows[0]) : null;
}

export async function logoutSession(token: string) {
  await ensureDefaultUsers();

  await pool.query("DELETE FROM sessions WHERE token_hash = $1;", [hashSessionToken(token)]);
}
