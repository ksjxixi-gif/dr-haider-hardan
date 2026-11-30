import { redirect } from 'next/navigation'
import { authConfigured, isAdmin } from '@/lib/auth'
import { Logo } from '@/components/ui'
import { LoginForm } from './LoginForm'

export default async function LoginPage() {
  if (await isAdmin()) redirect('/admin')
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="card w-full max-w-sm p-8">
        <Logo />
        <h1 className="h3 mt-8">Editor login</h1>
        {authConfigured() ? (
          <LoginForm />
        ) : (
          <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            Login is not set up yet. Add <code>ADMIN_PASSWORD</code> and <code>ADMIN_SECRET</code> (32+ characters) in Vercel → Settings →
            Environment Variables, then redeploy.
          </p>
        )}
      </div>
    </div>
  )
}
