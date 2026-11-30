import 'server-only'
import { del, get, list, put } from '@vercel/blob'
import sanitizeHtml from 'sanitize-html'
import { z } from 'zod'

// Blog posts written in /admin are stored as JSON in Vercel Blob:
//   posts/<slug>/post-<random>.json   (random suffix makes the URL unguessable, so drafts stay private)
// Saving writes a fresh file and deletes the previous one(s) for that slug.

export const blobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN)

export const postSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(90)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and dashes'),
  title: z.string().trim().min(3, 'Title is required').max(160),
  category: z.string().trim().min(2).max(40),
  excerpt: z.string().trim().max(300).default(''),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cover: z
    .object({ url: z.string().url().startsWith('https://'), alt: z.string().max(200).default('') })
    .nullable()
    .default(null),
  html: z.string().max(200_000),
  status: z.enum(['draft', 'published']),
})

export type PostInput = z.infer<typeof postSchema>
export type Post = PostInput & { updatedAt: string }

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//

export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'h2', 'h3', 'strong', 'em', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'img', 'br', 'hr', 'code', 'pre'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    exclusiveFilter: (frame) => frame.tag === 'img' && !BLOB_HOST.test(frame.attribs.src ?? '') && !(frame.attribs.src ?? '').startsWith('/images/'),
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { href: attribs.href ?? '#', ...(attribs.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) },
      }),
    },
  })
}

const prefix = (slug: string) => `posts/${slug}/`

async function readJson(url: string): Promise<Post | null> {
  try {
    const res = await get(url, { access: 'public', useCache: false })
    if (!res) return null
    const text = await new Response(res.stream).text()
    return JSON.parse(text) as Post
  } catch {
    return null
  }
}

async function listPostBlobs() {
  const blobs = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix: 'posts/', cursor, limit: 1000 })
    blobs.push(...page.blobs)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return blobs
}

/** All posts (drafts included), newest first. Latest file wins per slug. */
export async function getAllPosts(): Promise<Post[]> {
  if (!blobConfigured()) return []
  try {
    const blobs = await listPostBlobs()
    blobs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))
    const posts = (await Promise.all(blobs.map((b) => readJson(b.url)))).filter((p): p is Post => !!p)
    const seen = new Set<string>()
    return posts
      .filter((p) => (seen.has(p.slug) ? false : (seen.add(p.slug), true)))
      .sort((a, b) => b.date.localeCompare(a.date))
  } catch (e) {
    console.error('getAllPosts failed', e)
    return []
  }
}

export async function getPublishedPosts() {
  return (await getAllPosts()).filter((p) => p.status === 'published')
}

export async function getPost(slug: string) {
  return (await getAllPosts()).find((p) => p.slug === slug) ?? null
}

export async function savePostToBlob(input: PostInput, previousSlug?: string) {
  const post: Post = { ...input, html: cleanHtml(input.html), updatedAt: new Date().toISOString() }
  const old = (await listPostBlobs()).filter(
    (b) => b.pathname.startsWith(prefix(post.slug)) || (previousSlug && b.pathname.startsWith(prefix(previousSlug))),
  )
  await put(`${prefix(post.slug)}post.json`, JSON.stringify(post), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  })
  if (old.length) await del(old.map((b) => b.url))
  return post
}

export async function deletePostFromBlob(slug: string) {
  const old = (await listPostBlobs()).filter((b) => b.pathname.startsWith(prefix(slug)))
  if (old.length) await del(old.map((b) => b.url))
}
