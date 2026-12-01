'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * Animated version of the client's atom figure: white nucleus inside an orange wireframe shell,
 * orange elliptical orbits plus one grey outer orbit, white and orange electrons travelling the orbits.
 * The shell spins and the atom turns slowly; slight pointer parallax. Pauses off-screen.
 */
const ORANGE = 0xe8773a

export function AtomPanel({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    } catch {
      setFailed(true)
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x0a0a0a, 1)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.set(0, 0, 9.6)

    const atom = new THREE.Group()
    scene.add(atom)

    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 48), new THREE.MeshBasicMaterial({ color: 0xeeeeee }))
    const shell = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.6, 1)),
      new THREE.LineBasicMaterial({ color: ORANGE }),
    )
    atom.add(nucleus, shell)

    const defs = [
      { a: 2.25, b: 1.6, rot: [0.15, 0.0, 0.2], color: ORANGE, op: 0.9, e: [[0xeeeeee, 0.12], [0xeeeeee, 0.62]] },
      { a: 2.05, b: 0.8, rot: [0.1, 0.35, 0.55], color: ORANGE, op: 0.9, e: [[ORANGE, 0.4]] },
      { a: 2.5, b: 0.55, rot: [0.4, -0.2, 1.35], color: ORANGE, op: 0.7, e: [[0xeeeeee, 0.3]] },
      { a: 1.15, b: 1.1, rot: [0.6, 0.2, 0.0], color: ORANGE, op: 0.9, e: [[ORANGE, 0.85], [0xeeeeee, 0.2]] },
      { a: 2.4, b: 0.7, rot: [-0.3, 0.45, -1.15], color: ORANGE, op: 0.55, e: [[ORANGE, 0.7]] },
      { a: 3.2, b: 2.55, rot: [0.4, -0.3, 0.55], color: 0x5c5c5c, op: 1, e: [[0xeeeeee, 0.05]] },
    ] as const

    const eGeo = new THREE.SphereGeometry(0.075, 20, 20)
    const electrons: { m: THREE.Mesh; curve: THREE.EllipseCurve; t: number; speed: number }[] = []
    for (const d of defs) {
      const pivot = new THREE.Group()
      pivot.rotation.set(d.rot[0], d.rot[1], d.rot[2])
      const curve = new THREE.EllipseCurve(0, 0, d.a, d.b, 0, Math.PI * 2, false, 0)
      const pts = curve.getPoints(240).map((p) => new THREE.Vector3(p.x, p.y, 0))
      pivot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: d.op })))
      for (const [c, t] of d.e) {
        const m = new THREE.Mesh(eGeo, new THREE.MeshBasicMaterial({ color: c }))
        pivot.add(m)
        electrons.push({ m, curve, t, speed: (0.05 + Math.random() * 0.06) * (Math.random() < 0.5 ? 1 : -1) })
      }
      atom.add(pivot)
    }
    const place = () => {
      for (const e of electrons) {
        const p = e.curve.getPoint(((e.t % 1) + 1) % 1)
        e.m.position.set(p.x, p.y, 0)
      }
    }
    place()

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    const target = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect()
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 0.5
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 0.35
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    const render = () => renderer.render(scene, camera)
    let raf = 0
    if (reduceMotion) render()
    else {
      const clock = new THREE.Clock()
      const tick = () => {
        raf = requestAnimationFrame(tick)
        if (!visible) return
        const dt = Math.min(clock.getDelta(), 0.05)
        const t = clock.elapsedTime
        for (const e of electrons) e.t += dt * e.speed
        place()
        shell.rotation.y += dt * 0.45
        shell.rotation.x += dt * 0.15
        atom.rotation.y += (Math.sin(t * 0.15) * 0.35 + target.x - atom.rotation.y) * 0.04
        atom.rotation.x += (Math.cos(t * 0.12) * 0.15 + target.y - atom.rotation.x) * 0.04
        render()
      }
      tick()
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh
        m.geometry?.dispose?.()
        const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.Material[]
        mats.forEach((x) => x.dispose())
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div ref={mountRef} aria-hidden="true" className={`relative overflow-hidden bg-[#0a0a0a] ${className}`}>
      {/* fallback: the client's still image */}
      {failed && <img src="/images/hero-atom.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
    </div>
  )
}
