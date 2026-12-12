"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"

import { AccountNavigation, type Account } from "@/components/account/account-gate"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiRequest, stringifyBody } from "@/lib/api/api"

const path = "/api/admin/accounts"

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState<Account | null>(null)
  const [busy, setBusy] = useState(true)
  const [failure, setFailure] = useState("")
  const [notice, setNotice] = useState("")

  useEffect(() => {
    let active = true
    apiRequest<Account[]>(path)
      .then((data) => { if (active) setAccounts(data) })
      .catch((error: Error) => { if (active) setFailure(error.message) })
      .finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [])

  async function update(action: () => Promise<void>, success: string) {
    setBusy(true)
    setFailure("")
    setNotice("")
    try {
      await action()
      setAccounts(await apiRequest<Account[]>(path))
      setNotice(success)
    } catch (error) {
      setFailure((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    void update(async () => {
      await apiRequest<Account>(editing ? `${path}/${editing.id}` : path, {
        method: editing ? "PUT" : "POST",
        body: stringifyBody(fields),
      })
      form.reset()
      setEditing(null)
    }, editing ? "已保存修改。" : "已新增普通账号。")
  }

  function remove(account: Account) {
    if (!window.confirm(`删除普通账号 ${account.username}？`)) return
    void update(async () => {
      await apiRequest(`${path}/${account.id}`, { method: "DELETE" })
      if (editing?.id === account.id) setEditing(null)
    }, "已删除普通账号。")
  }

  const keyword = query.trim().toLowerCase()
  const shown = accounts.filter((item) => item.username.includes(keyword) || item.displayName.toLowerCase().includes(keyword))

  return (
    <main className="h-screen overflow-auto bg-[var(--tf-bg-page)] p-4 sm:p-8">
      <div className="mx-auto grid max-w-5xl gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><h1 className="text-2xl font-semibold">用户管理</h1><Link href="/app" className="text-sm underline">打开选品工作台</Link></div>
          <AccountNavigation />
        </header>
        <form key={editing?.id ?? "new"} className="grid gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-panel)] p-4" onSubmit={save}>
          <h2 className="font-medium">{editing ? `修改 ${editing.username}` : "新增普通账号"}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {!editing && <label className="grid gap-1 text-sm">用户名<Input name="username" required pattern="[a-z0-9_]{3,32}" /></label>}
            <label className="grid gap-1 text-sm">显示名<Input name="displayName" defaultValue={editing?.displayName} required maxLength={60} /></label>
            {!editing && <label className="grid gap-1 text-sm">初始密码<Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>}
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{editing ? "保存修改" : "新增账号"}</Button>
            {editing && <Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(null)}>取消</Button>}
          </div>
          {failure && <p role="alert" className="text-sm text-red-600">{failure}</p>}
          {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
        </form>
        <section className="grid gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-panel)] p-4">
          <label className="grid max-w-sm gap-1 text-sm">查询账号<Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="输入用户名或显示名" /></label>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr><th className="p-2">用户名</th><th className="p-2">显示名</th><th className="p-2">角色</th><th className="p-2">操作</th></tr></thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.id} className="border-t border-[var(--tf-border)]">
                    <td className="p-2">{item.username}</td>
                    <td className="p-2">{item.displayName}</td>
                    <td className="p-2">{item.role === "ADMIN" ? "管理员" : "普通用户"}</td>
                    <td className="p-2">{item.role === "USER" && (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => setEditing(item)}>修改</Button>
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => remove(item)}>删除</Button>
                      </div>
                    )}</td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td className="p-2" colSpan={4}>{busy ? "正在加载账号" : "没有匹配的账号"}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}
