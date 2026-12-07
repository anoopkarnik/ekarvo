"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  Layers,
  Menu,
  Route,
  X,
} from "lucide-react";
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
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();
  const [productsMenu, setProductsMenu] = useState<"hover" | "pinned" | null>(
    null,
  );
  const productsOpen = productsMenu !== null;
  const clearHoverTimer = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };
  const closeDropdown = () => {
    clearHoverTimer();
    setProductsMenu(null);
  };

  const closeMenu = () => menu.current?.removeAttribute("open");

  useEffect(() => () => clearHoverTimer(), []);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (productsOpen) {
        if (dropdownRef.current?.contains(document.activeElement))
          trigger.current?.focus();
        closeDropdown();
      }
      if (menu.current?.open) {
        menu.current.removeAttribute("open");
        menu.current.querySelector("summary")?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        editorial &&
        menu.current?.open &&
        !menu.current.contains(event.target as Node)
      )
        closeMenu();
      if (
        productsOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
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
    (
      active
        ? active === label || active === href
        : pathname === href || pathname?.startsWith(`${href}/`)
    )
      ? ("page" as const)
      : undefined;

  const links = editorial ? EDITORIAL_NAV : MARKETING_NAV;
  const cta = editorial ? "Request a private demo" : "Discuss a workflow";

  return (
    <header
      className={`site-header${cinematic ? " site-header--cinematic" : ""}`}
    >
      <div className="container header-inner">
        <Link
          href={marketingHref("/")}
          className="wordmark"
          aria-label="Ekarvo home"
        >
          EKARVO
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) =>
            editorial && label === "Products" ? (
              <div
                key={href}
                ref={dropdownRef}
                className="ed-nav-dropdown"
                onMouseEnter={() => {
                  clearHoverTimer();
                  setProductsMenu((mode) => mode ?? "hover");
                }}
                onMouseLeave={() => {
                  clearHoverTimer();
                  hoverTimer.current = setTimeout(() => {
                    if (
                      !dropdownRef.current?.contains(document.activeElement)
                    ) {
                      setProductsMenu((mode) =>
                        mode === "hover" ? null : mode,
                      );
                    }
                  }, 140);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    closeDropdown();
                }}
              >
                <div className="ed-nav-dropdown-trigger">
                  <Link href={href} aria-current={current(label, href)}>
                    {label}
                  </Link>
                  <button
                    type="button"
                    className="ed-nav-caret"
                    ref={trigger}
                    aria-controls={panelId}
                    aria-label="Toggle Products menu"
                    aria-expanded={productsOpen}
                    onClick={() => {
                      clearHoverTimer();
                      setProductsMenu((mode) =>
                        mode === "pinned" ? null : "pinned",
                      );
                    }}
                  >
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                </div>
                <div
                  id={panelId}
                  className="ed-nav-panel"
                  role="group"
                  aria-label="Products submenu"
                  hidden={!productsOpen}
                >
                  {[
                    {
                      brandPrefix: "Ekarvo ",
                      name: "Pulse",
                      path: "/products/operations-os",
                      detail:
                        "Plan capacity, manage delivery and see the economics",
                      Symbol: Activity,
                      variant: "pulse",
                    },
                    {
                      brandPrefix: "Ekarvo ",
                      name: "Drive",
                      path: "/products/autonomous-execution",
                      detail:
                        "Apply your rules across systems and verify the outcome",
                      Symbol: Route,
                      variant: "drive",
                    },
                    {
                      brandPrefix: "",
                      name: "Products overview",
                      path: "/products",
                      detail:
                        "How Pulse and Drive connect planning to execution",
                      Symbol: Layers,
                      variant: "overview",
                    },
                  ].map(
                    ({ brandPrefix, name, path, detail, Symbol, variant }) => (
                      <Link
                        key={path}
                        href={marketingHref(path)}
                        aria-current={
                          pathname === marketingHref(path) ? "page" : undefined
                        }
                        onClick={closeDropdown}
                        className={`ed-nav-product-card ed-nav-product-card--${variant}`}
                      >
                        <span className="ed-nav-symbol" aria-hidden="true">
                          <Symbol size={20} />
                        </span>
                        <span className="ed-nav-product-head">
                          <strong>
                            {brandPrefix && (
                              <span aria-hidden="true" className="ed-nav-brand">
                                {brandPrefix}
                              </span>
                            )}
                            {name}
                          </strong>
                          <span>{detail}</span>
                        </span>
                        <ArrowUpRight
                          className="ed-nav-arrow"
                          size={16}
                          aria-hidden="true"
                        />
                      </Link>
                    ),
                  )}
                </div>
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
            {editorial && (
              <X className="ed-menu-close" size={20} aria-hidden="true" />
            )}
          </summary>
          <nav
            aria-label="Mobile navigation"
            onClick={(event) => {
              if ((event.target as Element).closest("a")) closeMenu();
            }}
          >
            {links.map(([label, href]) => (
              <React.Fragment key={href}>
                <Link href={href} aria-current={current(label, href)}>
                  {label}
                </Link>
                {editorial && label === "Products" && (
                  <div className="ed-mobile-products">
                    <Link href={marketingHref("/products/operations-os")}>
                      <Activity size={17} aria-hidden="true" /> Ekarvo Pulse
                    </Link>
                    <Link
                      href={marketingHref("/products/autonomous-execution")}
                    >
                      <Route size={17} aria-hidden="true" /> Ekarvo Drive
                    </Link>
                  </div>
                )}
              </React.Fragment>
            ))}
            <MarketingLogin />
            <Link
              className={editorial ? "ed-mobile-cta" : undefined}
              href={marketingHref("/contact")}
            >
              {cta} <Icon icon={ArrowUpRight} />
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
