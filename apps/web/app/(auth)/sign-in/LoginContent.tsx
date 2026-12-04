'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'

import { authClient } from '@workspace/auth/better-auth/auth-client'
import { z } from 'zod'
import { LoginSchema } from '@workspace/auth/utils/zod'
import LoginPage from '@workspace/ui/blocks/auth/LoginPage'
import { useSiteConfig } from '@/components/site-config/SiteConfigProvider'
import type { getDemoSignIn } from '@/lib/pulse/demo-sign-in'

type DemoAccounts = Awaited<ReturnType<typeof getDemoSignIn>>

export default function LoginContent() {
  const router = useRouter()
  const config = useSiteConfig()
  const t = useTranslations('pulse')
  const [error, setError] = useState<string | undefined>(undefined)
  const [demoAccounts, setDemoAccounts] = useState<DemoAccounts>()
  const showEmail = config['auth.email.visible']

  useEffect(() => {
    // eslint-disable-next-line turbo/no-undeclared-env-vars -- Next.js sets NODE_ENV.
    if (process.env.NODE_ENV !== 'development' || !showEmail) return

    const controller = new AbortController()
    void fetch('/api/pulse/demo-accounts', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const accounts: DemoAccounts | null = await response.json()
        if (!controller.signal.aborted) setDemoAccounts(accounts ?? undefined)
      })
      .catch(() => undefined)

    return () => controller.abort()
  }, [showEmail])

  const loginWithSocials = async (type: string) => {
    await authClient.signIn.social({
      provider: type as any,
      callbackURL: "/auth-callback"
    })
  }

  const loginWithEmail = async (data: z.infer<typeof LoginSchema>) => {
    const { error } = await authClient.signIn.email({ ...data, callbackUrl: "/", rememberMe: true, })
    if (error) {
      setError(error.message)
    } else {
      router.push("/")
    }
  }

  return (
    <LoginPage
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
      demoLogin={demoAccounts && {
        password: demoAccounts.password,
        groups: demoAccounts.groups.map(({ role, users }) => ({ roleLabel: t(role), users })),
      }}
      onDemoAccountSelect={() => setError(undefined)}
    />
  )
}
