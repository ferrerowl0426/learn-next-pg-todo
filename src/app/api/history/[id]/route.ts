import { deleteHistoryRecord, restoreHistoryRecord } from "@/lib/todo-store";
import { requireUser, unauthorizedResponse } from "@/lib/auth";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function DELETE(_request: Request, { params }: RouteParams) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const deletedRecord = await deleteHistoryRecord(user.id, Number(id));

  if (!deletedRecord) {
    return Response.json({ message: "没有找到这条历史记录" }, { status: 404 });
  }

  return Response.json({ deletedRecord });
}

export async function POST(_request: Request, { params }: RouteParams) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const restoredTodo = await restoreHistoryRecord(user.id, Number(id));

  if (!restoredTodo) {
    return Response.json({ message: "没有找到这条历史记录" }, { status: 404 });
  }

  return Response.json({ restoredTodo }, { status: 201 });
}
