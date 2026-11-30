'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { upload } from '@vercel/blob/client'
import {
  ArrowLeft, Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Quote, Redo2, Trash2, Undo2, Upload, X,
} from 'lucide-react'
import { deletePost, savePost } from '@/app/admin/actions'

export type EditorPost = {
  slug: string
  title: string
  category: string
  excerpt: string
  date: string
  cover: { url: string; alt: string } | null
  html: string
  status: 'draft' | 'published'
}

const CATEGORIES = ['Energy', 'AI & Technology', 'Health & Nutrition', 'Innovation', 'Business', 'News']
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif'
const MAX_MB = 10

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

async function uploadImage(file: File) {
  if (!ACCEPT.split(',').includes(file.type)) throw new Error('Please choose a JPG, PNG, WebP, GIF or AVIF image.')
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Image is larger than ${MAX_MB} MB.`)
  const safe = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(-80) || 'image'
  const blob = await upload(`uploads/${safe}`, file, { access: 'public', handleUploadUrl: '/api/admin/upload', contentType: file.type })
  return blob.url
}

function ToolbarButton({ onClick, active, label, children, disabled }: { onClick: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // keep the editor focused
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`grid h-9 w-9 place-items-center rounded-md transition-colors disabled:opacity-40 ${active ? 'bg-navy-900 text-white' : 'text-ink hover:bg-soft'}`}
    >
      {children}
    </button>
  )
}

function Toolbar({ editor, onImage, uploading }: { editor: Editor; onImage: () => void; uploading: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      ul: e.isActive('bulletList'),
      ol: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      link: e.isActive('link'),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  })
  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Link address (leave empty to remove)', prev ?? 'https://')
    if (url === null) return
    if (url.trim() === '' || url === 'https://') return void editor.chain().focus().extendMarkRange('link').unsetLink().run()
    if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) return void window.alert('Links must start with https://, http:// or mailto:')
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-line bg-white/95 p-2 backdrop-blur">
      <ToolbarButton label="Heading" active={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={18} /></ToolbarButton>
      <ToolbarButton label="Sub-heading" active={s.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={18} /></ToolbarButton>
      <span className="mx-1 h-6 w-px bg-line" />
      <ToolbarButton label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={18} /></ToolbarButton>
      <ToolbarButton label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={18} /></ToolbarButton>
      <ToolbarButton label="Link" active={s.link} onClick={setLink}><Link2 size={18} /></ToolbarButton>
      <span className="mx-1 h-6 w-px bg-line" />
      <ToolbarButton label="Bullet list" active={s.ul} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18} /></ToolbarButton>
      <ToolbarButton label="Numbered list" active={s.ol} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18} /></ToolbarButton>
      <ToolbarButton label="Quote" active={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={18} /></ToolbarButton>
      <span className="mx-1 h-6 w-px bg-line" />
      <ToolbarButton label="Insert photo" onClick={onImage} disabled={uploading}>
        {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
      </ToolbarButton>
      <span className="mx-1 h-6 w-px bg-line" />
      <ToolbarButton label="Undo" disabled={!s.undo} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={18} /></ToolbarButton>
      <ToolbarButton label="Redo" disabled={!s.redo} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={18} /></ToolbarButton>
    </div>
  )
}

export function PostEditor({ initial, isNew }: { initial: EditorPost; isNew: boolean }) {
  const router = useRouter()
  const [post, setPost] = useState<EditorPost>(initial)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [coverUploading, setCoverUploading] = useState(false)
  const [pending, start] = useTransition()
  const bodyFile = useRef<HTMLInputElement>(null)
  const coverFile = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      Image.configure({ allowBase64: false }),
    ],
    content: initial.html || '<p></p>',
    editorProps: {
      attributes: { class: 'prose-article min-h-[420px] px-5 py-6 outline-none md:px-8', 'aria-label': 'Article body' },
    },
  })

  const set = <K extends keyof EditorPost>(k: K, v: EditorPost[K]) => setPost((p) => ({ ...p, [k]: v }))

  async function insertImage(file: File | undefined) {
    if (!file || !editor) return
    setUploading(true)
    setMsg(null)
    try {
      const url = await uploadImage(file)
      const alt = window.prompt('Short description of the photo (for accessibility)', '') ?? ''
      editor.chain().focus().setImage({ src: url, alt }).run()
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Upload failed.' })
    } finally {
      setUploading(false)
      if (bodyFile.current) bodyFile.current.value = ''
    }
  }

  async function setCover(file: File | undefined) {
    if (!file) return
    setCoverUploading(true)
    setMsg(null)
    try {
      const url = await uploadImage(file)
      set('cover', { url, alt: post.cover?.alt || post.title })
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Upload failed.' })
    } finally {
      setCoverUploading(false)
      if (coverFile.current) coverFile.current.value = ''
    }
  }

  function save(status: 'draft' | 'published') {
    if (!editor) return
    const data = { ...post, status, html: editor.getHTML() }
    setMsg(null)
    start(async () => {
      const res = await savePost(data, isNew ? undefined : initial.slug)
      if (!res.ok) return setMsg({ kind: 'err', text: res.error })
      setPost((p) => ({ ...p, status }))
      setMsg({ kind: 'ok', text: status === 'published' ? 'Published. It’s live on the Insights page.' : 'Draft saved.' })
      if (isNew || res.slug !== initial.slug) router.replace(`/admin/posts/${res.slug}`)
      router.refresh()
    })
  }

  function remove() {
    if (!window.confirm('Delete this post permanently?')) return
    start(async () => {
      const res = await deletePost(initial.slug)
      if (!res.ok) return setMsg({ kind: 'err', text: res.error })
      router.replace('/admin')
      router.refresh()
    })
  }

  return (
    <div className="wrap max-w-4xl py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="flex items-center gap-2 text-sm font-medium text-body hover:text-ink"><ArrowLeft size={16} /> All posts</Link>
        <div className="flex flex-wrap items-center gap-2">
          {!isNew && (
            <button type="button" onClick={remove} disabled={pending} className="btn btn-outline !h-10 !px-4 !text-sm hover:!border-red-500 hover:!text-red-600">
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button type="button" onClick={() => save('draft')} disabled={pending || !editor} className="btn btn-outline !h-10 !px-4 !text-sm">
            Save draft
          </button>
          <button type="button" onClick={() => save('published')} disabled={pending || !editor} className="btn btn-primary !h-10 !px-4 !text-sm">
            {pending ? <Loader2 size={16} className="animate-spin" /> : null}
            {post.status === 'published' ? 'Update' : 'Publish'}
          </button>
        </div>
      </div>

      {msg && (
        <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${msg.kind === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}

      <div className="card mt-6 space-y-5 p-6 md:p-8">
        <div>
          <label htmlFor="title" className="label">Title</label>
          <input
            id="title"
            className="field !h-14 !text-xl font-semibold"
            value={post.title}
            maxLength={160}
            onChange={(e) => {
              set('title', e.target.value)
              if (!slugTouched) set('slug', slugify(e.target.value))
            }}
            placeholder="Article title"
          />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="slug" className="label">Web address</label>
            <input id="slug" className="field" value={post.slug} onChange={(e) => (setSlugTouched(true), set('slug', slugify(e.target.value)))} placeholder="my-article" />
            <p className="mt-1 truncate text-xs text-body">/insights/{post.slug || '…'}</p>
          </div>
          <div>
            <label htmlFor="cat" className="label">Category</label>
            <input id="cat" list="cats" className="field" value={post.category} onChange={(e) => set('category', e.target.value)} />
            <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div>
            <label htmlFor="date" className="label">Date</label>
            <input id="date" type="date" className="field" value={post.date} onChange={(e) => set('date', e.target.value)} />
          </div>
        </div>
        <div>
          <label htmlFor="excerpt" className="label">Short summary <span className="font-normal text-body">(shown on the Insights page)</span></label>
          <textarea id="excerpt" rows={2} maxLength={300} className="field" value={post.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
        </div>

        <div>
          <p className="label">Cover photo</p>
          {post.cover ? (
            <div className="relative overflow-hidden rounded-lg border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.cover.url} alt={post.cover.alt} className="aspect-[16/9] w-full object-cover" />
              <button type="button" onClick={() => set('cover', null)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white shadow" aria-label="Remove cover photo">
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => coverFile.current?.click()}
              disabled={coverUploading}
              className="flex aspect-[16/6] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line text-body hover:border-brand hover:text-brand"
            >
              {coverUploading ? <Loader2 className="animate-spin" /> : <Upload />}
              <span className="text-sm font-medium">{coverUploading ? 'Uploading…' : `Upload cover photo (max ${MAX_MB} MB)`}</span>
            </button>
          )}
          <input ref={coverFile} type="file" accept={ACCEPT} hidden onChange={(e) => setCover(e.target.files?.[0])} />
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        {editor && <Toolbar editor={editor} onImage={() => bodyFile.current?.click()} uploading={uploading} />}
        <EditorContent editor={editor} />
        <input ref={bodyFile} type="file" accept={ACCEPT} hidden onChange={(e) => insertImage(e.target.files?.[0])} />
      </div>
    </div>
  )
}
