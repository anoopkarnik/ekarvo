"use client"

import { useEffect, useState } from 'react'
import { z } from "zod"
import { Card, CardContent, CardFooter, CardHeader } from '@workspace/ui/components/shadcn/card';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { FcGoogle } from 'react-icons/fc';
import { ChevronRight, LoaderCircle } from 'lucide-react';
import { Button } from '@workspace/ui/components/shadcn/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@workspace/ui/components/shadcn/form'
import { Input } from '@workspace/ui/components/shadcn/input';
import { FormResult } from './FormResult';
import LoadingButton from '@workspace/ui/components/misc/LoadingButton';
import { useTranslations } from 'use-intl';
import { useAuthSchemas } from '@workspace/ui/hooks/useAuthSchemas';
import { LoginCardProps } from '@workspace/auth/utils/typescript';

const LoginCard = ({ showEmail, showGoogleProvider, showGithubProvider, showLinkedinProvider, onEmailSubmit,
  onGoogleProviderSubmit, onGithubProviderSubmit, onLinkedinProviderSubmit, errorMessage,
  onSignUpClick, onForgotPasswordClick, demoAccountsStatus, demoLogin, onDemoAccountSelect }
  : LoginCardProps
) => {
  const t = useTranslations('auth')
  const { LoginSchema } = useAuthSchemas()
  const [pending, setPending] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
  }, [])
  const formDisabled = !ready || pending
  const form = useForm<z.infer<typeof LoginSchema>>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: '',
      password: ''
    },
  })


  async function handleSubmit(data: z.infer<typeof LoginSchema>) {
    setPending(true)
    await onEmailSubmit(data)
    setPending(false)

  }

  return (
    <Card className='w-full max-w-md border-border/50 shadow-xl bg-card/50 backdrop-blur-sm'>
      <CardHeader className="space-y-1">
        <h1 className='text-3xl font-bold tracking-tight text-center'>{t('login.title')}</h1>
        <p className='text-sm text-muted-foreground text-center'>
          {t('login.subtitle')}
        </p>
      </CardHeader>
      {showEmail &&
        <CardContent>
          <Form {...form}>
            <form method="post" onSubmit={form.handleSubmit(handleSubmit)} className='space-y-4'>
              <div className='space-y-4'>
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('email')}</FormLabel>
                    <FormControl>
                      <Input disabled={formDisabled} autoComplete="email" type="email" placeholder='name@example.com' className="h-10" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>{t('password')}</FormLabel>
                      <button type="button" onClick={onForgotPasswordClick} className='text-xs font-medium text-primary hover:underline cursor-pointer'>
                        {t('login.forgotPassword')}
                      </button>
                    </div>
                    <FormControl>
                      <Input disabled={formDisabled} placeholder='******' type="password" autoComplete="current-password" className="h-10" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormResult type="error" message={errorMessage} />
              <LoadingButton variant="default" className="w-full h-10 font-medium" pending={pending} disabled={formDisabled}>
                {t('login.submit')}
              </LoadingButton>
            </form>
          </Form>
        </CardContent>}

      {(showGoogleProvider || showGithubProvider || showLinkedinProvider) && (showEmail) && (
        <div className="px-6 relative">
          <div className="absolute inset-0 flex items-center px-6">
            <span className="w-full border-t border-border/60" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="px-2 text-muted-foreground">{t('orContinueWith')}</span>
          </div>
        </div>
      )}

      <CardFooter className='flex flex-col gap-3'>
        {showGoogleProvider && (
          <Button variant='outline' onClick={onGoogleProviderSubmit} className="w-full h-10 hover:bg-muted/50 transition-colors" title={t('login.withProvider', { provider: 'Google' })}>
            <FcGoogle className="h-5 w-5" />
          </Button>
        )}
        {showGithubProvider && (
          <Button variant='outline' onClick={onGithubProviderSubmit} className="w-full h-10 hover:bg-muted/50 transition-colors" title={t('login.withProvider', { provider: 'GitHub' })}>
            <FaGithub className="h-5 w-5" />
          </Button>
        )}
        {showLinkedinProvider && (
          <Button variant='outline' onClick={onLinkedinProviderSubmit} className="w-full h-10 hover:bg-muted/50 transition-colors" title={t('login.withProvider', { provider: 'LinkedIn' })}>
            <FaLinkedin className="h-5 w-5 text-[#0a66c2]" />
          </Button>
        )}
        <div className="text-center text-sm text-muted-foreground">
          {t('login.noAccount')}{" "}
          <button onClick={onSignUpClick} className='font-medium text-primary hover:underline transition-all cursor-pointer'>
            {t('login.signUp')}
          </button>
        </div>
      </CardFooter>

      {showEmail && (demoAccountsStatus || !!demoLogin?.groups.length) && (
        <CardContent className="border-t border-border/60 pt-4">
          {demoAccountsStatus ? (
            <div role="status" className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-sm text-muted-foreground">
              {demoAccountsStatus === 'loading' && (
                <LoaderCircle aria-hidden="true" className="size-4 shrink-0 text-primary motion-safe:animate-spin" />
              )}
              {t(demoAccountsStatus === 'loading' ? 'login.demoAccountsLoading' : 'login.demoAccountsUnavailable')}
            </div>
          ) : demoLogin && (
            <section aria-label={t('login.demoAccounts')} className="space-y-2">
              <h2 className="text-sm font-semibold">{t('login.demoAccounts')}</h2>
              <ul className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/70 bg-muted/25">
                {demoLogin.groups.flatMap(({ roleLabel, users }) => users.map(({ name, email }) => (
                  <li key={email}>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={name}
                      aria-description={roleLabel}
                      className="group h-auto min-h-11 w-full justify-between gap-2 rounded-none px-3 py-2 text-left whitespace-normal hover:bg-accent/60 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                      disabled={pending}
                      onClick={() => {
                        form.reset({ email, password: demoLogin.password });
                        onDemoAccountSelect?.();
                      }}
                    >
                      <span className="min-w-0 flex-1 wrap-break-word">{name}</span>
                      <span className="max-w-[46%] text-right text-xs font-normal wrap-break-word text-muted-foreground">{roleLabel}</span>
                      <ChevronRight aria-hidden="true" className="size-3.5 text-muted-foreground group-hover:text-foreground" />
                    </Button>
                  </li>
                )))}
              </ul>
            </section>
          )}
        </CardContent>
      )}
    </Card>
  )
}

export default LoginCard;
