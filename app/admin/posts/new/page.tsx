import { requireAdmin } from '@/lib/auth'
import { PostEditor } from '@/components/admin/PostEditor'

export const dynamic = 'force-dynamic'

export default async function NewPost() {
  await requireAdmin()
  const today = new Date().toISOString().slice(0, 10)
  return (
    <PostEditor
      isNew
      initial={{ slug: '', title: '', category: 'Innovation', excerpt: '', date: today, cover: null, html: '', status: 'draft' }}
    />
  )
}
