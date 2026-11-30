import Link from 'next/link'
import { Mail, MapPin } from 'lucide-react'
import { nav, site } from '@/content/site'
import { Logo } from './ui'
import { SocialButtons } from './icons'

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="wrap grid gap-12 py-16 md:grid-cols-2 md:py-20 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div>
          <Link href="/" aria-label="SEEH home">
            <Logo />
          </Link>
          <p className="mt-6 max-w-xs text-[15px] leading-7 text-body">
            Turning ideas into sustainable real-world solutions across clean energy, AI and health.
          </p>
          <div className="mt-6">
            <SocialButtons />
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-500">Explore</p>
          <ul className="mt-5 space-y-3 text-[15px] text-body">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-ink">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-500">Work with us</p>
          <ul className="mt-5 space-y-3 text-[15px] text-body">
            <li><Link href="/investment" className="hover:text-ink">Investment opportunities</Link></li>
            <li><Link href="/partnerships" className="hover:text-ink">Strategic partnerships</Link></li>
            <li><Link href="/contact?topic=nda" className="hover:text-ink">Request NDA briefing</Link></li>
            <li><Link href="/contact?topic=media" className="hover:text-ink">Media enquiries</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-500">Get in touch</p>
          <ul className="mt-5 space-y-4 text-[15px] text-body">
            <li>
              <a href={`mailto:${site.email}`} className="flex items-center gap-3 hover:text-ink">
                <Mail size={18} className="text-brand" aria-hidden /> {site.email}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <MapPin size={18} className="text-brand" aria-hidden /> {site.location}
            </li>
          </ul>
          <Link href="/contact" className="btn btn-primary mt-7 !h-11 !px-5 !text-[15px]">Contact us</Link>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-2 py-6 text-sm text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} SEEH, Sustainability, Entrepreneurship, Energy &amp; Health. All rights reserved.</p>
          <p>Founded by {site.founder}</p>
        </div>
      </div>
    </footer>
  )
}
