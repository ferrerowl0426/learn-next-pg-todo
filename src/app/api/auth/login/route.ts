import { cookies } from "next/headers";
import { loginUser } from "@/lib/auth-store";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

// POST /api/auth/login
// 登录接口：校验账号密码，成功后把登录 token 写入 httpOnly cookie。
// httpOnly 的意思是：前端 JS 不能直接读取这个 cookie，更安全。
export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "请求内容必须是 JSON" }, { status: 400 });
  }

  const username = body && typeof body === "object" && "username" in body ? body.username : null;
  const password = body && typeof body === "object" && "password" in body ? body.password : null;
  const role = body && typeof body === "object" && "role" in body ? body.role : null;

  if (typeof username !== "string" || typeof password !== "string") {
    return Response.json({ message: "账号和密码必须是文字" }, { status: 400 });
  }

  if (role !== "admin" && role !== "user") {
    return Response.json({ message: "登录类型不正确" }, { status: 400 });
  }

  const result = await loginUser(username, password, role);

  if (!result) {
    return Response.json({ message: "账号、密码或登录类型不正确" }, { status: 401 });
  }

  const cookieStore = await cookies();
  const isHttps = request.headers.get("x-forwarded-proto") === "https" || new URL(request.url).protocol === "https:";

  cookieStore.set(SESSION_COOKIE_NAME, result.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: result.maxAge,
    secure: isHttps,
  });

  return Response.json({ user: result.user });
}
