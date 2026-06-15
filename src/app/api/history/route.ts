import { getTodoHistory, SearchField } from "@/lib/todo-store";

// 这个文件对应接口地址：/api/history
//
// 历史页面 /history 打开时，会请求这个接口。
// 这个接口会去 PostgreSQL 的 deleted_todos 表里读取删除记录，
// 然后返回历史统计数据给前端页面。

// 允许前端传入的搜索字段。
// 写成数组是为了做校验，避免用户随便传一个奇怪字段影响后端逻辑。
const searchFields: SearchField[] = ["all", "text", "status", "deletedAt"];

// GET /api/history
// GET 表示“读取数据”。
//
// 这个接口现在支持搜索：
// /api/history?query=学习&field=text
// query 是搜索关键词，field 是按哪个字段搜索。
export async function GET(request: Request) {
  // request.url 是当前请求完整地址。
  // new URL(...) 可以帮我们读取 ?query=xxx&field=xxx 这种查询参数。
  const url = new URL(request.url);
  const query = url.searchParams.get("query") ?? "";
  const fieldFromUrl = url.searchParams.get("field") ?? "all";

  // 如果前端传来的 field 不在允许列表里，就默认用 all。
  const field: SearchField = searchFields.includes(fieldFromUrl as SearchField)
    ? (fieldFromUrl as SearchField)
    : "all";

  // getTodoHistory 会准备好历史页需要的所有数据：
  // - 完成后删除的数量
  // - 未完成就删除的数量
  // - 未完成就删除的任务列表
  // - 全部删除记录
  // 如果传了 query 和 field，它会只返回匹配搜索条件的记录。
  const history = await getTodoHistory(query, field);

  return Response.json(history);
}
