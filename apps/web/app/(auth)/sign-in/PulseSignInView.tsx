"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ChevronRight, LoaderCircle } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { LoginCardProps } from "@workspace/auth/utils/typescript";
import { useAuthSchemas } from "@workspace/ui/hooks/useAuthSchemas";
import { Button } from "@workspace/ui/components/shadcn/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/shadcn/form";
import { Input } from "@workspace/ui/components/shadcn/input";
import { FormResult } from "@workspace/ui/components/auth/FormResult";
import { PulseCanvas } from "./PulseCanvas";
import "./pulse-signin.css";

export function PulseSignInView({
  localPreview = false,
  showEmail,
  showGoogleProvider,
  showGithubProvider,
  showLinkedinProvider,
  onEmailSubmit,
  onGoogleProviderSubmit,
  onGithubProviderSubmit,
  onLinkedinProviderSubmit,
  errorMessage,
  onSignUpClick,
  onForgotPasswordClick,
  demoAccountsStatus,
  demoLogin,
  onDemoAccountSelect,
}: LoginCardProps & { localPreview?: boolean }) {
  const t = useTranslations("auth");
  const { LoginSchema } = useAuthSchemas();
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const glassRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    const card = glassRef.current;
    if (!card || typeof matchMedia !== "function") return;
    const acceptsPointerMotion = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !acceptsPointerMotion.matches) return;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--light-x", `${Math.round(event.clientX - bounds.left)}px`);
      card.style.setProperty("--light-y", `${Math.round(event.clientY - bounds.top)}px`);
      card.dataset.light = "on";
    };

    const clearLight = () => {
      delete card.dataset.light;
    };

    card.addEventListener("pointermove", onPointerMove, { passive: true });
    card.addEventListener("pointerleave", clearLight);
    acceptsPointerMotion.addEventListener("change", clearLight);

    return () => {
      card.removeEventListener("pointermove", onPointerMove);
      card.removeEventListener("pointerleave", clearLight);
      acceptsPointerMotion.removeEventListener("change", clearLight);
    };
  }, []);

  const formDisabled = !ready || pending;
  const form = useForm<z.infer<typeof LoginSchema>>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function handleSubmit(data: z.infer<typeof LoginSchema>) {
    setPending(true);
    try {
      await onEmailSubmit(data);
    } finally {
      setPending(false);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="pulse-signin-stage" aria-labelledby="auth-tagline">
      <PulseCanvas />

      <div className="pulse-brand-pane">
        <div className="pulse-auth-wordmark" aria-label="Ekarvo Pulse" role="img">
          <svg className="pulse-auth-logo" viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="pulse-logo-fill" x1="0" y1="0" x2="52" y2="52" gradientUnits="userSpaceOnUse">
                <stop stopColor="#cbf9e5" />
                <stop offset="1" stopColor="#56d3a6" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="50" height="50" rx="14" fill="url(#pulse-logo-fill)" stroke="#d7fbed" strokeOpacity=".65" />
            <path
              d="M13 19c4.5-3.7 8.1-3.7 13 0s8.5 3.7 13 0m-26 7c4.5-3.7 8.1-3.7 13 0s8.5 3.7 13 0m-26 7c4.5-3.7 8.1-3.7 13 0s8.5 3.7 13 0"
              stroke="#092e29"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </svg>
          <span aria-hidden="true">
            <strong>{"ekarvo"}</strong>
            <small>{"Pulse"}</small>
          </span>
        </div>

        <h1 id="auth-tagline" className="pulse-auth-tagline">
          {"See it "}<span>{"through"}</span>
        </h1>
      </div>

      <div className="pulse-form-region">
        <div ref={glassRef} className="pulse-auth-glass" aria-label="Pulse sign-in">
          <header className="mb-6">
            <h2 id="sign-in-title" tabIndex={-1}>
              {t("login.submit")}
            </h2>
          </header>

          {showEmail && (
            <Form {...form}>
              <form method="post" onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel
                        htmlFor="pulse-signin-email"
                        className="text-[0.88rem] font-semibold text-[#d5ebe6]"
                      >
                        {t("email")}
                      </FormLabel>
                      <FormControl
                        id="pulse-signin-email"
                        aria-describedby="pulse-signin-email-msg"
                      >
                        <Input
                          disabled={formDisabled}
                          autoComplete="email"
                          type="email"
                          className="pulse-auth-input"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage id="pulse-signin-email-msg" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between gap-2">
                        <FormLabel
                          htmlFor="pulse-signin-password"
                          className="text-[0.88rem] font-semibold text-[#d5ebe6]"
                        >
                          {t("password")}
                        </FormLabel>
                        {!localPreview && <button
                          type="button"
                          onClick={onForgotPasswordClick}
                          className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[#ade8d7] hover:text-[#dbffed] hover:underline cursor-pointer"
                        >
                          {t("login.forgotPassword")}
                        </button>}
                      </div>
                      <div className="pulse-auth-secret">
                        <FormControl
                          id="pulse-signin-password"
                          aria-describedby="pulse-signin-password-msg"
                        >
                          <Input
                            disabled={formDisabled}
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            className="pulse-auth-input"
                            {...field}
                          />
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="pulse-auth-reveal"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          aria-pressed={showPassword}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                            <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
                            <circle cx="12" cy="12" r="2.6" />
                            {showPassword && <path d="m5 4 14 16" />}
                          </svg>
                          <span>{showPassword ? "Hide" : "Show"}</span>
                        </button>
                      </div>
                      <FormMessage id="pulse-signin-password-msg" />
                    </FormItem>
                  )}
                />

                <FormResult type="error" message={errorMessage} />

                <button className="pulse-auth-submit" type="submit" disabled={formDisabled}>
                  <span>{pending ? "Signing in" : t("login.submit")}</span>
                  {pending ? (
                    <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <svg className="pulse-auth-submit-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                      <path d="M4 12h15m-6-6 6 6-6 6" />
                    </svg>
                  )}
                </button>
              </form>
            </Form>
          )}

          {(showGoogleProvider || showGithubProvider || showLinkedinProvider) && showEmail && (
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#a6d8cd33]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="rounded bg-[#11262d] px-2.5 text-[#b9d4cf]">{t("orContinueWith")}</span>
              </div>
            </div>
          )}

          {(showGoogleProvider || showGithubProvider || showLinkedinProvider) && (
            <div className="mt-3 flex flex-col gap-2.5">
              {showGoogleProvider && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onGoogleProviderSubmit}
                  className="w-full h-10 border-[#a6d6d145] bg-[#0a2029a8] hover:bg-[#13333d] text-[#f1fbf8]"
                  title={t("login.withProvider", { provider: "Google" })}
                >
                  <FcGoogle className="h-5 w-5" />
                </Button>
              )}
              {showGithubProvider && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onGithubProviderSubmit}
                  className="w-full h-10 border-[#a6d6d145] bg-[#0a2029a8] hover:bg-[#13333d] text-[#f1fbf8]"
                  title={t("login.withProvider", { provider: "GitHub" })}
                >
                  <FaGithub className="h-5 w-5" />
                </Button>
              )}
              {showLinkedinProvider && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onLinkedinProviderSubmit}
                  className="w-full h-10 border-[#a6d6d145] bg-[#0a2029a8] hover:bg-[#13333d] text-[#f1fbf8]"
                  title={t("login.withProvider", { provider: "LinkedIn" })}
                >
                  <FaLinkedin className="h-5 w-5 text-[#0a66c2]" />
                </Button>
              )}
            </div>
          )}

          {!localPreview && <div className="mt-4 text-center text-xs text-[#b9d4cf]">
            {t("login.noAccount")}{" "}
            <button
              type="button"
              onClick={onSignUpClick}
              className="inline-flex min-h-11 items-center px-1.5 font-semibold text-[#bcf3df] hover:text-[#dbffed] hover:underline cursor-pointer"
            >
              {t("login.signUp")}
            </button>
          </div>}

          {showEmail && (demoAccountsStatus || !!demoLogin?.groups.length) && (
            <div className="mt-5 border-t border-[#a6d8cd33] pt-4">
              {demoAccountsStatus ? (
                <div
                  role="status"
                  className="flex min-h-11 items-center gap-2.5 rounded-xl border border-[#a6d6d145] bg-[#0a2029a8] px-3 py-2 text-xs text-[#d5ebe6]"
                >
                  {demoAccountsStatus === "loading" && (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 shrink-0 text-[#bcf3df] motion-safe:animate-spin"
                    />
                  )}
                  {t(
                    demoAccountsStatus === "loading"
                      ? "login.demoAccountsLoading"
                      : "login.demoAccountsUnavailable",
                  )}
                </div>
              ) : (
                demoLogin && (
                  <section aria-label={t("login.demoAccounts")} className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b9d4cf]">
                      {t("login.demoAccounts")}
                    </h3>
                    <ul className="divide-y divide-[#a6d8cd26] overflow-hidden rounded-xl border border-[#a6d6d145] bg-[#0a2029a8] max-h-48 overflow-y-auto">
                      {demoLogin.groups.flatMap(({ roleLabel, users }) =>
                        users.map(({ name, email }) => (
                          <li key={email}>
                            <Button
                              type="button"
                              variant="ghost"
                              aria-label={name}
                              aria-description={roleLabel}
                              className="group h-auto min-h-10 w-full justify-between gap-2 rounded-none px-3 py-2 text-left text-xs whitespace-normal text-[#f1fbf8] hover:bg-[#194048] hover:text-white"
                              disabled={pending}
                              onClick={() => {
                                form.reset({ email, password: demoLogin.password });
                                onDemoAccountSelect?.();
                              }}
                            >
                              <span className="min-w-0 flex-1 break-words font-medium">{name}</span>
                              <span className="max-w-[46%] text-right text-[11px] font-normal break-words text-[#b9d4cf]">
                                {roleLabel}
                              </span>
                              <ChevronRight
                                aria-hidden="true"
                                className="size-3.5 text-[#ade8d7] group-hover:text-white"
                              />
                            </Button>
                          </li>
                        )),
                      )}
                    </ul>
                  </section>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
