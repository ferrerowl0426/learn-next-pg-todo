import { cookies } from "next/headers";
import { AuthUser, getUserBySessionToken } from "@/lib/auth-store";

// 这个文件负责“从 cookie 里识别当前登录用户”。
// 重点：前端不能自己传 user_id，因为用户可以伪造。
// 正确做法是：后端从 httpOnly cookie 里读取登录 token，再去数据库查出当前用户。

export const SESSION_COOKIE_NAME = "todo_session";

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return getUserBySessionToken(token);
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return null;
  }

  return user;
}

export function unauthorizedResponse() {
  return Response.json({ message: "请先登录" }, { status: 401 });
}

export function forbiddenResponse() {
  return Response.json({ message: "只有管理员可以操作" }, { status: 403 });
}
