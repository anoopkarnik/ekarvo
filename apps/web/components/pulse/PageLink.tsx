"use client";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "./ui";

/** In-workspace navigation that keeps the account, date and period selection. */
export function PageLink({
  page,
  children,
  primary = false,
  params: extra,
}: {
  page: string;
  children: ReactNode;
  primary?: boolean;
  params?: Record<string, string>;
}) {
  const router = useRouter(),
    params = useSearchParams();
  return (
    <Button
      type="button"
      variant={primary ? "default" : "outline"}
      onClick={() => {
        const next = new URLSearchParams(params.toString());
        next.set("page", page);
        next.delete("suite");
        for (const [key, value] of Object.entries(extra ?? {}))
          next.set(key, value);
        router.push(`/pulse?${next}`, { scroll: false });
      }}
    >
      {children}
    </Button>
  );
}
