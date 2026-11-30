// Client-safe shape shared by the Insights pages (built-in articles + /admin editor posts).
export type Article = {
  slug: string
  title: string
  category: string
  date: string
  excerpt: string
  cover: { src: string; alt: string } | null
  body?: string[] // built-in articles (content/insights.ts)
  html?: string // editor posts, sanitised on save
}
