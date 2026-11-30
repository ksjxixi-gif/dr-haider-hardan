import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getArticle, getArticles } from '@/lib/articles'
import { ArticleContent } from './ArticleContent'

export const revalidate = 300
export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: PageProps<'/insights/[slug]'>): Promise<Metadata> {
  const a = await getArticle((await params).slug)
  if (!a) return {}
  return {
    title: a.title,
    description: a.excerpt,
    openGraph: { type: 'article', title: a.title, description: a.excerpt, images: a.cover ? [{ url: a.cover.src }] : undefined },
  }
}

export default async function Article({ params }: PageProps<'/insights/[slug]'>) {
  const a = await getArticle((await params).slug)
  if (!a) notFound()
  return <ArticleContent article={a} />
}
