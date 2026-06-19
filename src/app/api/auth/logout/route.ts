import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { logoutSession } from "@/lib/auth-store";

// POST /api/auth/logout
// 退出登录：删除数据库里的 session，也删除浏览器 cookie。
export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await logoutSession(token);
  }

  cookieStore.delete(SESSION_COOKIE_NAME);

  return Response.json({ ok: true });
}
