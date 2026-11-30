import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth'

// Issues short-lived client-upload tokens so photos go straight from the browser to Vercel Blob
// (no 4.5 MB serverless body limit). Only a logged-in admin can get a token.

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const MAX_BYTES = 10 * 1024 * 1024

function readCookie(req: Request, name: string) {
  const raw = req.headers.get('cookie') ?? ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

export async function POST(req: Request) {
  if (!verifySessionToken(readCookie(req, SESSION_COOKIE))) {
    return Response.json({ error: 'Not authorised' }, { status: 401 })
  }
  const body = (await req.json()) as HandleUploadBody
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^uploads\/[a-z0-9._-]{1,120}$/i.test(pathname)) throw new Error('Invalid file name')
        return { allowedContentTypes: ALLOWED, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true }
      },
    })
    return Response.json(result)
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Upload failed' }, { status: 400 })
  }
}
