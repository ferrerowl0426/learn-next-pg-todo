import { forbiddenResponse, requireAdmin } from "@/lib/auth";
import { deleteUser, getAllUsers, readRequiredString, updateUser, UserRole } from "@/lib/auth-store";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

function parseUserId(id: string) {
  const userId = Number(id);

  if (!Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  return userId;
}

// PATCH /api/admin/users/:id
// 管理员编辑账号、密码和角色。
export async function PATCH(request: Request, { params }: RouteParams) {
  const admin = await requireAdmin();

  if (!admin) {
    return forbiddenResponse();
  }

  const { id } = await params;
  const userId = parseUserId(id);

  if (!userId) {
    return Response.json({ message: "用户 id 不正确" }, { status: 400 });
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

    if (admin.id === userId && roleText !== "admin") {
      return Response.json(
        { message: "不能把当前登录的自己改成普通用户，系统至少需要一个管理员" },
        { status: 400 },
      );
    }

    const role: UserRole = roleText;
    const updatedUser = await updateUser(userId, username, password, role);

    if (!updatedUser) {
      return Response.json({ message: "没有找到这个用户" }, { status: 404 });
    }

    const users = await getAllUsers();

    return Response.json({ updatedUser, users });
  } catch (error) {
    const message = error instanceof Error ? error.message : "编辑用户失败";
    return Response.json({ message }, { status: 400 });
  }
}

// DELETE /api/admin/users/:id
// 管理员删除账号。
// users 表设置了 ON DELETE CASCADE，所以删除用户时，这个用户的任务和 session 也会一起删除。
export async function DELETE(_request: Request, { params }: RouteParams) {
  const admin = await requireAdmin();

  if (!admin) {
    return forbiddenResponse();
  }

  const { id } = await params;
  const userId = parseUserId(id);

  if (!userId) {
    return Response.json({ message: "用户 id 不正确" }, { status: 400 });
  }

  if (admin.id === userId) {
    return Response.json({ message: "不能删除当前登录的自己" }, { status: 400 });
  }

  try {
    const deletedUser = await deleteUser(userId);

    if (!deletedUser) {
      return Response.json({ message: "没有找到这个用户" }, { status: 404 });
    }

    const users = await getAllUsers();

    return Response.json({ deletedUser, users });
  } catch (error) {
    const message = error instanceof Error ? error.message : "删除用户失败";
    return Response.json({ message }, { status: 400 });
  }
}
