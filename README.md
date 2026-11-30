# seeh.company: Dr. Haider N. Hardan / SEEH

Next.js 16 + Tailwind 4. Static pages + one API route (contact form).

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## Editing content
- `content/site.ts`: contact info, socials, sectors, process, photo gallery
- `content/projects.ts`: add a project = add one object (page is generated automatically)
- `content/insights.ts`: articles
- Photos: `public/images/`

## Contact form
Set env vars on the host (see `.env.example`): `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`.
Without a key the form tells visitors to email directly.

## Deploy
Vercel: import the repo, add the env vars, point `seeh.company` DNS at Vercel.

## Blog editor (/admin)
Dr. Haider writes Insights posts at `https://seeh.company/admin`.

One-time setup in Vercel:
1. **Storage → Create → Blob** (access: Public) → connect it to this project. This adds `BLOB_READ_WRITE_TOKEN`.
2. **Settings → Environment Variables**: add `ADMIN_PASSWORD` (his login password) and `ADMIN_SECRET` (32+ random characters, e.g. `openssl rand -base64 48`).
3. Redeploy.

Posts are stored as JSON in Blob (`posts/<slug>/…`), photos in `uploads/…`. Post HTML is sanitised on save.
Published posts show on /insights within seconds (on-demand revalidation).
