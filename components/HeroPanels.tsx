'use client'

import dynamic from 'next/dynamic'
import { StarfieldPanel } from './StarfieldPanel'

// three.js only loads in the browser and stays out of the initial bundle
const AtomPanel = dynamic(() => import('./AtomPanel').then((m) => m.AtomPanel), {
  ssr: false,
  loading: () => <div className="aspect-square w-full rounded-xl bg-[#0a0a0a]" />,
})

/** Hero visuals: the starfield first, then the atom — two separate animated panels. */
export function HeroPanels() {
  return (
    <div className="flex flex-col gap-5">
      <StarfieldPanel className="aspect-[900/420] w-full rounded-xl" />
      <AtomPanel className="mx-auto aspect-square w-full max-w-[600px] rounded-xl" />
    </div>
  )
}
