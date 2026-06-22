import { useEffect, useRef, useState, type ReactNode } from 'react'

type DeferredMountProps = {
  children: ReactNode
  rootMargin?: string
  idleTimeoutMs?: number
  className?: string
  fallback?: ReactNode
}

/** Mount children after idle or when scrolled near — keeps heavy widgets off the critical path. */
export function DeferredMount({
  children,
  rootMargin = '240px',
  idleTimeoutMs = 2000,
  className,
  fallback = null,
}: DeferredMountProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (mounted) return

    let cancelled = false
    const mount = () => {
      if (!cancelled) setMounted(true)
    }

    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          mount()
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(el)

    const idleId =
      typeof requestIdleCallback !== 'undefined'
        ? requestIdleCallback(() => mount(), { timeout: idleTimeoutMs })
        : window.setTimeout(mount, idleTimeoutMs)

    return () => {
      cancelled = true
      observer.disconnect()
      if (typeof requestIdleCallback !== 'undefined' && typeof cancelIdleCallback !== 'undefined') {
        cancelIdleCallback(idleId as number)
      } else {
        clearTimeout(idleId as number)
      }
    }
  }, [mounted, rootMargin, idleTimeoutMs])

  return (
    <div ref={ref} className={className}>
      {mounted ? children : fallback}
    </div>
  )
}
