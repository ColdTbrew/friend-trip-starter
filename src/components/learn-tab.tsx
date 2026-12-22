import { useVoter } from '@/lib/use-voter'
import * as React from 'react'
import { Check, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { hasJaVoice, LEARN_CATS, LEARN_PHRASES, makeQuiz, phrasesByCat, speakJa, type LearnCat, type LearnPhrase, type QuizQ } from '@/lib/learn'
import { useTrip } from '@/lib/store'
import { uid } from '@/lib/trip'
import { cn } from '@/lib/utils'
import { PEOPLE, type Person } from '@/lib/types'
import { useTab } from './app-shell'

const FLASH_KEY = 'friend-trip-learn-flash'

function useLearnProgress(voter: Person | null) {
  const { s, update } = useTrip()
  const items = s.learn?.data.items ?? []
  const knownIds = new Set(items.filter((x) => x.person === voter && x.known).map((x) => x.phraseId))
  const knownCount = knownIds.size
  const isKnown = (id: string) => knownIds.has(id)
  const setKnown = (phraseId: string, known: boolean) => {
    if (!voter) return
    update('learn', (d) => {
      const i = d.items.findIndex((x) => x.person === voter && x.phraseId === phraseId)
      if (i >= 0) d.items[i].known = known
      else d.items.push({ id: uid(), person: voter, phraseId, known })
    })
  }
  return { knownCount, isKnown, setKnown }
}

function SpeakBtn({ ja, className }: { ja: string; className?: string }) {
  return (
    <Button type="button" size="icon" variant="secondary" className={cn('size-11 shrink-0 rounded-full', className)}
      aria-label="발음 듣기" onClick={(e) => { e.stopPropagation(); speakJa(ja) }}>
      <Volume2 className="size-5" />
    </Button>
  )
}

function KnownBtn({ on, disabled, onToggle }: { on: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <Button type="button" size="sm" variant={on ? 'default' : 'outline'} disabled={disabled}
      className={cn('h-9 rounded-full px-3', on && 'bg-emerald-600 hover:bg-emerald-600/90')}
      onClick={(e) => { e.stopPropagation(); onToggle() }}>
      <Check className="size-4" /> {on ? '외웠어요' : '외웠어요'}
    </Button>
  )
}

function PersonBar({ voter, pick }: { voter: Person | null; pick: (p: Person) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-muted-foreground">나는</span>
      {PEOPLE.map((p) => (
        <Button key={p} size="sm" variant={voter === p ? 'default' : 'outline'} className="h-8 rounded-full px-3" onClick={() => pick(p)}>{p}</Button>
      ))}
    </div>
  )
}

export function LearnView() {
  const { go, view } = useTab()
  const { voter, pick } = useVoter()
  const { knownCount, isKnown, setKnown } = useLearnProgress(voter)
  const [cat, setCat] = React.useState<LearnCat | 'all'>('all')
  const [noVoice, setNoVoice] = React.useState(false)
  const list = phrasesByCat(cat)

  React.useEffect(() => {
    if (!window.speechSynthesis) { setNoVoice(true); return }
    const check = () => {
      const vs = window.speechSynthesis.getVoices()
      if (!vs.length) return
      setNoVoice(!hasJaVoice())
    }
    check()
    window.speechSynthesis.addEventListener('voiceschanged', check)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', check)
  }, [])

  if (view === 'learn-flash') {
    return <FlashMode list={list} voter={voter} isKnown={isKnown} setKnown={setKnown} onBack={() => go('tools', 'learn')} />
  }
  if (view === 'learn-quiz') {
    return <QuizMode voter={voter} isKnown={isKnown} onBack={() => go('tools', 'learn')} />
  }

  const pct = Math.round((knownCount / LEARN_PHRASES.length) * 100)

  return (
    <div className="grid gap-4">
      <button type="button" onClick={() => go('tools')} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" /> 도구로
      </button>

      <Card className="border-0 bg-gradient-to-br from-rose-600 to-orange-500 text-white shadow-lg shadow-rose-500/20">
        <CardContent>
          <div className="text-sm text-white/85">일본어 배우기 {voter ? `· ${voter}` : ''}</div>
          {voter ? (
            <div className="mt-1 flex items-end justify-between">
              <div className="text-3xl font-extrabold tabular-nums">{knownCount}<span className="text-xl text-white/80"> / {LEARN_PHRASES.length}</span></div>
              <div className="text-4xl font-black tabular-nums opacity-90">{pct}%</div>
            </div>
          ) : <div className="mt-1 text-xl font-bold">먼저 누구인지 골라 주세요</div>}
          {voter ? (
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <PersonBar voter={voter} pick={pick} />
      {!voter && <p className="text-sm text-muted-foreground">이름을 고르면 「외웠어요」가 사람별로 저장돼요. 카드와 퀴즈는 바로 쓸 수 있어요.</p>}
      {noVoice && <p className="text-xs text-muted-foreground">이 기기에서 일본어 음성이 안 들리면 브라우저 언어 설정에 일본어 음성을 켜 주세요.</p>}

      <div className="grid grid-cols-2 gap-2">
        <Button size="lg" className="h-12 rounded-xl" onClick={() => { sessionStorage.removeItem(FLASH_KEY); go('tools', 'learn-flash') }}>카드 뒤집기</Button>
        <Button size="lg" variant="secondary" className="h-12 rounded-xl" onClick={() => go('tools', 'learn-quiz')}>퀴즈</Button>
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {LEARN_CATS.map((c) => (
          <Button key={c.id} size="sm" variant={cat === c.id ? 'default' : 'outline'} className="h-8 shrink-0 rounded-full px-3"
            onClick={() => setCat(c.id)}>{c.label}</Button>
        ))}
      </div>

      <ul className="grid gap-2">
        {list.map((p) => (
          <PhraseRow key={p.id} p={p} known={isKnown(p.id)} canMark={!!voter}
            onKnown={() => setKnown(p.id, !isKnown(p.id))}
            onOpen={() => { sessionStorage.setItem(FLASH_KEY, p.id); go('tools', 'learn-flash') }} />
        ))}
      </ul>
    </div>
  )
}

function PhraseRow({ p, known, canMark, onKnown, onOpen }: {
  p: LearnPhrase; known: boolean; canMark: boolean; onKnown: () => void; onOpen: () => void
}) {
  const [flip, setFlip] = React.useState(false)
  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlip((f) => !f)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlip((f) => !f) } }}
        className={cn('rounded-2xl border bg-card p-3.5 shadow-xs transition active:scale-[0.99]', known && 'border-emerald-500/40 bg-emerald-500/5')}
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 text-left">
            <div className="text-[11px] font-medium text-muted-foreground">{p.cat}</div>
            {flip ? (
              <>
                <div className="mt-0.5 text-[17px] font-bold">{p.ko}</div>
                <div className="mt-0.5 text-sm text-muted-foreground">{p.reading}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{p.tip}</p>
              </>
            ) : (
              <>
                <div className="mt-0.5 text-[22px] leading-tight font-bold">{p.ja}</div>
                <div className="mt-1 text-sm text-muted-foreground">탭하면 뜻과 발음이 나와요</div>
              </>
            )}
          </div>
          <SpeakBtn ja={p.ja} />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button type="button" className="text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); onOpen() }}>크게 보기</button>
          <KnownBtn on={known} disabled={!canMark} onToggle={onKnown} />
        </div>
      </div>
    </li>
  )
}

