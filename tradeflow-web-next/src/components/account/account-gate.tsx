"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiRequest, stringifyBody, type ApiError } from "@/lib/api/api"

export type Account = { id: number; username: string; displayName: string; role: "USER" | "ADMIN" }

const AccountContext = createContext<Account | null>(null)

export function useAccount() {
  return useContext(AccountContext)
}

export function AccountNavigation() {
  const account = useAccount()
  const [error, setError] = useState("")

  async function logout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" })
      window.location.replace("/")
    } catch (failure) {
      setError((failure as Error).message)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>{account?.displayName} · {account?.role === "ADMIN" ? "管理员" : "普通用户"}</span>
      {account?.role === "ADMIN" && <Link className="underline" href="/admin/accounts">用户管理</Link>}
      <Button size="sm" variant="outline" onClick={logout}>退出</Button>
      {error && <span role="alert">{error}</span>}
    </div>
  )
}

export function AccountGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState("")

  useEffect(() => {
    let active = true
    apiRequest<Account>("/api/auth/me")
      .then((user) => { if (active) setAccount(user) })
      .catch((error: ApiError) => {
        if (active && error.statusCode !== 401 && error.statusCode !== 403) setFailure(error.message)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) return <p className="m-auto">正在检查登录状态</p>
  if (failure) {
    return (
      <div className="m-auto grid gap-3">
        <p role="alert">{failure}</p>
        <Button onClick={() => window.location.reload()}>重试</Button>
      </div>
    )
  }
  if (!account) return <AccountForm />
  if (pathname.startsWith("/admin/") && account.role !== "ADMIN") {
    return (
      <div className="m-auto grid gap-3">
        <p role="alert">需要管理员权限才能打开此页面。</p>
        <Link className="underline" href="/app">返回选品工作台</Link>
      </div>
    )
  }
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>
}

function AccountForm() {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [username, setUsername] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const password = String(data.get("password"))
    setBusy(true)
    setError("")
    setMessage("")
    try {
      if (register) {
        await apiRequest<Account>("/api/auth/register", {
          method: "POST",
          body: stringifyBody({ username, password, displayName: data.get("displayName") }),
        })
        form.reset()
        setRegister(false)
        setMessage("注册成功，请使用新账号登录。")
      } else {
        await apiRequest("/api/auth/login", { method: "POST", body: new URLSearchParams({ username, password }) })
        const account = await apiRequest<Account>("/api/auth/me")
        window.location.replace(account.role === "ADMIN" ? "/admin/accounts" : "/app")
      }
    } catch (failure) {
      setError((failure as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center overflow-auto bg-[var(--tf-bg-page)] p-4">
      <section className="w-full max-w-md rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-panel)] p-7 shadow-sm">
        <h1 className="mb-1 text-2xl font-semibold">TradeFlow</h1>
        <p className="mb-5 text-sm text-[var(--tf-text-muted)]">{register ? "注册普通用户账号" : "登录跨境选品工作台"}</p>
        <form key={String(register)} className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-1.5 text-sm">
            用户名
            <Input name="username" autoComplete="username" required pattern="[a-z0-9_]{3,32}" value={username} onChange={(event) => setUsername(event.target.value)} />
          </label>
          {register && (
            <label className="grid gap-1.5 text-sm">
              显示名
              <Input name="displayName" required maxLength={60} />
            </label>
          )}
          <label className="grid gap-1.5 text-sm">
            密码
            <Input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} minLength={8} maxLength={72} required />
          </label>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {message && <p className="text-sm text-emerald-700" role="status">{message}</p>}
          <Button type="submit" disabled={busy}>{register ? "注册" : "登录"}</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => { setRegister(!register); setError(""); setMessage("") }}>
            {register ? "返回登录" : "创建普通用户账号"}
          </Button>
        </form>
      </section>
    </main>
  )
}
