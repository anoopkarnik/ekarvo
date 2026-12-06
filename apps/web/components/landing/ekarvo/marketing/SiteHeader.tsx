"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowUpRight, ChevronDown, Menu, Route, X } from "lucide-react";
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
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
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
      if (productsOpen) {
        if (dropdownRef.current?.contains(document.activeElement)) trigger.current?.focus();
        closeDropdown();
      }
      if (menu.current?.open) {
        menu.current.removeAttribute("open");
        menu.current.querySelector("summary")?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (editorial && menu.current?.open && !menu.current.contains(event.target as Node)) closeMenu();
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
  }, [editorial, productsOpen]);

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
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) closeDropdown();
                }}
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
                    ref={trigger}
                    aria-controls={productsOpen ? panelId : undefined}
                    aria-label="Toggle Products menu"
                    aria-expanded={productsOpen}
                    onClick={() => {
                      if (productsOpen) closeDropdown();
                      else setClickOpen(true);
                    }}
                  >
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                </div>
                {productsOpen && (
                  <div id={panelId} className="ed-nav-panel" role="group" aria-label="Products submenu">
                    {[
                      { name: "Pulse", path: "/products/operations-os", detail: "Plan capacity and review delivery.", Symbol: Activity },
                      { name: "Drive", path: "/products/autonomous-execution", detail: "Explore a controlled execution workflow.", Symbol: Route },
                    ].map(({ name, path, detail, Symbol }) => (
                      <Link key={path} href={marketingHref(path)} onClick={closeDropdown} className="ed-nav-product-card">
                        <span className="ed-nav-symbol" aria-hidden="true"><Symbol size={21} /></span>
                        <span className="ed-nav-product-head"><strong>{name}</strong><span>{detail}</span></span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </Link>
                    ))}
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
            Menu <Icon icon={Menu} />{editorial && <X className="ed-menu-close" size={20} aria-hidden="true" />}
          </summary>
          <nav
            aria-label="Mobile navigation"
            onClick={(event) => {
              if ((event.target as Element).closest("a")) closeMenu();
            }}
          >
            {links.map(([label, href]) => (
              <React.Fragment key={href}>
                <Link href={href} aria-current={current(label, href)}>{label}</Link>
                {editorial && label === "Products" && (
                  <div className="ed-mobile-products">
                    <Link href={marketingHref("/products/operations-os")}><Activity size={17} aria-hidden="true" /> Ekarvo Pulse</Link>
                    <Link href={marketingHref("/products/autonomous-execution")}><Route size={17} aria-hidden="true" /> Ekarvo Drive</Link>
                  </div>
                )}
              </React.Fragment>
            ))}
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
