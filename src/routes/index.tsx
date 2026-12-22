import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { readAll } from '@/server/db'
import { TripProvider } from '@/lib/store'
import { PreviewDayProvider } from '@/lib/live'
import { AppShell, type TabKey } from '@/components/app-shell'

const TABS = ['summary', 'schedule', 'food', 'map', 'check', 'money', 'tools'] as const

const getAll = createServerFn({ method: 'GET' }).handler(async () => readAll())

export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): { tab?: TabKey; view?: string } => ({
    tab: (TABS as readonly string[]).includes(String(s.tab)) ? (s.tab as TabKey) : undefined,
    view: typeof s.view === 'string' ? s.view : undefined,
  }),
  loader: () => getAll(),
  staleTime: Infinity,
  shouldReload: false,
  component: Home,
})

function Home() {
  const data = Route.useLoaderData()
  return (
    <TripProvider initial={data}>
      <PreviewDayProvider>
        <AppShell />
      </PreviewDayProvider>
    </TripProvider>
  )
}
