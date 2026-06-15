import { deleteHistoryRecord, restoreHistoryRecord } from "@/lib/todo-store";

// 这个文件对应接口地址：/api/history/[id]
//
// [id] 是动态参数。
// 例如：
// - /api/history/3 表示操作 id 为 3 的历史记录。
//
// 这个接口给历史页的两个按钮使用：
// 1. “删除此记录”按钮会调用 DELETE。
// 2. “重新加入待办”按钮会调用 POST。
type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

// DELETE /api/history/:id
// 只删除一条历史记录，不会删除当前待办列表里的任务。
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  // URL 参数拿到的是字符串，所以这里用 Number(id) 转成数字。
  const deletedRecord = await deleteHistoryRecord(Number(id));

  if (!deletedRecord) {
    return Response.json({ message: "没有找到这条历史记录" }, { status: 404 });
  }

  return Response.json({ deletedRecord });
}

// POST /api/history/:id
// 把一条历史记录重新加入当前待办列表。
// 这里用 POST，是因为它会在 todos 表里新增一条任务。
export async function POST(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  const restoredTodo = await restoreHistoryRecord(Number(id));

  if (!restoredTodo) {
    return Response.json({ message: "没有找到这条历史记录" }, { status: 404 });
  }

  return Response.json({ restoredTodo }, { status: 201 });
}
