import Link from 'next/link'
import { ExternalLink, FilePlus2, LogOut, PenLine } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { blobConfigured, getAllPosts } from '@/lib/posts'
import { Logo } from '@/components/ui'
import { logout } from './actions'

export const dynamic = 'force-dynamic'

export default async function AdminHome() {
  await requireAdmin()
  const posts = await getAllPosts()

  return (
    <div className="wrap max-w-4xl py-10">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <form action={logout}>
          <button className="flex items-center gap-2 text-sm font-medium text-body hover:text-ink"><LogOut size={16} /> Log out</button>
        </form>
      </header>

      <div className="mt-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h2">Insights</h1>
          <p className="mt-1 text-body">Write and publish articles. Published posts appear on the Insights page.</p>
        </div>
        <Link href="/admin/posts/new" className="btn btn-primary"><FilePlus2 size={18} /> New post</Link>
      </div>

      {!blobConfigured() && (
        <p className="mt-8 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
          Storage is not connected. In Vercel → Storage, create a <b>Blob</b> store (public) and connect it to this project, then redeploy.
        </p>
      )}

      <ul className="card mt-8 divide-y divide-line">
        {posts.length === 0 && <li className="p-8 text-center text-body">No posts yet. Click “New post” to write your first one.</li>}
        {posts.map((p) => (
          <li key={p.slug} className="flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.title}</p>
              <p className="mt-0.5 text-sm text-body">
                {p.category} · {p.date}{' '}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {p.status === 'published' ? 'Published' : 'Draft'}
                </span>
              </p>
            </div>
            {p.status === 'published' && (
              <Link href={`/insights/${p.slug}`} target="_blank" className="flex items-center gap-1.5 text-sm font-medium text-body hover:text-ink">
                <ExternalLink size={15} /> View
              </Link>
            )}
            <Link href={`/admin/posts/${p.slug}`} className="btn btn-outline !h-10 !px-4 !text-sm"><PenLine size={15} /> Edit</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
