'use client'

import { useEffect, useRef } from 'react'

/**
 * Animated version of the client's starfield: near-black sky, dense white stars with a few
 * orange-red ones. Stars twinkle and drift slowly in three depth layers.
 * Plain 2D canvas, pauses off-screen, static for reduced-motion users.
 */
export function StarfieldPanel({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    type Star = { x: number; y: number; r: number; layer: number; color: string; phase: number; speed: number }
    let stars: Star[] = []
    let w = 0
    let h = 0
    let dpr = 1

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round((w * h) / 95) // density of the reference image
      stars = Array.from({ length: count }, () => {
        const layer = Math.random() < 0.6 ? 0 : Math.random() < 0.75 ? 1 : 2
        const warm = Math.random() < 0.035
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: layer === 2 ? 0.9 + Math.random() * 0.8 : layer === 1 ? 0.55 + Math.random() * 0.45 : 0.3 + Math.random() * 0.35,
          layer,
          color: warm ? (Math.random() < 0.5 ? '255,110,70' : '255,150,90') : '255,255,255',
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 2.2,
        }
      })
    }

    const drift = [2, 5, 10] // px per second, per layer
    let t = 0
    const draw = () => {
      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, w, h)
      for (const s of stars) {
        const tw = reduceMotion ? 0.9 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase)
        let x = s.x - (reduceMotion ? 0 : t * drift[s.layer])
        x = ((x % w) + w) % w
        ctx.globalAlpha = Math.max(0.15, tw) * (s.layer === 0 ? 0.75 : 1)
        ctx.fillStyle = `rgb(${s.color})`
        ctx.beginPath()
        ctx.arc(x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    build()
    const ro = new ResizeObserver(() => {
      build()
      draw()
    })
    ro.observe(canvas)

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!visible) return
      t += dt
      draw()
    }
    if (reduceMotion) draw()
    else raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={`block bg-[#0a0a0a] ${className}`} />
}
