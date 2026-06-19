import { forbiddenResponse, requireAdmin, unauthorizedResponse } from "@/lib/auth";
import { createUser, getAllUsers, readRequiredString, UserRole } from "@/lib/auth-store";

// GET /api/admin/users
// 管理员查看所有账号。
export async function GET() {
  const admin = await requireAdmin();

  if (!admin) {
    return unauthorizedResponse();
  }

  const users = await getAllUsers();

  return Response.json({ users });
}

// POST /api/admin/users
// 管理员新建一个账号。普通用户不能调用这个接口。
export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return forbiddenResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "请求内容必须是 JSON" }, { status: 400 });
  }

  try {
    const username = readRequiredString(body, "username", "账号");
    const password = readRequiredString(body, "password", "密码");
    const roleText = readRequiredString(body, "role", "角色");

    if (roleText !== "admin" && roleText !== "user") {
      return Response.json({ message: "角色只能是 admin 或 user" }, { status: 400 });
    }

    const role: UserRole = roleText;
    const user = await createUser(username, password, role);
    const users = await getAllUsers();

    return Response.json({ user, users }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "创建用户失败";
    return Response.json({ message }, { status: 400 });
  }
}
