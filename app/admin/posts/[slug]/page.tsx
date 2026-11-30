import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { getPost } from '@/lib/posts'
import { PostEditor } from '@/components/admin/PostEditor'

export const dynamic = 'force-dynamic'

export default async function EditPost({ params }: PageProps<'/admin/posts/[slug]'>) {
  await requireAdmin()
  const post = await getPost((await params).slug)
  if (!post) notFound()
  const { updatedAt: _u, ...initial } = post
  return <PostEditor initial={initial} isNew={false} />
}