function FlashMode({ list, voter, isKnown, setKnown, onBack }: {
  list: LearnPhrase[]
  voter: Person | null
  isKnown: (id: string) => boolean
  setKnown: (id: string, known: boolean) => void
  onBack: () => void
}) {
  const start = (() => {
    const id = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(FLASH_KEY) : null
    if (id) {
      const at = list.findIndex((p) => p.id === id)
      if (at >= 0) return at
    }
    const unk = list.findIndex((p) => !isKnown(p.id))
    return unk >= 0 ? unk : 0
  })()
  const [i, setI] = React.useState(start)
  const [flip, setFlip] = React.useState(false)
  const p = list[i]
  React.useEffect(() => { setFlip(false) }, [i])
  if (!p) return null
  const go = (n: number) => { if (n >= 0 && n < list.length) setI(n) }
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="pt-safe flex items-center justify-between px-3 py-2">
        <Button variant="ghost" onClick={onBack}><ChevronLeft /> 목록</Button>
        <div className="text-sm text-muted-foreground tabular-nums">{i + 1} / {list.length}</div>
        <div className="w-16" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-stretch px-4 pb-2">
        <button type="button" className="flex min-h-0 flex-1 [perspective:1200px]" onClick={() => setFlip((f) => !f)} aria-label="카드 뒤집기">
          <div className={cn('relative w-full flex-1 transition-transform duration-500 [transform-style:preserve-3d]', flip && '[transform:rotateY(180deg)]')}>
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border bg-card px-5 text-center shadow-xs [backface-visibility:hidden]">
              <div className="text-[13px] font-medium text-muted-foreground">{p.cat}</div>
              <div className="mt-6 text-[clamp(32px,9vw,56px)] leading-tight font-black">{p.ja}</div>
              <div className="mt-8 text-sm text-muted-foreground">탭하면 뒤집혀요</div>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border bg-card px-5 text-center shadow-xs [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <div className="text-[13px] font-medium text-muted-foreground">{p.cat}</div>
              <div className="mt-4 text-[clamp(28px,7vw,44px)] leading-tight font-black">{p.ko}</div>
              <div className="mt-3 text-xl text-muted-foreground">{p.reading}</div>
              <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-muted-foreground">{p.tip}</p>
            </div>
          </div>
        </button>
        <div className="flex items-center justify-center gap-3 py-3">
          <SpeakBtn ja={p.ja} className="size-12" />
          <KnownBtn on={isKnown(p.id)} disabled={!voter} onToggle={() => setKnown(p.id, !isKnown(p.id))} />
        </div>
      </div>
      <div className="pb-safe grid grid-cols-2 gap-2 px-4 py-3">
        <Button variant="secondary" size="lg" className="h-12 rounded-full" disabled={i <= 0} onClick={() => go(i - 1)}><ChevronLeft /> 이전</Button>
        <Button size="lg" className="h-12 rounded-full" disabled={i >= list.length - 1} onClick={() => go(i + 1)}>다음 <ChevronRight /></Button>
      </div>
    </div>
  )
}

