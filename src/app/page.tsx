"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

// 这个文件是首页。
// 因为这里要用 useState、useEffect、点击事件、表单提交等浏览器交互能力，
// 所以文件顶部必须写 "use client"，表示这是一个“客户端组件”。

// Todo 用来描述“一条待办事项长什么样”。
// 以后你看到 Todo[]，就可以理解成“很多条待办事项组成的数组”。
type Todo = {
  // id 是数据库给每条任务分配的唯一编号。
  id: number;
  // text 是任务内容，例如“学习 PostgreSQL”。
  text: string;
  // completed 表示任务是否完成：true 是已完成，false 是未完成。
  completed: boolean;
};

export default function Home() {
  // todos 保存当前页面要显示的任务列表。
  // setTodos 用来更新任务列表；更新后，页面会自动重新渲染。
  const [todos, setTodos] = useState<Todo[]>([]);

  // inputText 保存输入框里的文字。
  // 用户每输入一个字，onChange 都会调用 setInputText 更新这里的值。
  const [inputText, setInputText] = useState("");

  // loading 表示“是否正在加载数据”。
  // 页面刚打开时还没拿到数据库数据，所以初始值是 true。
  const [loading, setLoading] = useState(true);

  // error 用来保存错误提示。
  // 如果请求后端失败，就把错误文字放进这里，然后显示到页面上。
  const [error, setError] = useState("");

  // useEffect 可以理解成“页面加载完成后自动做一件事”。
  // 这里做的事是：页面第一次打开时，去请求 /api/todos，拿到数据库里的任务列表。
  useEffect(() => {
    async function loadTodos() {
      try {
        // fetch 是浏览器提供的发请求方法。
        // /api/todos 会交给 Next.js 后端 route.ts 处理，后端再去查 PostgreSQL。
        const response = await fetch("/api/todos");
        const data = await response.json();

        // 后端返回的数据格式是 { todos: [...] }。
        // 这里把 data.todos 放进 React 状态，页面就会显示这些任务。
        setTodos(data.todos);
      } catch {
        // 如果服务器没启动、数据库连不上、接口报错，就会走到这里。
        setError("获取待办事项失败，请确认开发服务器正在运行。");
      } finally {
        // 不管成功还是失败，请求结束后都不再显示“正在加载”。
        setLoading(false);
      }
    }

    loadTodos();
  }, []);

  // addTodo 会在用户提交表单时执行。
  // 它负责把输入框里的新任务发送给后端，让后端写入 PostgreSQL。
  async function addTodo(event: FormEvent<HTMLFormElement>) {
    // 阻止浏览器默认刷新页面。
    // 如果不写这行，提交表单时页面会刷新，React 状态会丢失。
    event.preventDefault();

    // trim 会去掉前后空格，避免用户只输入空格也能添加任务。
    const text = inputText.trim();
    if (!text) return;

    // POST 表示“新增数据”。
    // body 里放的是要新增的任务内容。
    const response = await fetch("/api/todos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });
    const data = await response.json();

    // 后端新增成功后，会返回最新任务列表。
    // 前端直接用最新列表刷新页面。
    setTodos(data.todos);

    // 添加成功后清空输入框。
    setInputText("");
  }

  // toggleTodo 会在用户点击复选框时执行。
  // 它把任务 id 发给后端，让后端把 completed 在 true/false 之间切换。
  async function toggleTodo(id: number) {
    // PATCH 通常表示“修改一部分数据”。
    // 这里修改的是某条任务的 completed 状态。
    const response = await fetch(`/api/todos/${id}`, {
      method: "PATCH",
    });
    const data = await response.json();

    setTodos(data.todos);
  }

  // deleteTodo 会在用户点击“删除”按钮时执行。
  // 后端会先把被删除任务写入历史表，再从当前任务表删除。
  async function deleteTodo(id: number) {
    // DELETE 表示“删除数据”。
    const response = await fetch(`/api/todos/${id}`, {
      method: "DELETE",
    });
    const data = await response.json();

    setTodos(data.todos);
  }

  // filter 会筛选数组。
  // 这里筛选出 completed 为 true 的任务，再用 length 得到已完成数量。
  const completedCount = todos.filter((todo) => todo.completed).length;

  return (
    <main className="min-h-screen px-6 py-10">
      <section className="mx-auto max-w-5xl">
        <div className="mb-8 rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
            Next.js + PostgreSQL 全栈作业展示
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            数据库版 To Do List
          </h1>
          <p className="mt-4 max-w-3xl text-slate-300">
            这个项目已经接入 PostgreSQL 数据库，新增、勾选、删除任务都会保存下来；刷新页面或换一台电脑访问，数据仍然存在。
          </p>
          <p className="mt-3 max-w-3xl rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm leading-6 text-amber-100">
            目前还没有学习登录功能，所以所有访问这个页面的人都会操作同一份数据库数据，别人的新增、修改和删除也会被保存。
          </p>
          <div className="mt-6 rounded-3xl border-2 border-cyan-300 bg-cyan-300 p-1 shadow-2xl shadow-cyan-950/30">
            <div className="flex flex-col gap-4 rounded-[1.3rem] bg-slate-950 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-bold text-cyan-200">这里还有第二个页面</p>
                <p className="mt-1 text-sm text-slate-300">
                  删除任务后，可以进入历史任务页面查看、恢复或彻底删除历史记录。
                </p>
              </div>
              <Link
                href="/history"
                aria-label="点击跳转到历史任务页面"
                className="group inline-flex w-fit items-center gap-3 rounded-2xl bg-white px-7 py-4 text-lg font-extrabold text-slate-950 shadow-lg transition hover:-translate-y-1 hover:bg-cyan-100 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-cyan-200"
              >
                <span>进入历史任务页面</span>
                <span className="rounded-full bg-cyan-600 px-3 py-1 text-base text-white transition group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <form onSubmit={addTodo} className="flex flex-col gap-3 sm:flex-row">
              <input
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                placeholder="输入一个待办事项，例如：学习 API 路由"
                className="min-h-12 flex-1 rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
              />
              <button
                type="submit"
                className="min-h-12 rounded-2xl bg-cyan-600 px-6 font-semibold text-white transition hover:bg-cyan-700"
              >
                添加任务
              </button>
            </form>

            <div className="mt-6 space-y-3">
              {loading ? (
                <p className="rounded-2xl bg-slate-100 p-4 text-slate-600">正在加载...</p>
              ) : error ? (
                <p className="rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>
              ) : todos.length === 0 ? (
                <p className="rounded-2xl bg-slate-100 p-4 text-slate-600">
                  暂时没有任务，先添加一条吧。
                </p>
              ) : (
                todos.map((todo) => (
                  <article
                    key={todo.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={todo.completed}
                        onChange={() => toggleTodo(todo.id)}
                        className="h-5 w-5 accent-cyan-600"
                      />
                      <span
                        className={
                          todo.completed
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }
                      >
                        {todo.text}
                      </span>
                    </label>
                    <button
                      onClick={() => deleteTodo(todo.id)}
                      className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      删除
                    </button>
                  </article>
                ))
              )}
            </div>
          </div>

          <aside className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <h2 className="text-xl font-bold text-slate-900">当前数据状态</h2>
            <dl className="mt-5 space-y-4">
              <div className="rounded-2xl bg-cyan-50 p-4">
                <dt className="text-sm text-cyan-700">总任务</dt>
                <dd className="text-3xl font-bold text-cyan-900">{todos.length}</dd>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-4">
                <dt className="text-sm text-emerald-700">已完成</dt>
                <dd className="text-3xl font-bold text-emerald-900">{completedCount}</dd>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <dt className="text-sm text-amber-700">未完成</dt>
                <dd className="text-3xl font-bold text-amber-900">
                  {todos.length - completedCount}
                </dd>
              </div>
            </dl>

            <div className="mt-6 rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-200">
              <p className="font-semibold text-white">学习重点</p>
              <p className="mt-2">
                前端只负责展示和发请求；真正的数据新增、修改、删除都发生在服务端 API 中。
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
