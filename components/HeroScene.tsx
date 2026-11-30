'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * SEEH hero figure: an amber "sun" core (energy) inside a blue geodesic network shell (AI),
 * circled by three orbits for energy, intelligence and health, each carrying a satellite.
 * Pure three.js, built for a white background. Pauses off-screen, respects reduced motion.
 */
export function HeroScene({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      setFailed(true)
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0, 11.5)

    // lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.9))
    const key = new THREE.DirectionalLight(0xffffff, 1.6)
    key.position.set(4, 5, 6)
    scene.add(key)
    const warm = new THREE.PointLight(0xffa340, 18, 10)
    warm.position.set(0, 0, 0)
    scene.add(warm)

    const root = new THREE.Group()
    scene.add(root)

    // 1. energy core — faceted amber icosahedron
    const coreGeo = new THREE.IcosahedronGeometry(1.05, 1)
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf97316, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.1, flatShading: true })
    const core = new THREE.Mesh(coreGeo, coreMat)
    root.add(core)

    // 2. AI shell — geodesic wireframe + node points
    const shellGeo = new THREE.IcosahedronGeometry(2.05, 2)
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(shellGeo),
      new THREE.LineBasicMaterial({ color: 0x1673e6, transparent: true, opacity: 0.35 }),
    )
    root.add(edges)
    const nodes = new THREE.Points(
      shellGeo,
      new THREE.PointsMaterial({ color: 0x0a1b3d, size: 0.07, sizeAttenuation: true }),
    )
    root.add(nodes)

    // 3. orbits — energy (amber), AI (blue), health (green)
    const orbitDefs = [
      { color: 0xf59e0b, radius: 2.85, tilt: [1.15, 0.2, 0], speed: 0.55 },
      { color: 0x1673e6, radius: 3.2, tilt: [0.35, -0.9, 0.3], speed: -0.4 },
      { color: 0x16a34a, radius: 3.55, tilt: [-0.5, 0.6, -0.4], speed: 0.3 },
    ]
    const satellites: { pivot: THREE.Group; speed: number }[] = []
    for (const o of orbitDefs) {
      const g = new THREE.Group()
      g.rotation.set(o.tilt[0], o.tilt[1], o.tilt[2])
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(o.radius, 0.012, 8, 160),
        new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.55 }),
      )
      g.add(ring)
      const pivot = new THREE.Group()
      const sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 24, 24),
        new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.3, emissive: o.color, emissiveIntensity: 0.25 }),
      )
      sat.position.x = o.radius
      pivot.add(sat)
      pivot.rotation.z = Math.random() * Math.PI * 2
      g.add(pivot)
      root.add(g)
      satellites.push({ pivot, speed: o.speed })
    }

    // sizing
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      // keep the figure fully visible on narrow screens
      camera.position.z = w / h < 0.9 ? 13.5 : 11.5
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    // pointer parallax
    const target = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect()
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 0.6
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 0.4
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    // only animate while visible
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    const clock = new THREE.Clock()
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) return
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime
      if (!reduceMotion) {
        core.rotation.y += dt * 0.35
        core.rotation.x += dt * 0.12
        core.scale.setScalar(1 + Math.sin(t * 1.6) * 0.03)
        edges.rotation.y -= dt * 0.08
        nodes.rotation.y -= dt * 0.08
        for (const s of satellites) s.pivot.rotation.z += dt * s.speed
        root.rotation.y += (target.x - root.rotation.y) * 0.04
        root.rotation.x += (target.y - root.rotation.x) * 0.04
      }
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh
        m.geometry?.dispose?.()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose?.()
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div ref={mountRef} className={`relative ${className}`} aria-hidden="true">
      {failed && <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,#fde68a,#fff_65%)]" />}
    </div>
  )
}
