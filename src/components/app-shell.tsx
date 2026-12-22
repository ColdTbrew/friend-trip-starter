import { trip } from '@/lib/trip-config'
import * as React from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { CalendarDays, Home, Languages, ListChecks, MapPinned, Moon, RefreshCw, Sun, Utensils, Wallet } from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'
import { Button } from '@/components/ui/button'
import { useTrip } from '@/lib/store'
import { formatSyncTime, registerOffline } from '@/lib/offline'
import { prefetchTickets } from '@/lib/ticket-store'
import { ago } from '@/lib/trip'
import { cn } from '@/lib/utils'
import { SummaryTab } from './summary-tab'
import { ScheduleTab } from './schedule-tab'
import { MapTab } from './map-tab'
import { CheckTab } from './check-tab'
import { MoneyTab } from './money-tab'
import { FoodTab } from './food-tab'
import { ToolsTab } from './tools-tab'

export type TabKey = 'summary' | 'schedule' | 'food' | 'map' | 'check' | 'money' | 'tools'
const NAV: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'summary', label: '요약', icon: Home },
  { key: 'schedule', label: '일정', icon: CalendarDays },
  { key: 'food', label: '맛집', icon: Utensils },
  { key: 'map', label: '지도', icon: MapPinned },
  { key: 'check', label: '체크', icon: ListChecks },
  { key: 'money', label: '경비', icon: Wallet },
]
const TITLES: Record<TabKey, string> = { summary: trip.city + ' 여행', schedule: '일정', food: '맛집', map: '지도', check: '체크리스트', money: '경비 · 정산', tools: '도구' }

export function useTab() {
  const search = useSearch({ from: '/' })
  const navigate = useNavigate({ from: '/' })
  const tab = search.tab ?? 'summary'
  const go = React.useCallback((t: TabKey, view?: string) => {
    navigate({ search: { tab: t === 'summary' ? undefined : t, view }, replace: true })
    window.scrollTo({ top: 0 })
  }, [navigate])
  return { tab, view: search.view, go }
}

function useTheme() {
  const [dark, setDark] = React.useState(false)
  React.useEffect(() => setDark(document.documentElement.classList.contains('dark')), [])
  const toggle = () => {
    const d = !dark
    setDark(d)
    document.documentElement.classList.toggle('dark', d)
    localStorage.setItem('friend-trip-theme', d ? 'dark' : 'light')
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#1a1a22' : '#faf8f5')
    window.dispatchEvent(new CustomEvent('themechange', { detail: d }))
  }
  return { dark, toggle }
}

function SyncPill() {
  const { status, s } = useTrip()
  const [, force] = React.useReducer((x) => x + 1, 0)
  React.useEffect(() => { const id = setInterval(force, 10_000); return () => clearInterval(id) }, [])
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  const last = Math.max(...Object.values(s).map((x) => x.updatedAt))
  const label = status.saving ? '저장 중…' : !status.online ? '연결 안 됨' : mounted ? `저장됨 · ${ago(last) || '처음 상태'}` : '저장됨'
  return (
    <span className={cn('inline-flex min-w-0 shrink items-center gap-1.5 truncate rounded-full px-2.5 py-1 text-[11px] font-medium',
      !status.online ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground')}>
      <span className={cn('size-1.5 rounded-full', status.saving ? 'animate-pulse bg-amber-500' : !status.online ? 'bg-destructive' : 'bg-emerald-500')} />
      {label}
    </span>
  )
}

function LoginBanner() {
  const { status } = useTrip()
  if (!status.needsLogin) return null
  return (
    <div className="mx-auto mt-3 flex max-w-xl items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm mx-4">
      <span className="flex-1">로그인이 만료됐어요. 다시 로그인하면 이어서 고칠 수 있어요. (방금 고친 내용은 저장되지 않았을 수 있어요)</span>
      <Button size="sm" className="h-9 rounded-full" onClick={() => location.reload()}>다시 로그인</Button>
    </div>
  )
}

export function AppShell() {
  const { tab, view, go } = useTab()
  const { refresh, status } = useTrip()
  React.useEffect(() => { registerOffline(); void prefetchTickets() }, [])
  const { dark, toggle } = useTheme()
  const [spin, setSpin] = React.useState(false)
  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-bold tracking-tight">{view === 'learn' || view === 'learn-flash' || view === 'learn-quiz' ? '일본어 배우기' : TITLES[tab]}</h1>
          </div>
          {status.readOnly || !status.online ? (
            <span className="max-w-[52%] truncate rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">오프라인 · 마지막 동기화 {formatSyncTime(status.lastSync)}</span>
          ) : <SyncPill />}
          <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label="일본어 · 택시 카드" onClick={() => go('tools')}>
            <Languages className="size-[18px]" />
          </Button>
          <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label="새로고침"
            onClick={async () => { setSpin(true); await refresh(true); setSpin(false) }}>
            <RefreshCw className={cn('size-[18px]', spin && 'animate-spin')} />
          </Button>
          <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label="다크 모드" onClick={toggle}>
            {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </Button>
        </div>
      </header>

      <LoginBanner />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {tab === 'summary' && <SummaryTab />}
        {tab === 'schedule' && <ScheduleTab />}
        {tab === 'map' && <MapTab />}
        {tab === 'check' && <CheckTab />}
        {tab === 'food' && <FoodTab />}
        {tab === 'money' && <MoneyTab />}
        {tab === 'tools' && <ToolsTab />}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto grid max-w-xl grid-cols-6 px-1">
          {NAV.map(({ key, label, icon: Icon }) => {
            const on = tab === key
            return (
              <button key={key} onClick={() => go(key)} aria-current={on ? 'page' : undefined}
                className="group flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-medium">
                <span className={cn('flex h-8 w-11 items-center justify-center rounded-full transition-all duration-200',
                  on ? 'bg-primary/12 text-primary' : 'text-muted-foreground group-active:scale-90')}>
                  <Icon className={cn('size-[20px] transition-transform', on && 'scale-105')} />
                </span>
                <span className={on ? 'text-primary font-semibold' : 'text-muted-foreground'}>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
      <Toaster position="top-center" richColors closeButton={false} offset={{ top: 64 }} mobileOffset={{ top: 64 }} />
    </div>
  )
}
