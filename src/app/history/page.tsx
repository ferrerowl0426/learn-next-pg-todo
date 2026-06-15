"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

// 这个文件是 /history 历史任务页面。
// 它会向后端请求删除历史，然后显示统计数字和删除记录。
// 现在还增加了三个新功能：
// 1. 按字段搜索历史任务。
// 2. 删除某一条历史记录。
// 3. 把某一条历史记录重新加入待办列表。

// DeletedTodo 表示“已经被删除的一条任务”。
// 它和普通 Todo 的区别是：多了 deletedAt，表示删除时间。
type DeletedTodo = {
  id: number;
  text: string;
  completed: boolean;
  deletedAt: string;
};

// TodoHistory 表示历史接口 /api/history 返回的数据结构。
// 前端知道这个结构后，TypeScript 就能帮我们检查字段有没有写错。
type TodoHistory = {
  // 删除前已经完成的任务数量。
  completedDeletedCount: number;
  // 还没完成就被删除的任务数量。
  unfinishedDeletedCount: number;
  // 还没完成就被删除的任务列表。
  unfinishedDeletedTodos: DeletedTodo[];
  // 所有删除记录，包括完成后删除和未完成就删除。
  deletedTodos: DeletedTodo[];
};

// SearchField 表示搜索字段。
// all：所有字段都查。
// text：只查任务内容。
// status：只查状态，例如“已完成”“未完成”。
// deletedAt：只查删除时间。
type SearchField = "all" | "text" | "status" | "deletedAt";

const searchFieldOptions: { label: string; value: SearchField }[] = [
  { label: "全部字段", value: "all" },
  { label: "任务内容", value: "text" },
  { label: "删除前状态", value: "status" },
  { label: "删除时间", value: "deletedAt" },
];

