import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

const SupportFab = lazy(() => import('../ui/SupportFab').then((m) => ({ default: m.SupportFab })))
const SupportModal = lazy(() => import('../ui/SupportModal').then((m) => ({ default: m.SupportModal })))

type SupportContextValue = {
  openSupport: () => void
}

const SupportContext = createContext<SupportContextValue | null>(null)

export function useSupport() {
  const ctx = useContext(SupportContext)
  if (!ctx) {
    throw new Error('useSupport must be used within SupportProvider')
  }
  return ctx
}

type SupportProviderProps = {
  children: ReactNode
}

export function SupportProvider({ children }: SupportProviderProps) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const hideFab = location.pathname.startsWith('/admin')

  const openSupport = useCallback(() => setOpen(true), [])

  const value = useMemo(() => ({ openSupport }), [openSupport])

  return (
    <SupportContext.Provider value={value}>
      {children}
      {open ? (
        <Suspense fallback={null}>
          <SupportModal open={open} onOpenChange={setOpen} />
        </Suspense>
      ) : null}
      {hideFab ? null : (
        <Suspense fallback={null}>
          <SupportFab onOpen={openSupport} />
        </Suspense>
      )}
    </SupportContext.Provider>
  )
}
