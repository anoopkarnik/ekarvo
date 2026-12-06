"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu } from "lucide-react";
import { Icon } from "./Icon";
import { MARKETING_NAV, marketingHref } from "./navigation";

export interface SiteHeaderProps {
  active?: string;
  cinematic?: boolean;
  editorial?: boolean;
}

const EDITORIAL_NAV = [
  ...MARKETING_NAV.slice(0, 3),
  ["Industries", marketingHref("/industries")],
  ...MARKETING_NAV.slice(3),
] as const;

/** The footer shares the header's existing sign-in omission rule. */
export function MarketingLogin({ className }: { className?: string }) {
  return usePathname() === "/sign-in" ? null : <Link className={className} href="/sign-in">Log in</Link>;
}

export function SiteHeader({ active, cinematic = false, editorial = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => menu.current?.removeAttribute("open");
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !menu.current?.open) return;
      menu.current.removeAttribute("open");
      menu.current.querySelector("summary")?.focus();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);
  const current = (label: string, href: string) => (
    active ? active === label || active === href : pathname === href || pathname?.startsWith(`${href}/`)
  ) ? "page" as const : undefined;
  const links = editorial ? EDITORIAL_NAV : MARKETING_NAV;
  const cta = editorial ? "Request a private demo" : "Discuss a workflow";

  return (
    <header className={`site-header${cinematic ? " site-header--cinematic" : ""}`}>
      <div className="container header-inner">
        <Link href={marketingHref("/")} className="wordmark" aria-label="Ekarvo home">EKARVO</Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) => <Link key={href} href={href} aria-current={current(label, href)}>{label}</Link>)}
        </nav>
        <div className="header-actions">
          <MarketingLogin className="header-login" />
          <Link className="button header-cta" href={marketingHref("/contact")}>{cta} <Icon icon={ArrowUpRight} /></Link>
        </div>
        <details
          className="mobile-menu"
          ref={menu}
        >
          <summary>Menu <Icon icon={Menu} /></summary>
          <nav aria-label="Mobile navigation" onClick={(event) => { if ((event.target as Element).closest("a")) closeMenu(); }}>
            {links.map(([label, href]) => <Link key={href} href={href} aria-current={current(label, href)}>{label}</Link>)}
            {editorial && (
              <>
                <Link href={marketingHref("/products/operations-os")}>Ekarvo Pulse</Link>
                <Link href={marketingHref("/products/autonomous-execution")}>Ekarvo Drive</Link>
              </>
            )}
            <MarketingLogin />
            <Link href={marketingHref("/contact")}>{cta} <Icon icon={ArrowUpRight} /></Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
