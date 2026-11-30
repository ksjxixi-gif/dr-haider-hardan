import type { MetadataRoute } from 'next'
import { site } from '@/content/site'
import { projects } from '@/content/projects'
import { getArticles } from '@/lib/articles'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getArticles()
  const pages = ['', '/about', '/innovation', '/projects', '/investment', '/partnerships', '/insights', '/contact']
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}`, changeFrequency: 'monthly' as const, priority: p === '' ? 1 : 0.8 })),
    ...projects.map((p) => ({ url: `${site.url}/projects/${p.slug}`, priority: 0.6 })),
    ...articles.map((i) => ({ url: `${site.url}/insights/${i.slug}`, lastModified: i.date, priority: 0.6 })),
  ]
}
