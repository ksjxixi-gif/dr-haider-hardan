'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * SEEH hero figure — "the SEEH city": a miniature sustainable smart city that shows what SEEH does.
 *  • Clean energy: solar panels on the rooftops and wind turbines on the edge; amber energy pulses flow
 *    from the roofs into the central hub.
 *  • AI & smart buildings: the central AI hub sends blue data pulses out to every building; windows glow.
 *  • Health: trees and a green park.
 * The sun travels overhead and the shadows follow it. Pauses off-screen; static for reduced-motion users.
 */

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

function windowTextures() {
  const make = (wall: string, glass: string) => {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = wall
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = glass
    for (let y = 8; y < 64; y += 16) for (let x = 6; x < 64; x += 14) g.fillRect(x, y, 9, 8)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  return { map: make('#f8fafc', '#bfdbfe'), emissive: make('#000000', '#ffffff') }
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(251,191,36,0.9)')
  grad.addColorStop(0.35, 'rgba(251,146,60,0.35)')
  grad.addColorStop(1, 'rgba(251,146,60,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

type Pulse = { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number; speed: number }

export function HeroScene({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      setFailed(true)
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
    const camDir = new THREE.Vector3(10, 8, 10).normalize()
    const lookAt = new THREE.Vector3(0, 1.1, 0)

    // ── lights
    scene.add(new THREE.HemisphereLight(0xeaf2ff, 0xffffff, 1.5))
    const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.3)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(1024, 1024)
    Object.assign(sunLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 })
    sunLight.shadow.bias = -0.0006
    sunLight.shadow.radius = 4
    scene.add(sunLight, sunLight.target)

    // visible sun (does not rotate with the city)
    const sun = new THREE.Group()
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfbbf24 })))
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false }))
    glow.scale.setScalar(1.7)
    sun.add(glow)
    scene.add(sun)

    const city = new THREE.Group()
    scene.add(city)
    const rand = rng(11)

    // ── platform
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.4, 96), white)
    platform.position.y = -0.2
    platform.receiveShadow = true
    city.add(platform)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.022, 8, 192), new THREE.MeshBasicMaterial({ color: 0x1673e6, transparent: true, opacity: 0.45 }))
    rim.rotation.x = Math.PI / 2
    city.add(rim)

    // roads + roundabout
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 1 })
    for (const rot of [0, Math.PI / 2]) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.01, 0.46), roadMat)
      road.rotation.y = rot
      road.position.y = 0.006
      road.receiveShadow = true
      city.add(road)
    }
    const round = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.95, 48), roadMat)
    round.rotation.x = -Math.PI / 2
    round.position.y = 0.012
    city.add(round)

    // park
    const park = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), new THREE.MeshStandardMaterial({ color: 0xbbf7d0, roughness: 1 }))
    park.rotation.x = -Math.PI / 2
    park.position.set(-1.95, 0.008, 1.95)
    park.receiveShadow = true
    city.add(park)

    // ── trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 1 })
    const leafMats = [0x22c55e, 0x16a34a, 0x4ade80].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }))
    const trunkGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.2, 6)
    const crownGeo = new THREE.IcosahedronGeometry(0.17, 0)
    const addTree = (x: number, z: number, s = 1) => {
      const t = new THREE.Group()
      const trunk = new THREE.Mesh(trunkGeo, trunkMat)
      trunk.position.y = 0.1
      const crown = new THREE.Mesh(crownGeo, leafMats[Math.floor(rand() * 3)])
      crown.position.y = 0.3
      crown.castShadow = trunk.castShadow = true
      t.add(trunk, crown)
      t.position.set(x, 0, z)
      t.scale.setScalar(s)
      city.add(t)
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      addTree(-1.95 + Math.cos(a) * 0.62, 1.95 + Math.sin(a) * 0.62, 0.9 + rand() * 0.4)
    }
    addTree(-1.95, 1.95, 1.3)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + 0.1
      const x = Math.cos(a) * 3.95
      const z = Math.sin(a) * 3.95
      if (Math.abs(x) < 0.4 || Math.abs(z) < 0.4) continue
      addTree(x, z, 0.75 + rand() * 0.35)
    }

    // ── buildings
    const tex = windowTextures()
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 })
    const sideMats = new Map<number, THREE.MeshStandardMaterial>()
    const sideMat = (h: number) => {
      const key = Math.round(h * 10)
      if (!sideMats.has(key)) {
        const map = tex.map.clone()
        const em = tex.emissive.clone()
        map.repeat.set(1, Math.max(1, Math.round(h / 0.32)))
        em.repeat.copy(map.repeat)
        map.needsUpdate = em.needsUpdate = true
        sideMats.set(key, new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0x60a5fa, emissiveIntensity: 0.35, roughness: 0.55 }))
      }
      return sideMats.get(key)!
    }
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3, metalness: 0.4 })
    const panelGeo = new THREE.BoxGeometry(0.24, 0.02, 0.44)

    const roofs: { pos: THREE.Vector3; solar: boolean; h: number }[] = []
    const STEP = 0.95
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const x = i * STEP
        const z = j * STEP
        const d = Math.hypot(x, z)
        if (i === 0 || j === 0 || d > 3.45) continue // roads, edge
        if (Math.hypot(x + 1.95, z - 1.95) < 1.2) continue // park
        if (rand() < 0.12) {
          addTree(x, z, 1.1)
          continue
        }
        const w = 0.5 + rand() * 0.2
        const dd = 0.5 + rand() * 0.2
        const h = Math.max(0.45, 0.5 + (1 - d / 3.6) * 1.9 + (rand() - 0.5) * 0.7)
        const m = [sideMat(h), sideMat(h), roofMat, roofMat, sideMat(h), sideMat(h)]
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m)
        b.position.set(x, h / 2, z)
        b.castShadow = b.receiveShadow = true
        city.add(b)
        const solar = rand() < 0.62
        if (solar) {
          for (const off of [-0.13, 0.13]) {
            const p = new THREE.Mesh(panelGeo, panelMat)
            p.position.set(x + off, h + 0.06, z)
            p.rotation.x = -0.45
            p.castShadow = true
            city.add(p)
          }
        }
        roofs.push({ pos: new THREE.Vector3(x, h + 0.08, z), solar, h })
      }
    }

    // ── AI hub (centre)
    const hub = new THREE.Group()
    const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.3, 32), white)
    hubBase.position.y = 0.15
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 2.9, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }))
    tower.position.y = 1.75
    hubBase.castShadow = tower.castShadow = true
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.3, 1),
      new THREE.MeshStandardMaterial({ color: 0x1673e6, emissive: 0x1673e6, emissiveIntensity: 0.8, roughness: 0.3, flatShading: true }),
    )
    core.position.y = 3.45
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 8, 96), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
    coreRing.position.y = 3.45
    coreRing.rotation.x = Math.PI / 2.4
    hub.add(hubBase, tower, core, coreRing)
    city.add(hub)
    const hubTop = new THREE.Vector3(0, 3.45, 0)
    const hubFoot = new THREE.Vector3(0, 0.35, 0)

    // ── wind turbines
    const rotors: THREE.Group[] = []
    for (const deg of [35, 155, 275]) {
      const a = (deg * Math.PI) / 180
      const t = new THREE.Group()
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 2.3, 12), white)
      pole.position.y = 1.15
      const nac = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.22), white)
      nac.position.y = 2.32
      const rotor = new THREE.Group()
      rotor.position.set(0, 2.32, 0.13)
      for (let k = 0; k < 3; k++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.02), white)
        blade.position.y = 0.42
        const holder = new THREE.Group()
        holder.rotation.z = (k * Math.PI * 2) / 3
        holder.add(blade)
        blade.castShadow = true
        rotor.add(holder)
      }
      pole.castShadow = nac.castShadow = true
      t.add(pole, nac, rotor)
      t.position.set(Math.cos(a) * 3.7, 0, Math.sin(a) * 3.7)
      t.lookAt(0, 0, 0)
      t.rotateY(Math.PI)
      city.add(t)
      rotors.push(rotor)
    }

    // ── flows: energy (amber, roofs → hub) and data (blue, hub → buildings)
    const pulses: Pulse[] = []
    const pulseGeo = new THREE.SphereGeometry(0.055, 12, 12)
    const addFlow = (from: THREE.Vector3, to: THREE.Vector3, color: number, lift: number, speed: number) => {
      const mid = from.clone().add(to).multiplyScalar(0.5)
      mid.y = Math.max(from.y, to.y) + lift
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to)
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.32 }),
      )
      city.add(line)
      for (let k = 0; k < 2; k++) {
        const mesh = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color }))
        city.add(mesh)
        pulses.push({ mesh, curve, t: rand() + k * 0.5, speed })
      }
    }
    const solarRoofs = roofs.filter((r) => r.solar).sort(() => rand() - 0.5).slice(0, 7)
    for (const r of solarRoofs) addFlow(r.pos, hubFoot, 0xf59e0b, 0.9, 0.22 + rand() * 0.1)
    const dataRoofs = [...roofs].sort((a, b) => b.h - a.h).filter((_, i) => i % 2 === 0).slice(0, 9)
    for (const r of dataRoofs) addFlow(hubTop, r.pos, 0x1673e6, 0.7, 0.28 + rand() * 0.12)

    // ── sizing (keep the whole platform in frame at any aspect)
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      const dist = w / h < 0.9 ? 21 : 17.5
      camera.position.copy(camDir).multiplyScalar(dist).add(new THREE.Vector3(0, 0.6, 0))
      camera.lookAt(lookAt)
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    // ── pointer parallax
    const target = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect()
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 0.5
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 0.12
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    const placeSun = (t: number) => {
      const a = 0.9 + t * 0.08
      sun.position.set(Math.cos(a) * 4.0, 4.5 + Math.sin(t * 0.08) * 0.25, Math.sin(a) * 4.0 - 1.5)
      sunLight.position.copy(sun.position).multiplyScalar(2)
    }

    const clock = new THREE.Clock()
    let raf = 0
    let spin = -0.35
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) return
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime
      spin += dt * 0.05
      city.rotation.y += (spin + target.x - city.rotation.y) * 0.05
      city.rotation.x += (target.y - city.rotation.x) * 0.05
      for (const r of rotors) r.rotation.z += dt * 2.4
      core.rotation.y += dt * 0.8
      core.rotation.x += dt * 0.3
      coreRing.rotation.z += dt * 0.9
      ;(core.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.65 + Math.sin(t * 2.2) * 0.2
      for (const p of pulses) {
        p.t = (p.t + dt * p.speed) % 1
        p.mesh.position.copy(p.curve.getPoint(p.t))
        p.mesh.scale.setScalar(0.6 + Math.sin(p.t * Math.PI) * 0.6)
      }
      placeSun(t)
      renderer.render(scene, camera)
    }

    if (reduceMotion) {
      city.rotation.y = spin
      placeSun(0)
      for (const p of pulses) p.mesh.position.copy(p.curve.getPoint(p.t))
      renderer.render(scene, camera)
    } else tick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh
        m.geometry?.dispose?.()
        const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.Material[]
        for (const mat of mats) {
          const mm = mat as THREE.MeshStandardMaterial
          mm.map?.dispose()
          mm.emissiveMap?.dispose()
          mat.dispose()
        }
      })
      tex.map.dispose()
      tex.emissive.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div ref={mountRef} className={`relative ${className}`} aria-hidden="true">
      {failed && <div className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle_at_40%_35%,#fde68a,#bae6fd_55%,#fff)]" />}
    </div>
  )
}
