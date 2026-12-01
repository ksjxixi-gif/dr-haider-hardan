'use client'

import { site } from '@/content/site'
import { useLang } from './LanguageProvider'
export function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  )
}

export function XIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  )
}

export function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function FacebookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.46A21 21 0 0 0 14.27 4.3c-2.3 0-3.87 1.4-3.87 3.98v2.22H7.8v3h2.6V21h3.1z" />
    </svg>
  )
}


export type SocialGroup = 'pro' | 'personal'

export const socialLinks = [
  { href: site.socials.linkedin, label: 'LinkedIn', handle: 'Dr. Haider N. Hardan', Icon: LinkedInIcon, group: 'pro' as SocialGroup },
  { href: site.socials.x, label: 'X', handle: '@DrHaiderHardan1', Icon: XIcon, group: 'pro' as SocialGroup },
  { href: site.socials.instagram, label: 'Instagram', handle: '@drhaiderhardan', Icon: InstagramIcon, group: 'personal' as SocialGroup },
  { href: site.socials.facebook, label: 'Facebook', handle: 'Dr. Haider Hardan', Icon: FacebookIcon, group: 'personal' as SocialGroup },
]

export const socialGroupLabel = (g: SocialGroup, isAr: boolean) =>
  g === 'pro'
    ? isAr
      ? 'الحسابات المهنية'
      : 'Professional'
    : isAr
      ? 'حسابات د. حيدر الشخصية وعيادة الأسنان'
      : 'Dr. Haider’s personal & dental practice'

/** Social links, split into the professional (SEEH / business) and personal + dental-practice accounts. */
export function SocialButtons({ dark = false, withLabel = false }: { dark?: boolean; withLabel?: boolean }) {
  const { isAr } = useLang()
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4">
      {(['pro', 'personal'] as SocialGroup[]).map((g) => (
        <div key={g}>
          <p className={`mb-2 text-xs font-medium ${dark ? 'text-white/70' : 'text-body'}`}>{socialGroupLabel(g, isAr)}</p>
          <div className="flex flex-wrap gap-2.5">
            {socialLinks
              .filter((l) => l.group === g)
              .map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={withLabel ? undefined : `${label} (${socialGroupLabel(g, isAr)})`}
                  className={`flex h-11 items-center justify-center gap-2.5 rounded-full text-sm font-medium transition-colors ${withLabel ? 'px-4' : 'w-11'} ${
                    dark ? 'bg-white/10 text-white hover:bg-white/20' : 'border border-line bg-white text-ink hover:border-brand hover:text-brand'
                  }`}
                >
                  <Icon size={17} />
                  {withLabel && label}
                </a>
              ))}
          </div>
        </div>
      ))}
    </div>
  )
}
