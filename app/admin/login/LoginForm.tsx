'use client'

import { useActionState } from 'react'
import { login } from '../actions'

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined)
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="pw" className="label">Password</label>
        <input id="pw" name="password" type="password" required autoComplete="current-password" className="field" autoFocus />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        {pending ? 'Checking…' : 'Log in'}
      </button>
    </form>
  )
}
