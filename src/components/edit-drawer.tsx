import * as React from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Trash2 } from 'lucide-react'
import { useTrip } from '@/lib/store'
import type { SectionName } from '@/lib/types'

export function EditDrawer(props: {
  open: boolean
  onOpenChange: (o: boolean) => void
  section: SectionName
  title: string
  description?: string
  onSave: () => boolean | void
  onDelete?: () => void
  children: React.ReactNode
}) {
  const { setEditing } = useTrip()
  const [confirm, setConfirm] = React.useState(false)
  React.useEffect(() => {
    setEditing(props.open ? props.section : null)
    if (!props.open) setConfirm(false)
  }, [props.open])
  return (
    <Drawer open={props.open} onOpenChange={props.onOpenChange} repositionInputs={false}>
      <DrawerContent className="mx-auto max-w-xl">
        <div className="max-h-[78dvh] overflow-y-auto px-4">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle className="text-lg">{props.title}</DrawerTitle>
            {props.description ? <DrawerDescription>{props.description}</DrawerDescription> : null}
          </DrawerHeader>
          <div className="grid gap-4 pb-2">{props.children}</div>
        </div>
        <DrawerFooter className="flex-row gap-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {props.onDelete ? (
            confirm ? (
              <Button variant="destructive" size="lg" className="h-12 flex-1" onClick={() => { props.onDelete!(); props.onOpenChange(false) }}>
                정말 삭제
              </Button>
            ) : (
              <Button variant="outline" size="lg" className="h-12 text-destructive" onClick={() => setConfirm(true)} aria-label="삭제">
                <Trash2 />
              </Button>
            )
          ) : null}
          <Button variant="secondary" size="lg" className="h-12 flex-1" onClick={() => props.onOpenChange(false)}>취소</Button>
          <Button size="lg" className="h-12 flex-[1.4]" onClick={() => { if (props.onSave() !== false) props.onOpenChange(false) }}>저장</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-[13px] text-muted-foreground">{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
