import 'server-only'
import { insights } from '@/content/insights'
import { getPublishedPosts } from './posts'

// One list of articles for the site: the built-in ones from content/insights.ts
// plus everything published from the /admin editor (an editor post with the same slug wins).

export type Article = {
  slug: string
  title: string
  category: string
  date: string
  excerpt: string
  cover: { src: string; alt: string } | null
  body?: string[] // built-in articles
  html?: string // editor articles (already sanitised on save)
}

export async function getArticles(): Promise<Article[]> {
  const cms: Article[] = (await getPublishedPosts()).map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    date: p.date,
    excerpt: p.excerpt,
    cover: p.cover ? { src: p.cover.url, alt: p.cover.alt } : null,
    html: p.html,
  }))
  const taken = new Set(cms.map((a) => a.slug))
  const builtIn: Article[] = insights
    .filter((i) => !taken.has(i.slug))
    .map((i) => ({ slug: i.slug, title: i.title, category: i.category, date: i.date, excerpt: i.excerpt, cover: i.cover ? { src: i.cover.src, alt: i.cover.alt } : null, body: i.body }))
  return [...cms, ...builtIn].sort((a, b) => b.date.localeCompare(a.date))
}

export async function getArticle(slug: string) {
  return (await getArticles()).find((a) => a.slug === slug) ?? null
}
