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
      {/* Client's starfield, shown as-is. To use the animated GIF: put it at public/images/hero-starfield.gif and change src below. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/hero-starfield.webp" alt="" width={900} height={420} className="block aspect-[900/420] w-full rounded-xl bg-[#0a0a0a] object-cover" />
      <AtomPanel className="mx-auto aspect-square w-full max-w-[600px] rounded-xl" />
    </div>
  )
}
