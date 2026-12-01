'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * SEEH hero figure, in two acts:
 *  1. Signature intro — a starfield rushes in (warp) and settles into a twinkling night sky.
 *  2. The atom — a white nucleus inside an orange wireframe shell assembles, its orbits draw themselves in,
 *     and electrons start circling. Then it idles: slow rotation, twinkling stars, pointer parallax.
 * Dark "window into space" panel on the white page. Pauses off-screen; reduced-motion users get the final frame.
 */

const ORANGE = 0xe8773a
const INTRO = 1.6 // seconds of warp
const BUILD = 2.2 // seconds for the atom to assemble

const starVertex = /* glsl */ `
uniform float uTime; uniform float uWarp; uniform float uPixelRatio;
attribute float aSize; attribute float aSeed; attribute vec3 aColor;
varying vec3 vColor; varying float vAlpha;
void main(){
  vec3 p=position;
  // warp: stars start far behind and rush forward along z
  p.z += uWarp*60.0*(0.4+aSeed);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  float tw=0.75+0.25*sin(uTime*(1.2+aSeed*2.5)+aSeed*40.0);
  gl_PointSize=aSize*uPixelRatio*(1.0+uWarp*2.5)*(30.0/-mv.z);
  vColor=aColor; vAlpha=tw;
}`
const starFragment = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main(){
  float d=length(gl_PointCoord-0.5);
  if(d>0.5) discard;
  gl_FragColor=vec4(vColor, vAlpha*smoothstep(0.5,0.15,d));
}`

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3)

export function HeroScene({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      setFailed(true)
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(dpr)
    renderer.setClearColor(0x0a0a0a, 1)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400)
    camera.position.set(0, 0, 9)

    // ── 1. starfield
    const STARS = 4200
    const pos = new Float32Array(STARS * 3)
    const size = new Float32Array(STARS)
    const seed = new Float32Array(STARS)
    const col = new Float32Array(STARS * 3)
    const white = new THREE.Color(0xffffff)
    const warm = [new THREE.Color(0xff8a50), new THREE.Color(0xff5a3c), new THREE.Color(0xffc48a)]
    for (let i = 0; i < STARS; i++) {
      pos.set([(Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70, -8 - Math.random() * 45], i * 3)
      size[i] = Math.random() < 0.1 ? 3.2 + Math.random() * 2.2 : 1.3 + Math.random() * 1.6
      seed[i] = Math.random()
      const c = Math.random() < 0.06 ? warm[Math.floor(Math.random() * warm.length)] : white
      col.set([c.r, c.g, c.b], i * 3)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    starGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    const starUniforms = { uTime: { value: 0 }, uWarp: { value: 1 }, uPixelRatio: { value: dpr } }
    const stars = new THREE.Points(
      starGeo,
      new THREE.ShaderMaterial({ uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment, transparent: true, depthWrite: false }),
    )
    scene.add(stars)

    // ── 2. atom
    const atom = new THREE.Group()
    scene.add(atom)

    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 48), new THREE.MeshBasicMaterial({ color: 0xeeeeee }))
    atom.add(nucleus)
    const shell = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.55, 1)),
      new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.95 }),
    )
    atom.add(shell)

    type Orbit = { line: THREE.Line; count: number; curve: THREE.EllipseCurve; pivot: THREE.Group; electrons: { m: THREE.Mesh; t: number; speed: number }[] }
    const orbitDefs = [
      { a: 2.2, b: 1.05, rot: [0.25, 0.0, 0.35], color: ORANGE, opacity: 0.85, e: [{ c: 0xeeeeee, t: 0.1 }] },
      { a: 2.05, b: 0.75, rot: [0.1, 0.4, -0.55], color: ORANGE, opacity: 0.85, e: [{ c: ORANGE, t: 0.6 }] },
      { a: 2.4, b: 0.6, rot: [0.5, -0.3, 1.25], color: ORANGE, opacity: 0.6, e: [{ c: 0xeeeeee, t: 0.35 }] },
      { a: 1.35, b: 0.95, rot: [0.9, 0.2, 0.15], color: ORANGE, opacity: 0.85, e: [{ c: ORANGE, t: 0.8 }, { c: 0xeeeeee, t: 0.3 }] },
      { a: 2.3, b: 1.5, rot: [-0.35, 0.5, -0.2], color: ORANGE, opacity: 0.55, e: [{ c: 0xeeeeee, t: 0.15 }] },
      { a: 3.05, b: 2.35, rot: [0.45, -0.35, 0.5], color: 0x5a5a5a, opacity: 0.9, e: [{ c: 0xeeeeee, t: 0.55 }] },
    ]
    const orbits: Orbit[] = []
    const eGeo = new THREE.SphereGeometry(0.075, 20, 20)
    for (const d of orbitDefs) {
      const pivot = new THREE.Group()
      pivot.rotation.set(d.rot[0], d.rot[1], d.rot[2])
      const curve = new THREE.EllipseCurve(0, 0, d.a, d.b, 0, Math.PI * 2, false, 0)
      const pts = curve.getPoints(220).map((p) => new THREE.Vector3(p.x, p.y, 0))
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: d.opacity }))
      pivot.add(line)
      const electrons = d.e.map((e) => {
        const m = new THREE.Mesh(eGeo, new THREE.MeshBasicMaterial({ color: e.c }))
        pivot.add(m)
        return { m, t: e.t, speed: (0.035 + Math.random() * 0.03) * (Math.random() < 0.5 ? 1 : -1) }
      })
      atom.add(pivot)
      orbits.push({ line, count: pts.length, curve, pivot, electrons })
    }

    const placeElectron = (o: Orbit, e: { m: THREE.Mesh; t: number }) => {
      const p = o.curve.getPoint(((e.t % 1) + 1) % 1)
      e.m.position.set(p.x, p.y, 0)
    }

    // build progress 0..1 controls how much of the atom is visible
    const setBuild = (k: number) => {
      const s = easeOut(k * 1.6)
      nucleus.scale.setScalar(s)
      shell.scale.setScalar(s)
      ;(shell.material as THREE.LineBasicMaterial).opacity = 0.95 * s
      orbits.forEach((o, i) => {
        const local = easeOut((k - 0.15 - i * 0.07) * 1.9)
        o.line.geometry.setDrawRange(0, Math.floor(o.count * local))
        for (const e of o.electrons) {
          e.m.visible = local > 0.98
          placeElectron(o, e)
        }
      })
    }

    // ── sizing
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.position.z = w / h < 0.9 ? 11 : 9
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    // ── pointer parallax
    const target = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect()
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 0.6
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 0.4
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    const render = () => renderer.render(scene, camera)
    let raf = 0

    if (reduceMotion) {
      starUniforms.uWarp.value = 0
      atom.rotation.set(0.15, -0.3, 0)
      setBuild(1)
      render()
    } else {
      setBuild(0)
      const clock = new THREE.Clock()
      let started = 0
      const tick = () => {
        raf = requestAnimationFrame(tick)
        if (!visible) return
        const dt = Math.min(clock.getDelta(), 0.05)
        started += dt
        const t = clock.elapsedTime
        starUniforms.uTime.value = t
        // act 1: warp decelerates to rest
        starUniforms.uWarp.value = 1 - easeOut(started / INTRO)
        stars.rotation.z += dt * 0.004
        // act 2: atom assembles after the warp
        const k = Math.min(Math.max((started - INTRO * 0.75) / BUILD, 0), 1)
        if (k < 1) setBuild(k)
        else
          for (const o of orbits)
            for (const e of o.electrons) {
              e.t += dt * e.speed * 4
              placeElectron(o, e)
              e.m.visible = true
            }
        shell.rotation.y += dt * 0.35
        shell.rotation.x += dt * 0.12
        atom.rotation.y += (t * 0.08 + target.x - atom.rotation.y) * 0.04
        atom.rotation.x += (0.15 + target.y - atom.rotation.x) * 0.04
        stars.position.x += (-target.x * 0.8 - stars.position.x) * 0.03
        stars.position.y += (target.y * 0.6 - stars.position.y) * 0.03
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
    <div ref={mountRef} className={`relative overflow-hidden rounded-2xl bg-[#0a0a0a] ${className}`} aria-hidden="true">
      {failed && <div className="absolute inset-0 bg-[radial-gradient(circle,#2a1a10,#0a0a0a_70%)]" />}
    </div>
  )
}
