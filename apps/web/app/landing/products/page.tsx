import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { HeroOperatingHorizon } from "@/components/landing/ekarvo/products/HeroOperatingHorizon";
import {
  DriveProductStage,
  PulseProductStage,
} from "@/components/landing/ekarvo/products/PulseDriveShowcase";
import { DisruptionStoryExperience } from "@/components/landing/ekarvo/products/DisruptionStoryExperience";
import { ExpertisePrismGraphic } from "@/components/landing/ekarvo/products/ExpertisePrismGraphic";
import { ConnectedEnterpriseMap } from "@/components/landing/ekarvo/products/ConnectedEnterpriseMap";

const title = "Products — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Capture enterprise expertise once, anticipate operational exposure with Pulse, and govern reliable execution with Drive.",
  pathname: "/landing/products",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function ProductsPage() {
  return (
    <MarketingShell active="Products">
      {/* EXPERIENCE 1 — MONUMENTAL OPERATING HORIZON HERO */}
      <section className="ek-band ek-band--hero" style={{ paddingBlock: "2.85rem 3.5rem", borderBottom: 0 }}>
        <div className="container">
          <div className="ek-products-hero-top">
            <div>
              <h1 style={{ fontSize: "clamp(2.45rem, 4.3vw, 3.85rem)", maxWidth: "16ch" }}>
                See the shift early. Govern every outcome.
              </h1>
            </div>
            <div className="ek-products-hero-aside">
              <p className="lead" style={{ margin: "0 0 1.25rem", fontSize: "1.08rem" }}>
                Ekarvo turns institutional knowledge into reusable skills—linking
                Pulse forecasting and commercial trade-offs to Drive execution
                across your operations.
              </p>
              <Link className="button" href="/landing/contact?intent=demo">
                Request private walkthrough <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <HeroOperatingHorizon />
        </div>
      </section>

      {/* EXPERIENCE 2A — MEET PULSE (REAL PRODUCT COMPOSITION ON OBSIDIAN) */}
      <section className="ek-band ek-band--obsidian" style={{ borderBottom: 0 }}>
        <div className="container">
          <PulseProductStage />
        </div>
      </section>

      {/* EXPERIENCE 2B — MEET DRIVE (GOVERNED EXECUTION ENGINE ON STONE) */}
      <section className="ek-band ek-band--stone">
        <div className="container">
          <DriveProductStage />
        </div>
      </section>

      {/* EXPERIENCE 3 — ONE DISRUPTION, RESOLVED ACROSS SHARED STATE */}
      <section className="ek-band" style={{ background: "#f7f6f2" }}>
        <div className="container">
          <div style={{ maxWidth: "42rem", marginBottom: "2.25rem" }}>
            <h2 style={{ marginBottom: "0.75rem" }}>
              Follow one service surge from signal to verified close.
            </h2>
            <p style={{ margin: 0 }}>
              Step through how the same staffing commitment, backlog, and margin
              figures evolve when intelligence connects directly to execution.
            </p>
          </div>
          <DisruptionStoryExperience />
        </div>
      </section>

      {/* EXPERIENCE 4 — SIGNATURE EKARVO VISUAL: EXPERTISE BECOMES REUSABLE */}
      <section className="ek-band ek-band--obsidian">
        <div className="container">
          <div className="ek-products-split-head">
            <h2>Teach the enterprise once. Apply expertise everywhere.</h2>
            <p style={{ margin: 0 }}>
              Rather than maintaining separate fragile agents per queue, Ekarvo
              packages policies and domain judgment into reusable skills that
              work identically across systems and teams.
            </p>
          </div>
          <ExpertisePrismGraphic />
        </div>
      </section>

      {/* EXPERIENCE 5 — THE CONNECTED ENTERPRISE ENVIRONMENT */}
      <section className="ek-band ek-band--stone" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-products-split-head">
            <h2>Built to work with the systems you already rely on.</h2>
            <p style={{ margin: 0 }}>
              Voice support, document extraction, authorized APIs, and
              human oversight operate together around existing ERP, CRM, and
              client systems without disruptive replacements.
            </p>
          </div>
          <ConnectedEnterpriseMap />
        </div>
      </section>

      {/* EXPERIENCE 6 — AUTHORITATIVE INVITATION */}
      <section className="ek-band ek-band--obsidian" style={{ borderBottom: 0, paddingBlock: "5rem" }}>
        <div className="container">
          <div className="ek-products-invite">
            <div style={{ maxWidth: "38rem" }}>
              <h2 style={{ marginBottom: "0.9rem" }}>
                Move from isolated automation to governed operations.
              </h2>
              <p style={{ margin: 0 }}>
                Explore Ekarvo Pulse and Ekarvo Drive inside an isolated
                walkthrough tailored to your delivery hubs, client commitments,
                and governance controls.
              </p>
            </div>
            <div className="ek-products-invite-actions">
              <Link className="button" href="/landing/contact?intent=demo">
                Schedule private demonstration <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link className="product-link ek-link-mint" href="/landing/platform">
                Inspect shared architecture <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .ek-products-hero-top {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
          gap: 3rem;
          align-items: end;
          margin-bottom: 2.25rem;
        }
        .ek-products-split-head {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          gap: 2.5rem;
          align-items: end;
          margin-bottom: 2.25rem;
        }
        .ek-products-invite {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 2rem;
        }
        .ek-products-invite-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 1.5rem;
        }
        @media (max-width: 960px) {
          .ek-products-hero-top,
          .ek-products-split-head {
            grid-template-columns: 1fr;
            gap: 1.25rem;
          }
        }
      `}</style>
    </MarketingShell>
  );
}
