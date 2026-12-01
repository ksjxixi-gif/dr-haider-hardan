'use client'

import dynamic from 'next/dynamic'

// three.js only loads in the browser and stays out of the initial bundle
const AtomPanel = dynamic(() => import('./AtomPanel').then((m) => m.AtomPanel), {
  ssr: false,
  loading: () => <div className="aspect-square w-full rounded-xl bg-[#0a0a0a]" />,
})

/** Hero visuals: the client's starfield first, then the animated atom — two separate panels. */
export function HeroPanels() {
  return (
    <div className="flex flex-col gap-5">
      {/* Client's animated starfield (from public/images/hero-starfield.gif), encoded to video so it loads ~4x lighter; looks identical. */}
      <video
        className="block aspect-[900/420] w-full rounded-xl bg-[#0a0a0a] object-cover"
        width={900}
        height={420}
        poster="/images/hero-starfield.webp"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      >
        <source src="/images/hero-starfield.webm" type="video/webm" />
        <source src="/images/hero-starfield.mp4" type="video/mp4" />
      </video>
      <AtomPanel className="mx-auto aspect-square w-full max-w-[600px] rounded-xl" />
    </div>
  )
}
