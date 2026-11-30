'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { checkPassword, clearSession, isAdmin, setSession } from '@/lib/auth'
import { deletePostFromBlob, postSchema, savePostToBlob } from '@/lib/posts'

// naive per-instance throttle for login attempts
const attempts = new Map<string, { n: number; t: number }>()

export async function login(_prev: { error?: string } | undefined, form: FormData) {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const now = Date.now()
  const a = attempts.get(ip)
  if (a && now - a.t < 15 * 60 * 1000 && a.n >= 8) return { error: 'Too many attempts. Try again in 15 minutes.' }

  const password = String(form.get('password') ?? '')
  if (!checkPassword(password)) {
    attempts.set(ip, { n: (a && now - a.t < 15 * 60 * 1000 ? a.n : 0) + 1, t: a?.t && now - a.t < 15 * 60 * 1000 ? a.t : now })
    await new Promise((r) => setTimeout(r, 600))
    return { error: 'Wrong password.' }
  }
  attempts.delete(ip)
  await setSession()
  redirect('/admin')
}

export async function logout() {
  await clearSession()
  redirect('/admin/login')
}

function revalidateBlog(slug?: string) {
  revalidatePath('/insights')
  if (slug) revalidatePath(`/insights/${slug}`)
  revalidatePath('/sitemap.xml')
}

export type SaveResult = { ok: true; slug: string } | { ok: false; error: string }

export async function savePost(raw: unknown, previousSlug?: string): Promise<SaveResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Your session expired. Please log in again.' }
  const parsed = postSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the fields.' }
  try {
    const post = await savePostToBlob(parsed.data, previousSlug && previousSlug !== parsed.data.slug ? previousSlug : undefined)
    revalidateBlog(post.slug)
    if (previousSlug && previousSlug !== post.slug) revalidateBlog(previousSlug)
    return { ok: true, slug: post.slug }
  } catch (e) {
    console.error('savePost failed', e)
    return { ok: false, error: 'Could not save. Check that Blob storage is connected.' }
  }
}

export async function deletePost(slug: string): Promise<SaveResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Your session expired. Please log in again.' }
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return { ok: false, error: 'Invalid post.' }
  try {
    await deletePostFromBlob(slug)
    revalidateBlog(slug)
    return { ok: true, slug }
  } catch (e) {
    console.error('deletePost failed', e)
    return { ok: false, error: 'Could not delete the post.' }
  }
}