export default function HistoryPage() {
  // history 保存后端返回的历史统计数据。
  // 初始值是 null，表示“还没有请求到数据”。
  const [history, setHistory] = useState<TodoHistory | null>(null);

  // loading 控制页面是否显示“正在加载...”。
  const [loading, setLoading] = useState(true);

  // actionLoadingId 保存正在操作的历史记录 id。
  // 例如用户点击某条记录的“删除此记录”，按钮会短暂显示处理中。
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // error 保存错误提示，比如服务器没有启动时会显示。
  const [error, setError] = useState("");

  // message 保存成功提示，例如“已重新加入待办列表”。
  const [message, setMessage] = useState("");

  // searchText 是搜索框里的文字。
  const [searchText, setSearchText] = useState("");

  // searchField 是当前选择的搜索字段。
  const [searchField, setSearchField] = useState<SearchField>("all");

  // loadHistory 负责请求历史数据。
  // 它既可以加载全部历史，也可以带搜索条件加载部分历史。
  async function loadHistory(query = searchText, field = searchField) {
    setLoading(true);
    setError("");

    try {
      // URLSearchParams 可以帮我们拼接查询参数。
      // 例如 query=学习&field=text 会变成 /api/history?query=学习&field=text。
      const params = new URLSearchParams();

      if (query.trim()) {
        params.set("query", query.trim());
      }
      params.set("field", field);

      const url = `/api/history?${params.toString()}`;

      // 请求后端历史接口。
      // 后端接口会去 PostgreSQL 的 deleted_todos 表里查询数据。
      const response = await fetch(url);
      const data = await response.json();

      // 把历史数据保存到 React 状态里，页面会自动显示统计和列表。
      setHistory(data);
    } catch {
      setError("获取历史任务失败，请确认开发服务器正在运行。");
    } finally {
      setLoading(false);
    }
  }

  // 页面第一次打开时自动加载全部历史数据。
  useEffect(() => {
    async function loadInitialHistory() {
      try {
        // 初始 loading 已经是 true，所以这里不需要再 setLoading(true)。
        // 这样也能避免 React lint 提醒“不要在 effect 里同步 setState”。
        const response = await fetch("/api/history?field=all");
        const data = await response.json();

        setHistory(data);
      } catch {
        setError("获取历史任务失败，请确认开发服务器正在运行。");
      } finally {
        setLoading(false);
      }
    }

    loadInitialHistory();
  }, []);

  // handleSearch 会在搜索表单提交时执行。
  // 它不会刷新页面，只会重新请求 /api/history。
  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    await loadHistory(searchText, searchField);
  }

  // clearSearch 负责清空搜索条件，并重新加载全部历史。
  async function clearSearch() {
    setSearchText("");
    setSearchField("all");
    setMessage("");
    await loadHistory("", "all");
  }

  // deleteRecord 负责删除一条历史记录。
  // 它调用的是 DELETE /api/history/:id。
  async function deleteRecord(id: number) {
    setActionLoadingId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/history/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setError("删除历史记录失败，请稍后重试。");
        return;
      }

      setMessage("已删除这条历史记录。");
      await loadHistory();
    } finally {
      setActionLoadingId(null);
    }
  }

  // restoreRecord 负责把历史任务重新加入待办列表。
  // 它调用的是 POST /api/history/:id。
  // 后端会在 todos 表里新增一条未完成任务。
  async function restoreRecord(id: number) {
    setActionLoadingId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/history/${id}`, {
        method: "POST",
      });

      if (!response.ok) {
        setError("重新加入待办列表失败，请稍后重试。");
        return;
      }

      setMessage("已重新加入待办列表。你可以回到主页查看。");
      await loadHistory();
    } finally {
      setActionLoadingId(null);
    }
  }

  // renderHistoryActions 是一个小的页面片段函数。
  // 因为“删除此记录”和“重新加入待办”这两个按钮要在多个列表里复用，
  // 所以单独写成函数，避免重复写两遍按钮代码。
  function renderHistoryActions(todo: DeletedTodo) {
    const isLoading = actionLoadingId === todo.id;

    return (
      <div className="flex w-full flex-col gap-3 sm:w-52 sm:shrink-0">
        <button
          onClick={() => restoreRecord(todo.id)}
          disabled={isLoading}
          className="min-h-12 w-full rounded-xl bg-cyan-600 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "处理中..." : "重新加入待办"}
        </button>
        <button
          onClick={() => deleteRecord(todo.id)}
          disabled={isLoading}
          className="min-h-12 w-full rounded-xl border border-red-200 px-4 py-2 text-center text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "处理中..." : "删除此记录"}
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <section className="mx-auto max-w-5xl">
        <div className="mb-8 rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl">
          <Link
            href="/"
            className="mb-6 inline-flex rounded-2xl bg-white/10 px-4 py-2 font-semibold text-cyan-100 transition hover:bg-white/20"
          >
            返回主页
          </Link>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
            删除历史统计
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">历史任务</h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            这里展示所有曾经布置过、后来被删除的任务。你可以搜索历史、删除某条历史记录，也可以把历史任务重新加入待办列表。
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mb-6 rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200"
        >
          <h2 className="text-xl font-bold text-slate-900">搜索历史任务</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            可以按任务内容、删除前状态、删除时间查找历史记录。例如输入“学习”、输入“未完成”，或者输入年份“2026”。
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-[0.7fr_1fr_auto_auto]">
            <select
              value={searchField}
              onChange={(event) => setSearchField(event.target.value as SearchField)}
              className="min-h-12 rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            >
              {searchFieldOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="输入搜索关键词"
              className="min-h-12 rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            />
            <button
              type="submit"
              className="min-h-12 rounded-2xl bg-cyan-600 px-6 font-semibold text-white transition hover:bg-cyan-700"
            >
              搜索
            </button>
            <button
              type="button"
              onClick={clearSearch}
              className="min-h-12 rounded-2xl border border-slate-300 px-6 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              清空搜索
            </button>
          </div>
        </form>

        {message ? (
          <p className="mb-6 rounded-2xl bg-emerald-50 p-4 text-emerald-700 ring-1 ring-emerald-100">
            {message}
          </p>
        ) : null}

        {loading ? (
          <p className="rounded-3xl bg-white p-6 text-slate-600 shadow-lg">正在加载...</p>
        ) : error ? (
          <p className="rounded-3xl bg-red-50 p-6 text-red-700 shadow-lg">{error}</p>
        ) : history ? (
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <aside className="space-y-4">
              <div className="rounded-3xl bg-emerald-50 p-6 shadow-lg ring-1 ring-emerald-100">
                <p className="text-sm font-medium text-emerald-700">完成后删除</p>
                <p className="mt-3 text-5xl font-bold text-emerald-900">
                  {history.completedDeletedCount}
                </p>
              </div>
              <div className="rounded-3xl bg-amber-50 p-6 shadow-lg ring-1 ring-amber-100">
                <p className="text-sm font-medium text-amber-700">未完成就删除</p>
                <p className="mt-3 text-5xl font-bold text-amber-900">
                  {history.unfinishedDeletedCount}
                </p>
              </div>
              <div className="rounded-3xl bg-white p-6 text-sm leading-6 text-slate-600 shadow-lg ring-1 ring-slate-200">
                <p className="font-semibold text-slate-900">数据说明</p>
                <p className="mt-2">
                  当前历史记录已经保存到 PostgreSQL 数据库里。搜索、删除历史、重新加入待办，都会通过 API 操作数据库。
                </p>
              </div>
            </aside>

            <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">未完成就被删除的任务</h2>
              <div className="mt-5 space-y-3">
                {history.unfinishedDeletedTodos.length === 0 ? (
                  <p className="rounded-2xl bg-slate-100 p-4 text-slate-600">
                    暂时没有未完成就删除的任务，或者没有匹配搜索条件的记录。
                  </p>
                ) : (
                  history.unfinishedDeletedTodos.map((todo) => (
                    <article
                      key={`${todo.id}-${todo.deletedAt}`}
                      className="rounded-2xl border border-amber-200 bg-amber-50 p-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-amber-950">{todo.text}</p>
                          <p className="mt-2 text-sm text-amber-700">
                            删除时间：{new Date(todo.deletedAt).toLocaleString()}
                          </p>
                        </div>
                        {renderHistoryActions(todo)}
                      </div>
                    </article>
                  ))
                )}
              </div>

              <h2 className="mt-8 text-2xl font-bold text-slate-900">全部删除记录</h2>
              <div className="mt-5 space-y-3">
                {history.deletedTodos.length === 0 ? (
                  <p className="rounded-2xl bg-slate-100 p-4 text-slate-600">
                    还没有删除过任务，或者没有匹配搜索条件的记录。
                  </p>
                ) : (
                  history.deletedTodos.map((todo) => (
                    <article
                      key={`all-${todo.id}-${todo.deletedAt}`}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900">{todo.text}</p>
                          <p className="mt-1 text-sm text-slate-500">
                            删除时间：{new Date(todo.deletedAt).toLocaleString()}
                          </p>
                          <span
                            className={
                              todo.completed
                                ? "mt-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700"
                                : "mt-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-700"
                            }
                          >
                            {todo.completed ? "删除前已完成" : "未完成就删除"}
                          </span>
                        </div>
                        {renderHistoryActions(todo)}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
