import { lazy, Suspense } from 'react'
import { Radio, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import { HeroVideo } from '@/features/home/ui/HeroVideo'
import { BracketFrame } from '@/shared/ui/BracketFrame'
import { DeferredMount } from '@/shared/ui/DeferredMount'
import { PageLoader } from '@/shared/ui/PageLoader'

const LazyRealtimeChat = lazy(() =>
  import('@/features/chat/ui/RealtimeChat').then((m) => ({ default: m.RealtimeChat })),
)

const heroHighlights = [
  {
    label: 'Живые обновления',
    text: 'Счёт и сетка меняются сами, пока вы смотрите страницу турнира.',
    icon: Radio,
  },
  {
    label: 'Понятные роли',
    text: 'Организаторы управляют турниром, зрители и игроки — следят за ходом игры.',
    icon: ShieldCheck,
  },
] as const

export function HomePage() {
  const { user } = useAuth()

  return (
    <div className="relative mx-auto max-w-6xl px-[max(1rem,env(safe-area-inset-left))] py-12 pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-3 lg:items-start">
        <div className="relative max-w-3xl space-y-8 lg:col-span-2">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-card/80 px-4 py-1.5 font-mono text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
            Онлайн · турниры · фэнтези
          </div>
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl lg:text-7xl lg:tracking-tight">
            Смотрите <span className="text-esports-accent">матчи</span>
          </h1>
          <div className="overflow-hidden rounded-lg border border-border/90 bg-card shadow-lg shadow-black/10 ring-1 ring-primary/20">
            <HeroVideo />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/tournaments">Смотреть турниры</Link>
            </Button>
            {!user ? (
              <>
                <Button asChild size="lg" variant="outline">
                  <Link to="/register">Создать аккаунт</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/login">Войти</Link>
                </Button>
              </>
            ) : null}
          </div>
          <BracketFrame className="rounded-xl" accentClassName="border-primary/40">
            <Card className="glass-panel overflow-hidden border-border/90">
              <CardContent className="grid gap-0 divide-y divide-border/60 p-0 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                {heroHighlights.map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.label} className="relative p-6">
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                        <Icon className="h-5 w-5" aria-hidden />
                      </div>
                      <p className="text-base font-semibold text-foreground">{item.label}</p>
                      <p className="mt-1.5 text-base leading-relaxed text-muted-foreground">{item.text}</p>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </BracketFrame>
        </div>

        <DeferredMount
          className="w-full shrink-0 lg:sticky lg:top-24 lg:max-w-md"
          fallback={
            <Card className="border-border/80 bg-card/70">
              <CardContent className="p-6 text-sm text-muted-foreground">Загрузка чата…</CardContent>
            </Card>
          }
        >
          <aside className="w-full">
            <Suspense fallback={<PageLoader message="Загрузка чата…" />}>
              <LazyRealtimeChat
                scope="global"
                title="Общий чат"
                description="Сообщения в реальном времени. Войдите, чтобы отображался ваш логин."
                className="max-h-[calc(100vh-8rem)]"
              />
            </Suspense>
          </aside>
        </DeferredMount>
      </div>
    </div>
  )
}
