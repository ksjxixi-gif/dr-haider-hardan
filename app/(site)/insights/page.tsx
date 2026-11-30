import type { Metadata } from 'next'
import { getArticles } from '@/lib/articles'
import { InsightsContent } from './InsightsContent'

export const metadata: Metadata = {
  title: 'News & Insights',
  description: 'Articles and perspectives from Dr. Haider N. Hardan on clean energy, AI, health and the business of innovation.',
}

export const revalidate = 300

export default async function Insights() {
  return <InsightsContent articles={await getArticles()} />
}
