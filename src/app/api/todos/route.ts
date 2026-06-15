import { addTodo, getTodos } from "@/lib/todo-store";

// 这个文件对应接口地址：/api/todos
//
// 浏览器访问 /api/todos 时，不是打开一个页面，
// 而是让 Next.js 在 Node.js 服务端执行这里的函数。
//
// 这个文件主要负责两件事：
// 1. GET：查询任务列表。
// 2. POST：新增一条任务。

// GET /api/todos
// GET 通常表示“读取数据”。
// 首页第一次打开时，会 fetch("/api/todos")，然后执行这个函数。
export async function GET() {
  // getTodos 会去 PostgreSQL 查询 todos 表。
  const todos = await getTodos();

  // Response.json 会把 JavaScript 对象变成 JSON 返回给浏览器。
  // 浏览器收到的数据类似：{ todos: [...] }
  return Response.json({ todos });
}

// POST /api/todos
// POST 通常表示“新增数据”。
// 首页点击“添加任务”时，会把输入框文字发到这个接口。
export async function POST(request: Request) {
  // request 是浏览器发来的请求。
  // request.json() 可以读取请求 body 里的 JSON 数据。
  const body = await request.json();

  // body.text 是前端传来的任务内容。
  // String(...) 是为了保证它一定被当成字符串处理。
  // trim() 会去掉前后空格。
  const text = String(body.text ?? "").trim();

  if (!text) {
    // 如果任务内容为空，就返回 400。
    // 400 表示“客户端传来的数据有问题”。
    return Response.json({ message: "待办内容不能为空" }, { status: 400 });
  }

  // 把新任务写入 PostgreSQL。
  await addTodo(text);

  // 新增后再查一次最新列表，返回给前端刷新页面。
  const todos = await getTodos();

  return Response.json({ todos }, { status: 201 });
}
