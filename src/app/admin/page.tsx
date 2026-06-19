"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type AuthUser = {
  id: number;
  username: string;
  role: "admin" | "user";
  createdAt: string;
};

type AdminUser = AuthUser & {
  issuedPassword: string | null;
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

function validateText(value: string, label: string) {
  const text = value.trim();

  if (!text) {
    return `${label}不能为空。`;
  }

  if (text === "0") {
    return `${label}不能只写 0。`;
  }

  if (text.toLowerCase() === "null") {
    return `${label}不能写 null。`;
  }

  if (/return\s*0/i.test(text)) {
    return `${label}不能包含 return0 或 return 0。`;
  }

  return "";
}

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editRole, setEditRole] = useState<"user" | "admin">("user");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadUsers() {
    const meData = await requestJson<{ user: AuthUser | null }>("/api/auth/me");

    if (!meData.user || meData.user.role !== "admin") {
      setCurrentUser(null);
      setUsers([]);
      return;
    }

    setCurrentUser(meData.user);
    const usersData = await requestJson<{ users: AdminUser[] }>("/api/admin/users");
    setUsers(usersData.users);
  }

  useEffect(() => {
    async function loadInitialData() {
      try {
        await loadUsers();
      } catch (error) {
        setError(error instanceof Error ? error.message : "加载用户失败。");
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  function startEdit(user: AdminUser) {
    setEditingId(user.id);
    setEditUsername(user.username);
    setEditPassword(user.issuedPassword ?? "");
    setEditRole(user.role);
    setError("");
    setMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditUsername("");
    setEditPassword("");
    setEditRole("user");
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const usernameError = validateText(username, "账号");
    const passwordError = validateText(password, "密码");

    if (usernameError || passwordError) {
      setError(usernameError || passwordError);
      return;
    }

    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const data = await requestJson<{ users: AdminUser[] }>("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password, role }),
      });

      setUsers(data.users);
      setUsername("");
      setPassword("");
      setRole("user");
      setMessage("账号创建成功，可以把账号密码发给用户登录。");
    } catch (error) {
      setError(error instanceof Error ? error.message : "创建用户失败。");
    } finally {
      setActionLoading(false);
    }
  }

  async function saveAccount(id: number) {
    const usernameError = validateText(editUsername, "账号");
    const passwordError = validateText(editPassword, "密码");

    if (usernameError || passwordError) {
      setError(usernameError || passwordError);
      return;
    }

    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const data = await requestJson<{ users: AdminUser[] }>(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: editUsername, password: editPassword, role: editRole }),
      });

      setUsers(data.users);
      cancelEdit();
      setMessage("账号信息已更新。用户下次登录要使用新密码。");
    } catch (error) {
      setError(error instanceof Error ? error.message : "编辑用户失败。");
    } finally {
      setActionLoading(false);
    }
  }

  async function deleteAccount(id: number) {
    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const data = await requestJson<{ users: AdminUser[] }>(`/api/admin/users/${id}`, {
        method: "DELETE",
      });

      setUsers(data.users);
      setMessage("账号已删除。");
    } catch (error) {
      setError(error instanceof Error ? error.message : "删除用户失败。");
    } finally {
      setActionLoading(false);
    }
  }

  async function logout() {
    await requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  if (loading) {
    return (
      <main className="min-h-screen px-6 py-10">
        <section className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-lg">正在加载...</section>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <main className="min-h-screen px-6 py-10">
        <section className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
          <h1 className="text-3xl font-bold text-slate-950">需要管理员登录</h1>
          <p className="mt-3 text-slate-600">请回到首页，选择“管理员登录”后再进入这里。</p>
          <Link href="/" className="mt-6 inline-flex rounded-2xl bg-cyan-600 px-6 py-3 font-semibold text-white">
            回到登录页
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-amber-300">管理员后台</p>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">用户账号管理</h1>
              <p className="mt-4 max-w-3xl text-slate-300">
                当前管理员：{currentUser.username}。这里可以查看用户账号密码，也可以直接编辑账号、密码和角色。
              </p>
            </div>
            <button onClick={logout} className="w-fit rounded-2xl bg-white/10 px-5 py-3 font-semibold text-amber-100 transition hover:bg-white/20">
              退出登录
            </button>
          </div>
        </div>

        <form onSubmit={createAccount} className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <h2 className="text-2xl font-bold text-slate-900">新建账号</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            账号只能使用小写字母、数字、下划线和短横线；密码至少 6 个字符。账号/密码不能是空、0、null，也不能包含 return0。
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">账号</span>
              <input value={username} maxLength={30} onChange={(event) => setUsername(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100" placeholder="例如：student01" />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">密码</span>
              <input value={password} maxLength={72} onChange={(event) => setPassword(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100" placeholder="至少 6 个字符" />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">角色</span>
              <select value={role} onChange={(event) => setRole(event.target.value as "user" | "admin")} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100">
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
              </select>
            </label>
          </div>
          <button disabled={actionLoading} className="mt-5 min-h-12 rounded-2xl bg-amber-500 px-6 font-semibold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60">
            {actionLoading ? "处理中..." : "创建账号"}
          </button>
        </form>

        {message ? <p className="mt-6 rounded-2xl bg-emerald-50 p-4 text-emerald-700 ring-1 ring-emerald-100">{message}</p> : null}
        {error ? <p className="mt-6 rounded-2xl bg-red-50 p-4 text-red-700 ring-1 ring-red-100">{error}</p> : null}

        <div className="mt-6 rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <h2 className="text-2xl font-bold text-slate-900">所有用户</h2>
          <div className="mt-5 space-y-3">
            {users.map((item) => {
              const isEditing = editingId === item.id;

              return (
                <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  {isEditing ? (
                    <div className="grid gap-4 lg:grid-cols-[1fr_1fr_180px_auto] lg:items-end">
                      <label className="block">
                        <span className="text-sm font-semibold text-slate-700">账号</span>
                        <input value={editUsername} maxLength={30} onChange={(event) => setEditUsername(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
                      </label>
                      <label className="block">
                        <span className="text-sm font-semibold text-slate-700">密码</span>
                        <input value={editPassword} maxLength={72} onChange={(event) => setEditPassword(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
                      </label>
                      <label className="block">
                        <span className="text-sm font-semibold text-slate-700">角色</span>
                        <select value={editRole} onChange={(event) => setEditRole(event.target.value as "user" | "admin")} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100">
                          <option value="user">普通用户</option>
                          <option value="admin">管理员</option>
                        </select>
                      </label>
                      <div className="flex gap-2">
                        <button disabled={actionLoading} onClick={() => saveAccount(item.id)} className="min-h-12 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60">
                          保存
                        </button>
                        <button disabled={actionLoading} onClick={cancelEdit} className="min-h-12 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60">
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="grid min-w-0 flex-1 gap-3 lg:grid-cols-4">
                        <div>
                          <p className="text-xs font-semibold text-slate-500">账号</p>
                          <p className="font-semibold text-slate-950">{item.username}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-500">密码</p>
                          <p className="font-mono text-sm text-slate-950">{item.issuedPassword ?? "旧账号未记录，请编辑重设"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-500">角色</p>
                          <p className="text-slate-700">{item.role === "admin" ? "管理员" : "普通用户"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-500">创建时间</p>
                          <p className="text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button disabled={actionLoading} onClick={() => startEdit(item)} className="rounded-xl border border-amber-200 px-4 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50">
                          编辑
                        </button>
                        <button disabled={actionLoading || item.id === currentUser.id} onClick={() => deleteAccount(item.id)} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50">
                          {item.id === currentUser.id ? "当前账号" : "删除"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
