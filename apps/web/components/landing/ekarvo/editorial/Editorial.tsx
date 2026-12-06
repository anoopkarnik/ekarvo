import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteFooter, SiteHeader } from "../SiteChrome";
import "../../../../app/landing/editorial.css";

export const productPaths = {
  pulse: "/landing/products/operations-os",
  drive: "/landing/products/autonomous-execution",
} as const;

export function DemoLink({
  product,
  children = "Request a private demo",
}: {
  product?: keyof typeof productPaths;
  children?: ReactNode;
}) {
  const slug = product ? productPaths[product].split("/").at(-1) : null;
  return (
    <Link
      className="ed-btn"
      href={slug ? `/landing/contact?product=${slug}` : "/landing/contact"}
    >
      {children} <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  );
}

export function EditorialPage({
  active,
  children,
}: {
  active?: string;
  children: ReactNode;
}) {
  return (
    <div className="ek-site marketing-site ed-site" id="page-top">
      <SiteHeader active={active} editorial />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter editorial />
    </div>
  );
}

export function EditorialHero({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  return (
    <div className="ed-wrap ed-hero ed-grid">
      <h1>{title}</h1>
      <div>
        <p>{lead}</p>
        {children}
      </div>
    </div>
  );
}

export function EditorialClose({
  title,
  product,
}: {
  title: string;
  product?: keyof typeof productPaths;
}) {
  return (
    <section className="ed-close">
      <div className="ed-wrap">
        <h2>{title}</h2>
        <DemoLink product={product} />
      </div>
    </section>
  );
}
