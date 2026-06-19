import { getCurrentUser } from "@/lib/auth";

// GET /api/auth/me
// 前端用这个接口确认“当前浏览器是否已经登录”。
export async function GET() {
  const user = await getCurrentUser();

  return Response.json({ user });
}
