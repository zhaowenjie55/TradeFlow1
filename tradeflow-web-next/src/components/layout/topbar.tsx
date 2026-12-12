"use client"

import { Monitor, Rows3 } from "lucide-react"

import { AccountNavigation } from "@/components/account/account-gate"
import { Button } from "@/components/ui/button"
import { useAppI18n } from "@/components/layout/locale-provider"
import { useUIStore } from "@/stores/ui-store"

export function Topbar() {
  const { locale, setLocale } = useAppI18n()
  const interfaceMode = useUIStore((state) => state.interfaceMode)
  const setInterfaceMode = useUIStore((state) => state.setInterfaceMode)

  return (
    <header className="flex h-11 items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-bg-panel)] px-3.5">
      <span className="text-[15px] font-semibold text-[var(--tf-text)]">TradeFlow</span>
      <div className="flex items-center gap-1">
        <AccountNavigation />
        <Button
          variant={interfaceMode === "workbench" ? "secondary" : "ghost"}
          size="sm"
          className="h-8 rounded-xl px-2.5 text-xs"
          onClick={() => setInterfaceMode("workbench")}
        >
          <Monitor data-icon="inline-start" className="size-4" />
          {locale === "zh-CN" ? "桌面工作台" : "Workspace"}
        </Button>
        <Button
          variant={interfaceMode === "stream" ? "secondary" : "ghost"}
          size="sm"
          className="h-8 rounded-xl px-2.5 text-xs"
          onClick={() => setInterfaceMode("stream")}
        >
          <Rows3 className="size-4" />
          {locale === "zh-CN" ? "流式浏览" : "Stream View"}
        </Button>
        <Button
          variant={locale === "zh-CN" ? "secondary" : "ghost"}
          size="sm"
          className="h-8 rounded-xl px-2.5 text-xs"
          onClick={() => setLocale("zh-CN")}
        >
          {locale === "zh-CN" ? "语言 中文" : "ZH"}
        </Button>
        <Button
          variant={locale === "en" ? "secondary" : "ghost"}
          size="sm"
          className="h-8 rounded-xl px-2.5 text-xs"
          onClick={() => setLocale("en")}
        >
          EN
        </Button>
      </div>
    </header>
  )
}
