"use client";

import { useLocale, useTranslations } from "next-intl";

/** Prototype page header: eyebrow, title and subtitle for a workspace page. */
export function PageHeader({
  page,
  fallback,
  accountName,
  operatingDate,
}: {
  page: string;
  fallback?: string;
  accountName: string;
  operatingDate: string;
}) {
  const t = useTranslations("pulse"),
    locale = useLocale();
  const key = `pageHeaders.${page}` as "pageHeaders.forecast";
  if (!t.has(`${key}.title`))
    return (
      <h1 className="mb-5 text-3xl font-semibold tracking-tight">{fallback}</h1>
    );
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${operatingDate}T12:00:00Z`));
  return (
    <header className="mb-5">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
        {t(`${key}.eyebrow`, { account: accountName })}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">
        {t(`${key}.title`)}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {t(`${key}.subtitle`, { account: accountName, date })}
      </p>
    </header>
  );
}
