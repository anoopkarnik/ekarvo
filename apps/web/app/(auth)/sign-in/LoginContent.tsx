'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'

import { authClient } from '@workspace/auth/better-auth/auth-client'
import { z } from 'zod'
import { LoginSchema } from '@workspace/auth/utils/zod'
import { PulseSignInView } from './PulseSignInView'
import { useSiteConfig } from '@/components/site-config/SiteConfigProvider'
import { useNavigateAfterAuth } from '@/hooks/useNavigateAfterAuth'
import type { getDemoSignIn } from '@/lib/pulse/demo-sign-in'

type DemoAccounts = Awaited<ReturnType<typeof getDemoSignIn>>

export default function LoginContent({ showDemoAccounts, localPreview = false }: { showDemoAccounts: boolean; localPreview?: boolean }) {
  const router = useRouter()
  const navigateAfterAuth = useNavigateAfterAuth()
  const config = useSiteConfig()
  const t = useTranslations('pulse')
  const [error, setError] = useState<string | undefined>(undefined)
  const [demoAccounts, setDemoAccounts] = useState<DemoAccounts | null>()
  const showEmail = localPreview || config['auth.email.visible']
  const loadDemoAccounts = showDemoAccounts && showEmail

  useEffect(() => {
    if (!loadDemoAccounts) return

    const controller = new AbortController()
    void fetch('/api/pulse/demo-accounts', { signal: controller.signal })
      .then(async (response): Promise<DemoAccounts | null> => response.ok ? await response.json() : null)
      .catch(() => null)
      .then((accounts) => {
        if (!controller.signal.aborted) setDemoAccounts(accounts)
      })

    return () => controller.abort()
  }, [loadDemoAccounts])

  const loginWithSocials = async (type: string) => {
    await authClient.signIn.social({
      provider: type as any,
      callbackURL: "/auth-callback"
    })
  }

  const loginWithEmail = async (data: z.infer<typeof LoginSchema>) => {
    setError(undefined)
    try {
      const { error } = await authClient.signIn.email({ ...data, rememberMe: true })
      if (error) {
        setError(error.message || "Sign-in failed. Check your email and password.")
        return
      }
      if (localPreview) {
        const session = await fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store" })
        if (!session.ok || !(await session.json())?.user) {
          setError("Your browser didn't retain this session. Allow cookies for localhost and sign in again.")
          return
        }
      }
      navigateAfterAuth(localPreview ? "/pulse" : "/")
    } catch {
      setError("Could not connect to the sign-in service. Please try again.")
    }
  }

  return (
    <PulseSignInView
      localPreview={localPreview}
      showEmail={showEmail}
      showGoogleProvider={config['auth.google.visible']}
      showGithubProvider={config['auth.github.visible']}
      showLinkedinProvider={config['auth.linkedin.visible']}
      onEmailSubmit={loginWithEmail}
      onGoogleProviderSubmit={() => loginWithSocials('google')}
      onGithubProviderSubmit={() => loginWithSocials('github')}
      onLinkedinProviderSubmit={() => loginWithSocials('linkedin')}
      onSignUpClick={() => router.push('/sign-up')}
      onForgotPasswordClick={() => router.push('/forgot-password')}
      errorMessage={error}
      demoAccountsStatus={loadDemoAccounts && !demoAccounts
        ? demoAccounts === undefined ? 'loading' : 'unavailable'
        : undefined}
      demoLogin={loadDemoAccounts && demoAccounts ? {
        password: demoAccounts.password,
        groups: demoAccounts.groups.map(({ role, users }) => ({ roleLabel: t(role), users })),
      } : undefined}
      onDemoAccountSelect={() => setError(undefined)}
    />
  )
}
