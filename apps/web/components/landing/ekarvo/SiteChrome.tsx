import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Icon } from "./marketing/Icon";
import { MarketingLogin } from "./marketing/SiteHeader";
import { marketingHref } from "./marketing/navigation";

export { Icon } from "./marketing/Icon";
export { SiteHeader } from "./marketing/SiteHeader";

// Shared by marketing, legal and auth surfaces. Only route/menu state needs a client boundary.
export function SiteFooter({ editorial = false }: { editorial?: boolean }) {
  return (
    <footer className="site-footer">
      <div className={editorial ? "ed-wrap" : "container"}>
        <div className="footer-top">
          <div>
            <Link href={marketingHref("/")} className="wordmark">
              EKARVO
            </Link>
            {editorial ? (
              <p className="footer-signature">
                Ekarvo.
                <br />
                The Autonomous Execution Company.
              </p>
            ) : (
              <>
                <p className="footer-signature">See it through.</p>
                <p>The Autonomous Execution Company.</p>
              </>
            )}
          </div>
          <div>
            <p className="footer-label">Products</p>
            {editorial ? (
              <>
                <Link href={marketingHref("/products")}>Products overview</Link>
                <Link href={marketingHref("/products/operations-os")}>Ekarvo Pulse</Link>
                <Link href={marketingHref("/products/autonomous-execution")}>Ekarvo Drive</Link>
                <Link href={marketingHref("/industries")}>Industries</Link>
              </>
            ) : (
              <>
                <Link href={marketingHref("/products/operations-os")}>Ekarvo Pulse</Link>
                <Link href={marketingHref("/products/autonomous-execution")}>Ekarvo Drive</Link>
                <Link href={marketingHref("/platform")}>The shared platform</Link>
              </>
            )}
          </div>
          <div>
            <p className="footer-label">{editorial ? "Company" : "Explore"}</p>
            <Link href={marketingHref("/approach")}>{editorial ? "Approach" : "Our approach"}</Link>
            <Link href={marketingHref("/platform")}>{editorial ? "Platform" : "Platform architecture"}</Link>
            <Link href={marketingHref("/trust")}>{editorial ? "Trust" : "Trust & control"}</Link>
            <Link href={marketingHref("/company")}>Company</Link>
          </div>
          <div>
            <p className="footer-label">{editorial ? "Contact" : "Connect"}</p>
            <Link href={marketingHref("/contact")}>
              {editorial ? "Request a private demo" : "Discuss a workflow"}{" "}
              <Icon icon={ArrowUpRight} />
            </Link>
            <MarketingLogin />
            {!editorial && (
              <a href="/downloads/ekarvo-overview.txt" download>
                Download overview <Icon icon={ArrowDown} />
              </a>
            )}
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            Ekarvo. The Autonomous Execution Company.
          </p>
          <div>
            <Link href="/landing/legal/privacy-policy">Privacy</Link>
            <Link href="/landing/legal/terms-of-service">Terms</Link>
            <Link href="/landing/legal/cancellation-refund-policies">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
