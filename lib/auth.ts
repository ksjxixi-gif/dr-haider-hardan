import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

// Admin auth for the blog editor: one password (ADMIN_PASSWORD) and an HMAC-signed,
// httpOnly session cookie (signed with ADMIN_SECRET). No user table needed.

export const SESSION_COOKIE = 'seeh_admin'
const SESSION_DAYS = 7

export const authConfigured = () => Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SECRET && process.env.ADMIN_SECRET.length >= 32)

function sign(value: string) {
  return createHmac('sha256', process.env.ADMIN_SECRET as string).update(value).digest('base64url')
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

export function checkPassword(input: string) {
  if (!authConfigured()) return false
  // compare HMACs so lengths always match and timing reveals nothing
  return safeEqual(sign(`pw:${input}`), sign(`pw:${process.env.ADMIN_PASSWORD}`))
}

export function createSessionToken() {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  return `${exp}.${sign(`session:${exp}`)}`
}

export function verifySessionToken(token: string | undefined | null) {
  if (!token || !authConfigured()) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false
  return safeEqual(sig, sign(`session:${exp}`))
}

export async function setSession() {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

export async function clearSession() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

export async function isAdmin() {
  const jar = await cookies()
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value)
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login')
}
