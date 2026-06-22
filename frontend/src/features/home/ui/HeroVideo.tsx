import { Play } from 'lucide-react'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/button'

const heroVideoOverride = import.meta.env.VITE_HOME_HERO_VIDEO_URL as string | undefined
const heroVideoSrc = heroVideoOverride?.trim() || '/videos/hero.mp4'

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [active, setActive] = useState(false)

  const startPlayback = () => {
    setActive(true)
    requestAnimationFrame(() => {
      const el = videoRef.current
      if (!el) return
      el.muted = true
      void el.play().catch(() => {})
    })
  }

  return (
    <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-[inherit] bg-gradient-to-br from-violet-100/80 via-background to-fuchsia-100/70">
      {active ? (
        <video
          ref={videoRef}
          className="h-full w-full select-none object-cover"
          muted
          autoPlay
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          aria-label="Демо-видео без звука"
          onContextMenu={(e) => e.preventDefault()}
        >
          <source src={heroVideoSrc} type="video/mp4" />
        </video>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="max-w-sm text-sm text-muted-foreground sm:text-base">
            Короткое демо турнирной платформы. Видео загружается только по нажатию.
          </p>
          <Button type="button" size="lg" variant="outline" className="gap-2" onClick={startPlayback}>
            <Play className="h-4 w-4" aria-hidden />
            Смотреть демо
          </Button>
        </div>
      )}
    </div>
  )
}
