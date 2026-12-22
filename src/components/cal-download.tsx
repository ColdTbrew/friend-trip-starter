import * as React from 'react'
import { CalendarPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ICS_FILENAME, buildIcs } from '@/lib/ics'
import { useTrip } from '@/lib/store'
import { cn } from '@/lib/utils'

function isiOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function CalDownload({ className, variant = 'outline', size = 'sm' }: {
  className?: string
  variant?: React.ComponentProps<typeof Button>['variant']
  size?: React.ComponentProps<typeof Button>['size']
}) {
  const { s } = useTrip()
  const onClick = async () => {
    // iPhone Safari: a real text/calendar URL is the most reliable way to open Calendar.
    if (isiOS() || !('download' in HTMLAnchorElement.prototype)) {
      window.location.href = '/api/calendar.ics'
      return
    }
    try {
      const r = await fetch('/api/calendar.ics', { credentials: 'same-origin', redirect: 'manual' })
      if (r.type === 'opaqueredirect' || r.status === 401 || (r.status >= 300 && r.status < 400)) {
        window.location.href = '/api/calendar.ics'
        return
      }
      const blob = r.ok
        ? new Blob([await r.text()], { type: 'text/calendar;charset=utf-8' })
        : new Blob([buildIcs(s.schedule.data.items)], { type: 'text/calendar;charset=utf-8' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = ICS_FILENAME
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([buildIcs(s.schedule.data.items)], { type: 'text/calendar;charset=utf-8' }))
      a.download = ICS_FILENAME
      a.click()
    }
  }
  return (
    <Button type="button" variant={variant} size={size} className={cn('rounded-full', className)} onClick={onClick}>
      <CalendarPlus className="size-4" /> 캘린더 받기
    </Button>
  )
}
