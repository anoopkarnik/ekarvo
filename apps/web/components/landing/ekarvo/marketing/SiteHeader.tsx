"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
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
  return usePathname() === "/sign-in" ? null : (
    <Link className={className} href="/sign-in">
      Log in
    </Link>
  );
}

export function SiteHeader({
  active,
  cinematic = false,
  editorial = false,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [clickOpen, setClickOpen] = useState(false);
  const productsOpen = clickOpen || hoverOpen;

  const closeDropdown = () => {
    setHoverOpen(false);
    setClickOpen(false);
  };

  const closeMenu = () => menu.current?.removeAttribute("open");

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (productsOpen) closeDropdown();
      if (menu.current?.open) {
        menu.current.removeAttribute("open");
        menu.current.querySelector("summary")?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (productsOpen && dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        closeDropdown();
      }
    };
    document.addEventListener("keydown", onEscape);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onEscape);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [productsOpen]);

  const current = (label: string, href: string) =>
    (active
      ? active === label || active === href
      : pathname === href || pathname?.startsWith(`${href}/`))
      ? ("page" as const)
      : undefined;

  const links = editorial ? EDITORIAL_NAV : MARKETING_NAV;
  const cta = editorial ? "Request a private demo" : "Discuss a workflow";

  return (
    <header
      className={`site-header${cinematic ? " site-header--cinematic" : ""}`}
    >
      <div className="container header-inner">
        <Link href={marketingHref("/")} className="wordmark" aria-label="Ekarvo home">
          EKARVO
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) =>
            editorial && label === "Products" ? (
              <div
                key={href}
                ref={dropdownRef}
                className="ed-nav-dropdown"
                onMouseEnter={() => setHoverOpen(true)}
                onMouseLeave={() => setHoverOpen(false)}
              >
                <div className="ed-nav-dropdown-trigger">
                  <Link href={href} aria-current={current(label, href)}>
                    {label}
                  </Link>
                  <button
                    type="button"
                    className="ed-nav-caret"
                    aria-label="Toggle Products menu"
                    aria-expanded={productsOpen}
                    onClick={() => {
                      if (clickOpen) {
                        closeDropdown();
                      } else {
                        setClickOpen(true);
                      }
                    }}
                  >
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                </div>
                {productsOpen && (
                  <div className="ed-nav-panel" role="group" aria-label="Products submenu">
                    <Link
                      href={marketingHref("/products/operations-os")}
                      onClick={closeDropdown}
                      className="ed-nav-product-card"
                    >
                      <div className="ed-nav-product-head">
                        <strong>Pulse</strong>
                        <span>Operating intelligence</span>
                      </div>
                      <div className="ed-nav-mini-ui" aria-hidden="true">
                        <div className="ed-nav-mini-row">
                          <span>Coverage buffer</span>
                          <b>103.6%</b>
                        </div>
                        <div className="ed-nav-mini-bars">
                          <span style={{ height: "52%" }} />
                          <span style={{ height: "74%" }} />
                          <span style={{ height: "96%", background: "#176B61" }} />
                          <span style={{ height: "84%", background: "#176B61" }} />
                        </div>
                      </div>
                    </Link>
                    <Link
                      href={marketingHref("/products/autonomous-execution")}
                      onClick={closeDropdown}
                      className="ed-nav-product-card"
                    >
                      <div className="ed-nav-product-head">
                        <strong>Drive</strong>
                        <span>Enterprise execution</span>
                      </div>
                      <div className="ed-nav-mini-ui" aria-hidden="true">
                        <div className="ed-nav-mini-row">
                          <span>Invoice matching</span>
                          <b>v2.4 · Active</b>
                        </div>
                        <div className="ed-nav-mini-pills">
                          <span>Policy bound</span>
                          <span>Exception hold</span>
                        </div>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <Link key={href} href={href} aria-current={current(label, href)}>
                {label}
              </Link>
            ),
          )}
        </nav>
        <div className="header-actions">
          <MarketingLogin className="header-login" />
          <Link className="button header-cta" href={marketingHref("/contact")}>
            {cta} <Icon icon={ArrowUpRight} />
          </Link>
        </div>
        <details className="mobile-menu" ref={menu}>
          <summary>
            Menu <Icon icon={Menu} />
          </summary>
          <nav
            aria-label="Mobile navigation"
            onClick={(event) => {
              if ((event.target as Element).closest("a")) closeMenu();
            }}
          >
            {links.map(([label, href]) => (
              <Link key={href} href={href} aria-current={current(label, href)}>
                {label}
              </Link>
            ))}
            {editorial && (
              <>
                <Link href={marketingHref("/products/operations-os")}>
                  Ekarvo Pulse
                </Link>
                <Link href={marketingHref("/products/autonomous-execution")}>
                  Ekarvo Drive
                </Link>
              </>
            )}
            <MarketingLogin />
            <Link href={marketingHref("/contact")}>
              {cta} <Icon icon={ArrowUpRight} />
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
