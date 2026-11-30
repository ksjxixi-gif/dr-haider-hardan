'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * SEEH hero figure — a living energy orb.
 *  • Core: noise-displaced sphere, shaded with flowing brand colours (sun amber → AI blue, a touch of leaf green)
 *    and a glossy fresnel rim.
 *  • Data field: ~3k particles swirling on a spherical shell around it.
 *  • Orbit: a dotted amber ring.
 * Pointer adds parallax and "energises" the surface. Pauses off-screen; static for reduced-motion users.
 */

// Ashima 3D simplex noise (MIT)
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`

const orbVertex = /* glsl */ `
uniform float uTime; uniform float uAmp;
varying vec3 vNormal; varying vec3 vView; varying float vDisp; varying vec3 vPos;
${NOISE}
float field(vec3 p){ return snoise(p*0.75+uTime*0.16)*0.8 + snoise(p*1.5-uTime*0.12)*0.2; }
void main(){
  vec3 p=position; vec3 n=normalize(normal);
  float d=field(p)*uAmp;
  vec3 displaced=p+n*d;
  // recompute normal from neighbours so lighting follows the morphing surface
  vec3 t=normalize(cross(n,vec3(0.0,1.0,0.0)+vec3(0.0001)));
  vec3 b=normalize(cross(n,t)); float e=0.02;
  vec3 pt=p+t*e; vec3 pb=p+b*e;
  pt+=normalize(pt)*field(pt)*uAmp; pb+=normalize(pb)*field(pb)*uAmp;
  vec3 nn=normalize(cross(pt-displaced,pb-displaced));
  if(dot(nn,n)<0.0) nn=-nn;
  vec4 mv=modelViewMatrix*vec4(displaced,1.0);
  vNormal=normalize(normalMatrix*nn); vView=normalize(-mv.xyz); vDisp=d; vPos=displaced;
  gl_Position=projectionMatrix*mv;
}`

const orbFragment = /* glsl */ `
uniform float uTime;
varying vec3 vNormal; varying vec3 vView; varying float vDisp; varying vec3 vPos;
${NOISE}
void main(){
  vec3 amber=vec3(0.98,0.70,0.18); vec3 orange=vec3(0.98,0.45,0.09);
  vec3 blue=vec3(0.09,0.45,0.90);  vec3 sky=vec3(0.36,0.78,0.98); vec3 leaf=vec3(0.22,0.75,0.45);
  float flow=snoise(vPos*0.7+vec3(0.0,uTime*0.15,0.0));
  float k=smoothstep(-1.3,1.3,vPos.y*0.45+flow*0.55+vDisp*1.0);
  vec3 warm=mix(orange,amber,smoothstep(0.0,0.5,k)); vec3 cool=mix(sky,blue,smoothstep(0.5,1.0,k));
  vec3 col=mix(warm,cool,smoothstep(0.25,0.8,k));
  col=mix(col,leaf,smoothstep(0.55,0.9,snoise(vPos*1.3-uTime*0.1))*0.35);
  vec3 L=normalize(vec3(0.5,0.8,0.6));
  float diff=0.55+0.45*max(dot(vNormal,L),0.0);
  float spec=pow(max(dot(reflect(-L,vNormal),vView),0.0),36.0);
  float fres=pow(1.0-max(dot(vNormal,vView),0.0),2.6);
  vec3 c=col*diff + spec*0.55 + fres*vec3(0.85,0.93,1.0)*0.75;
  gl_FragColor=vec4(c,1.0);
}`

const dotVertex = /* glsl */ `
uniform float uTime; uniform float uSize; uniform float uPixelRatio;
attribute float aSeed; attribute float aScale;
varying float vAlpha;
${NOISE}
void main(){
  vec3 p=position;
  float a=uTime*0.06*(0.6+aSeed);
  float s=sin(a), c=cos(a);
  p.xz=mat2(c,-s,s,c)*p.xz;
  p+=normalize(p)*snoise(p*0.6+uTime*0.2+aSeed*10.0)*0.25;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*uPixelRatio*(10.0/-mv.z);
  vAlpha=0.15+0.45*aSeed;
}`

const dotFragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main(){
  float d=length(gl_PointCoord-0.5);
  if(d>0.5) discard;
  gl_FragColor=vec4(uColor, vAlpha*smoothstep(0.5,0.2,d));
}`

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
    const dpr = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(dpr)
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    camera.position.set(0, 0, 10)

    const root = new THREE.Group()
    scene.add(root)

    // ── core orb
    const orbUniforms = { uTime: { value: 0 }, uAmp: { value: 0.12 } }
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.55, 48),
      new THREE.ShaderMaterial({ uniforms: orbUniforms, vertexShader: orbVertex, fragmentShader: orbFragment }),
    )
    root.add(orb)

    // ── particle data field (fibonacci sphere shell with jitter)
    const COUNT = 2200
    const pos = new Float32Array(COUNT * 3)
    const seed = new Float32Array(COUNT)
    const scale = new Float32Array(COUNT)
    const golden = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      const th = golden * i
      const R = 2.35 + (Math.random() - 0.5) * 0.7
      pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3)
      seed[i] = Math.random()
      scale[i] = 0.6 + Math.random() * 1.2
    }
    const dotGeo = new THREE.BufferGeometry()
    dotGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    dotGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    dotGeo.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))
    const dotUniforms = { uTime: { value: 0 }, uSize: { value: 2.0 }, uPixelRatio: { value: dpr }, uColor: { value: new THREE.Color(0x1d4e9e) } }
    const dots = new THREE.Points(
      dotGeo,
      new THREE.ShaderMaterial({ uniforms: dotUniforms, vertexShader: dotVertex, fragmentShader: dotFragment, transparent: true, depthWrite: false }),
    )
    root.add(dots)

    // ── dotted orbit ring
    const RING = 180
    const ringPos = new Float32Array(RING * 3)
    for (let i = 0; i < RING; i++) {
      const a = (i / RING) * Math.PI * 2
      ringPos.set([Math.cos(a) * 2.95, 0, Math.sin(a) * 2.95], i * 3)
    }
    const ringGeo = new THREE.BufferGeometry()
    ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3))
    const ring = new THREE.Points(ringGeo, new THREE.PointsMaterial({ color: 0xf59e0b, size: 0.05, sizeAttenuation: true }))
    const ringPivot = new THREE.Group()
    ringPivot.rotation.set(1.2, 0, 0.35)
    ringPivot.add(ring)
    root.add(ringPivot)

    // satellite riding the ring
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), new THREE.MeshBasicMaterial({ color: 0xf97316 }))
    ringPivot.add(sat)

    // ── sizing
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.position.z = w / h < 0.9 ? 13 : 10.8
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    // ── pointer: parallax + energise
    const target = { x: 0, y: 0, energy: 0 }
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect()
      const nx = (e.clientX - r.left) / r.width - 0.5
      const ny = (e.clientY - r.top) / r.height - 0.5
      target.x = nx * 0.5
      target.y = ny * 0.35
      target.energy = Math.max(0, 1 - Math.hypot(nx, ny) * 1.6)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    const clock = new THREE.Clock()
    let raf = 0
    let energy = 0
    const render = () => renderer.render(scene, camera)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) return
      const t = clock.getElapsedTime()
      energy += (target.energy - energy) * 0.05
      orbUniforms.uTime.value = t
      orbUniforms.uAmp.value = 0.11 + energy * 0.12
      dotUniforms.uTime.value = t
      orb.rotation.y = t * 0.12
      ring.rotation.y = -t * 0.15
      const sa = t * 0.5
      sat.position.set(Math.cos(sa) * 2.95, 0, Math.sin(sa) * 2.95)
      root.rotation.y += (target.x - root.rotation.y) * 0.04
      root.rotation.x += (target.y - root.rotation.x) * 0.04
      render()
    }
    if (reduceMotion) {
      orbUniforms.uTime.value = 4
      dotUniforms.uTime.value = 4
      sat.position.set(3.15, 0, 0)
      render()
    } else tick()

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
      {/* soft contact shadow to ground the orb on white */}
      <div className="pointer-events-none absolute bottom-[8%] left-1/2 h-[7%] w-[46%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(10,27,61,0.16),transparent)] blur-md" />
      {failed && <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#fde68a,#f59e0b_45%,#1673e6)]" />}
    </div>
  )
}
