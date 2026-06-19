"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Todo = {
  id: number;
  text: string;
  completed: boolean;
};

type AuthUser = {
  id: number;
  username: string;
  role: "admin" | "user";
  createdAt: string;
};

type LoginRole = "user" | "admin";

const MAX_TODO_TEXT_LENGTH = 100;

type TodosResponse = {
  todos: Todo[];
};

type ApiErrorResponse = {
  message?: string;
};

function getErrorMessage(data: unknown) {
  if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
    return data.message;
  }

  return "请求失败，请稍后重试。";
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  let data: T | ApiErrorResponse | null = null;

  try {
    data = (await response.json()) as T | ApiErrorResponse;
  } catch {
    if (!response.ok) {
      throw new Error("请求失败，请稍后重试。");
    }
  }

  if (!response.ok) {
    throw new Error(getErrorMessage(data));
  }

  return data as T;
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginRole, setLoginRole] = useState<LoginRole>("user");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  async function loadTodos() {
    const data = await requestJson<TodosResponse>("/api/todos");
    setTodos(data.todos);
  }

  useEffect(() => {
    async function loadInitialData() {
      try {
        const data = await requestJson<{ user: AuthUser | null }>("/api/auth/me");
        setUser(data.user);

        if (data.user?.role === "user") {
          await loadTodos();
        } else if (data.user?.role === "admin") {
          window.location.href = "/admin";
        }
      } catch {
        setError("获取登录状态失败，请确认开发服务器正在运行。");
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      window.location.href = "/admin";
    }
  }, [user]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");

    try {
      const data = await requestJson<{ user: AuthUser }>("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password, role: loginRole }),
      });

      setUsername("");
      setPassword("");

      if (data.user.role === "admin") {
        window.location.href = "/admin";
        return;
      }

      setUser(data.user);
      await loadTodos();
    } catch (error) {
      setError(error instanceof Error ? error.message : "登录失败，请稍后重试。");
    } finally {
      setLoginLoading(false);
    }
  }

  async function logout() {
    await requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTodos([]);
    setError("");
  }

  async function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = inputText.trim();
    if (!text) {
      setError("待办内容不能为空。");
      return;
    }

    if (text.length > MAX_TODO_TEXT_LENGTH) {
      setError(`待办内容不能超过 ${MAX_TODO_TEXT_LENGTH} 个字。`);
      return;
    }

    setError("");

    try {
      const data = await requestJson<TodosResponse>("/api/todos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      setTodos(data.todos);
      setInputText("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "添加任务失败，请稍后重试。");
    }
  }

  async function toggleTodo(id: number) {
    try {
      const data = await requestJson<TodosResponse>(`/api/todos/${id}`, {
        method: "PATCH",
      });

      setTodos(data.todos);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "修改任务失败，请稍后重试。");
    }
  }

  async function deleteTodo(id: number) {
    try {
      const data = await requestJson<TodosResponse>(`/api/todos/${id}`, {
        method: "DELETE",
      });

      setTodos(data.todos);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "删除任务失败，请稍后重试。");
    }
  }

  const completedCount = todos.filter((todo) => todo.completed).length;

  if (loading) {
    return (
      <main className="min-h-screen px-6 py-10">
        <section className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-lg">
          正在加载...
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen px-6 py-10">
        <section className="mx-auto max-w-3xl">
          <div className="rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
              Next.js + PostgreSQL 登录练习
            </p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">登录 To Do List</h1>
            <p className="mt-4 text-slate-300">
              这个版本采用“管理员发放账号密码”的形式。普通用户登录后只能看到自己的任务；管理员登录后可以管理用户账号。
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4">
                <p className="text-sm font-bold text-amber-100">管理员演示账号</p>
                <p className="mt-2 font-mono text-sm text-amber-50">账号：admin</p>
                <p className="mt-1 font-mono text-sm text-amber-50">密码：admin123</p>
              </div>
              <div className="rounded-2xl border border-cyan-300/40 bg-cyan-300/10 p-4">
                <p className="text-sm font-bold text-cyan-100">demo 用户演示账号</p>
                <p className="mt-2 font-mono text-sm text-cyan-50">账号：demo</p>
                <p className="mt-1 font-mono text-sm text-cyan-50">密码：demo123</p>
              </div>
            </div>
          </div>

          <form onSubmit={login} className="mt-6 rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <h2 className="text-2xl font-bold text-slate-900">选择登录类型</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="cursor-pointer rounded-2xl border border-cyan-200 p-4">
                <input
                  type="radio"
                  name="loginRole"
                  checked={loginRole === "user"}
                  onChange={() => setLoginRole("user")}
                  className="mr-2 accent-cyan-600"
                />
                用户登录
                <p className="mt-2 text-sm text-slate-500">进入自己的待办列表。</p>
              </label>
              <label className="cursor-pointer rounded-2xl border border-amber-200 p-4">
                <input
                  type="radio"
                  name="loginRole"
                  checked={loginRole === "admin"}
                  onChange={() => setLoginRole("admin")}
                  className="mr-2 accent-amber-600"
                />
                管理员登录
                <p className="mt-2 text-sm text-slate-500">查看、新建、删除用户账号。</p>
              </label>
            </div>

            <div className="mt-5 grid gap-4">
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">账号</span>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
                  placeholder="例如：admin 或老师发给你的账号"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">密码</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
                  placeholder="输入密码"
                />
              </label>
            </div>

            {error ? <p className="mt-4 rounded-2xl bg-red-50 p-4 text-red-700">{error}</p> : null}

            <button
              type="submit"
              disabled={loginLoading}
              className="mt-5 min-h-12 w-full rounded-2xl bg-cyan-600 px-6 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loginLoading ? "登录中..." : "登录"}
            </button>

            <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
              演示账号：管理员 admin / admin123；普通用户 demo / demo123。管理员新建普通用户后，系统会自动给新用户复制一套新手教程数据。
            </p>
          </form>
        </section>
      </main>
    );
  }

  if (user.role === "admin") {
    return (
      <main className="min-h-screen px-6 py-10">
        <section className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
          正在进入用户管理页面...
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <section className="mx-auto max-w-5xl">
        <div className="mb-8 rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
                Next.js + PostgreSQL 全栈作业展示
              </p>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">数据库版 To Do List</h1>
              <p className="mt-4 max-w-3xl text-slate-300">
                你已经登录为 {user.username}。现在新增、勾选、删除任务都只会影响你自己的数据。
              </p>
            </div>
            <button
              onClick={logout}
              className="w-fit rounded-2xl bg-white/10 px-5 py-3 font-semibold text-cyan-100 transition hover:bg-white/20"
            >
              退出登录
            </button>
          </div>
          <div className="mt-6 rounded-3xl border-2 border-cyan-300 bg-cyan-300 p-1 shadow-2xl shadow-cyan-950/30">
            <div className="flex flex-col gap-4 rounded-[1.3rem] bg-slate-950 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-bold text-cyan-200">历史任务页面</p>
                <p className="mt-1 text-sm text-slate-300">删除任务后，可以查看、恢复或彻底删除自己的历史记录。</p>
              </div>
              <Link
                href="/history"
                className="group inline-flex w-fit items-center gap-3 rounded-2xl bg-white px-7 py-4 text-lg font-extrabold text-slate-950 shadow-lg transition hover:-translate-y-1 hover:bg-cyan-100 hover:shadow-xl"
              >
                <span>进入历史任务页面</span>
                <span className="rounded-full bg-cyan-600 px-3 py-1 text-base text-white transition group-hover:translate-x-1">→</span>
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
                maxLength={MAX_TODO_TEXT_LENGTH}
                className="min-h-12 flex-1 rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
              />
              <button type="submit" className="min-h-12 rounded-2xl bg-cyan-600 px-6 font-semibold text-white transition hover:bg-cyan-700">
                添加任务
              </button>
            </form>
            <p className="mt-2 text-right text-sm text-slate-500">{inputText.length}/{MAX_TODO_TEXT_LENGTH} 字</p>

            <div className="mt-6 space-y-3">
              {error ? (
                <p className="rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>
              ) : todos.length === 0 ? (
                <p className="rounded-2xl bg-slate-100 p-4 text-slate-600">暂时没有任务，先添加一条吧。</p>
              ) : (
                todos.map((todo) => (
                  <article key={todo.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="flex flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo(todo.id)} className="h-5 w-5 accent-cyan-600" />
                      <span className={todo.completed ? "text-slate-400 line-through" : "text-slate-800"}>{todo.text}</span>
                    </label>
                    <button onClick={() => deleteTodo(todo.id)} className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50">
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
                <dd className="text-3xl font-bold text-amber-900">{todos.length - completedCount}</dd>
              </div>
            </dl>

            <div className="mt-6 rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-200">
              <p className="font-semibold text-white">学习重点</p>
              <p className="mt-2">登录后，API 会从 cookie 识别当前用户，再用 user_id 查询数据库，所以用户之间不会互相看到数据。</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
