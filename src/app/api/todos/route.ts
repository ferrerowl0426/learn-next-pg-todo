import { addTodo, getTodos } from "@/lib/todo-store";
import { requireUser, unauthorizedResponse } from "@/lib/auth";

const MAX_TODO_TEXT_LENGTH = 100;

// 这个文件对应接口地址：/api/todos
// 现在它必须先确认用户已登录，再操作这个用户自己的任务。

export async function GET() {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const todos = await getTodos(user.id);

  return Response.json({ todos });
}

export async function POST(request: Request) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "请求内容必须是 JSON" }, { status: 400 });
  }

  const textValue = body && typeof body === "object" && "text" in body ? body.text : null;

  if (typeof textValue !== "string") {
    return Response.json({ message: "待办内容必须是文字" }, { status: 400 });
  }

  const text = textValue.trim();

  if (!text) {
    return Response.json({ message: "待办内容不能为空" }, { status: 400 });
  }

  if (text.length > MAX_TODO_TEXT_LENGTH) {
    return Response.json(
      { message: `待办内容不能超过 ${MAX_TODO_TEXT_LENGTH} 个字` },
      { status: 400 },
    );
  }

  await addTodo(user.id, text);

  const todos = await getTodos(user.id);

  return Response.json({ todos }, { status: 201 });
}
