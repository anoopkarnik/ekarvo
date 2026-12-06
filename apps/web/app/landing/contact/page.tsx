import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PrivateDemoForm } from "@/components/landing/ekarvo/editorial/PrivateDemoForm";
import styles from "@/components/landing/ekarvo/editorial/private-demo.module.css";

export const metadata = createSeoMetadata({
  title: "Request a Private Demo — Ekarvo",
  description:
    "Let's talk about your operation. Tell us what you want to improve and explore how Ekarvo could fit your delivery environment.",
  pathname: "/landing/contact",
});

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const { product } = await searchParams;
  const interest =
    product === "operations-os" ||
    product === "autonomous-execution" ||
    product === "platform" ||
    product === "partnership"
      ? product
      : "not-sure";
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_MAIL?.trim();

  return (
    <EditorialPage>
      <section className="ed-wrap ed-section" style={{ paddingTop: "clamp(2.5rem, 5vw, 4rem)" }} aria-label="Contact and private demonstration request">
        <div
          className={styles.layout}
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 0.72fr) minmax(0, 1fr)",
            gap: "clamp(2rem, 5vw, 4.5rem)",
            alignItems: "start",
          }}
        >
          {/* Left 42% */}
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <h1
              style={{
                fontSize: "clamp(2.55rem, 4.5vw, 4rem)",
                fontWeight: 560,
                lineHeight: 1.04,
                letterSpacing: "-0.045em",
                margin: 0,
                color: "#102F29",
              }}
            >
              Let’s talk about your operation.
            </h1>
            <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#52645A" }}>
              Tell us what you want to improve. We will explore how Ekarvo could fit your delivery environment.
            </p>

            <ul className={styles.notes}>
              <li>
                <strong>Assess capacity</strong>Evaluate whether teams can absorb new volume without risking donor queues.
              </li>
              <li>
                <strong>Compare contract economics</strong>See how efficiency improvements affect revenue and contribution across staffing or fixed-fee contracts.
              </li>
              <li>
                <strong>Scope one workflow</strong>Inspect what procedures, software lookups and human approvals fit together safely.
              </li>
            </ul>

            <div style={{ paddingTop: "0.75rem", borderTop: "1px solid #CFD9D3", display: "grid", gap: "0.35rem", fontSize: "0.9rem", color: "#52645A" }}>
              {supportEmail && (
                <div>
                  Direct inquiry:{" "}
                  <a href={`mailto:${supportEmail}`} style={{ color: "#176B61", fontWeight: 650 }}>
                    {supportEmail}
                  </a>
                </div>
              )}
              <Link className="ed-link" href="/landing/legal/contact-us">
                Legal &amp; registered office details <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right 58% */}
          <PrivateDemoForm interest={interest} />
        </div>
      </section>
    </EditorialPage>
  );
}
