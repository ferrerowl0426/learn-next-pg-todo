import { deleteTodo, getTodos, toggleTodo } from "@/lib/todo-store";
import { requireUser, unauthorizedResponse } from "@/lib/auth";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(_request: Request, { params }: RouteParams) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const todo = await toggleTodo(user.id, Number(id));

  if (!todo) {
    return Response.json({ message: "没有找到这条待办事项" }, { status: 404 });
  }

  const todos = await getTodos(user.id);

  return Response.json({ todos });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const deletedTodo = await deleteTodo(user.id, Number(id));

  if (!deletedTodo) {
    return Response.json({ message: "没有找到这条待办事项" }, { status: 404 });
  }

  const todos = await getTodos(user.id);

  return Response.json({ todos });
}