function QuizMode({ voter, isKnown, onBack }: {
  voter: Person | null
  isKnown: (id: string) => boolean
  onBack: () => void
}) {
  const build = () => {
    const unknown = LEARN_PHRASES.filter((p) => !isKnown(p.id))
    return makeQuiz(unknown.length >= 4 ? unknown : LEARN_PHRASES, 8)
  }
  const [qs, setQs] = React.useState<QuizQ[]>([])
  const [i, setI] = React.useState(0)
  const [picked, setPicked] = React.useState<number | null>(null)
  const [score, setScore] = React.useState(0)
  React.useEffect(() => { setQs(build()) }, [])
  const q = qs[i]
  const done = qs.length > 0 && i >= qs.length
  const restart = () => { setQs(build()); setI(0); setPicked(null); setScore(0) }
  const choose = (k: number) => {
    if (picked !== null || !q) return
    setPicked(k)
    if (k === q.correct) setScore((s) => s + 1)
  }
  const next = () => { setPicked(null); setI((n) => n + 1) }
  return (
    <div className="grid gap-4">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" /> 목록으로
      </button>
      {done ? (
        <Card>
          <CardContent className="grid gap-3 py-6 text-center">
            <div className="text-sm text-muted-foreground">퀴즈 결과 {voter ? `· ${voter}` : ''}</div>
            <div className="text-4xl font-black tabular-nums">{score} / {qs.length}</div>
            <p className="text-sm text-muted-foreground">{score === qs.length ? '전부 맞았어요.' : '틀린 문장은 목록에서 한 번 더 뒤집어 보세요.'}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button size="lg" className="h-12 rounded-xl" onClick={restart}>다시 풀기</Button>
              <Button size="lg" variant="secondary" className="h-12 rounded-xl" onClick={onBack}>목록</Button>
            </div>
          </CardContent>
        </Card>
      ) : q ? (
        <>
          <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
            <span>뜻 고르기</span>
            <span className="tabular-nums">{i + 1} / {qs.length}</span>
          </div>
          <Card>
            <CardContent className="grid gap-3 py-6 text-center">
              <div className="text-[13px] font-medium text-muted-foreground">{q.phrase.cat}</div>
              <div className="text-[clamp(28px,8vw,44px)] leading-tight font-black">{q.phrase.ja}</div>
              <div className="flex justify-center"><SpeakBtn ja={q.phrase.ja} /></div>
              {picked !== null && (
                <div className="text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">{q.phrase.reading}</div>
                  <p className="mt-2 leading-relaxed">{q.phrase.tip}</p>
                </div>
              )}
            </CardContent>
          </Card>
          <div className="grid gap-2">
            {q.options.map((c, k) => {
              const show = picked !== null
              const ok = k === q.correct
              const bad = show && k === picked && !ok
              return (
                <Button key={c} type="button" size="lg" variant="outline"
                  className={cn('h-auto min-h-12 justify-start whitespace-normal rounded-xl px-4 py-3 text-left text-[15px]',
                    show && ok && 'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
                    bad && 'border-destructive bg-destructive/10 text-destructive')}
                  disabled={picked !== null}
                  onClick={() => choose(k)}>{c}</Button>
              )
            })}
          </div>
          {picked !== null && (
            <Button size="lg" className="h-12 rounded-xl" onClick={next}>{i + 1 >= qs.length ? '결과 보기' : '다음'}</Button>
          )}
        </>
      ) : null}
    </div>
  )
}
