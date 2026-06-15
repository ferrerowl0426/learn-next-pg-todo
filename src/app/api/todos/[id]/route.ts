import { deleteTodo, getTodos, toggleTodo } from "@/lib/todo-store";

// 这个文件对应接口地址：/api/todos/[id]
//
// [id] 是 Next.js 的动态路由写法。
// 例如：
// - 请求 /api/todos/1，id 就是 "1"。
// - 请求 /api/todos/8，id 就是 "8"。
//
// 这个文件主要负责两件事：
// 1. PATCH：修改某条任务的完成状态。
// 2. DELETE：删除某条任务。
type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

// PATCH /api/todos/:id
// PATCH 通常表示“修改一部分数据”。
// 首页点击复选框时，会请求这个接口。
export async function PATCH(_request: Request, { params }: RouteParams) {
  // params 里保存了地址栏里的动态参数。
  // 例如 /api/todos/3，这里拿到的 id 就是 "3"。
  const { id } = await params;

  // URL 里的 id 是字符串，所以用 Number(id) 转成数字。
  const todo = await toggleTodo(Number(id));

  if (!todo) {
    // 如果数据库里没有这个 id，就返回 404。
    // 404 表示“没有找到这个资源”。
    return Response.json({ message: "没有找到这条待办事项" }, { status: 404 });
  }

  // 修改成功后，重新查询最新任务列表，返回给前端。
  const todos = await getTodos();

  return Response.json({ todos });
}

// DELETE /api/todos/:id
// DELETE 通常表示“删除数据”。
// 首页点击“删除”按钮时，会请求这个接口。
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  // deleteTodo 会做两件事：
  // 1. 从 todos 表删除当前任务。
  // 2. 把删除前的任务保存到 deleted_todos 历史表。
  const deletedTodo = await deleteTodo(Number(id));

  if (!deletedTodo) {
    return Response.json({ message: "没有找到这条待办事项" }, { status: 404 });
  }

  const todos = await getTodos();

  return Response.json({ todos });
}
