'use client'

import dynamic from 'next/dynamic'

// three.js only runs in the browser; keep it out of the server bundle and initial JS.
export const HeroScene = dynamic(() => import('./HeroScene').then((m) => m.HeroScene), {
  ssr: false,
  loading: () => <div className="mx-auto aspect-square w-full max-w-[640px] rounded-2xl bg-[#0a0a0a] lg:max-w-none" />,
})
