import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardCheck, ScanLine } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { PrivateDemoForm } from "@/components/landing/ekarvo/editorial/PrivateDemoForm";
import styles from "@/components/landing/ekarvo/editorial/private-demo.module.css";

export const metadata = createSeoMetadata({
  title: "Request a Private Demo — Ekarvo",
  description:
    "Bring a delivery decision to a private Ekarvo demonstration. Explore the options, trade-offs and evidence you would need to act.",
  pathname: "/landing/contact",
});

const demoSteps = [
  {
    icon: ScanLine,
    title: "Identify the decision",
    detail:
      "Tell us which part of delivery you want to improve.",
  },
  {
    icon: CalendarClock,
    title: "Walk through the options",
    detail:
      "See how Ekarvo handles the constraints in a comparable scenario.",
  },
  {
    icon: ClipboardCheck,
    title: "Define what success looks like",
    detail:
      "Agree on a workflow and what you would need to see in a pilot.",
  },
] as const;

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
      <section className={styles.stage} aria-labelledby="contact-title">
        <div className={`ed-wrap ${styles.layout}`}>
          <div className={styles.introduction}>
            <h1 id="contact-title">Let’s talk about your operation.</h1>
            <p className={styles.lead}>
              Bring a delivery decision you’re facing. We’ll show you how Ekarvo
              could help you make it, put it into practice and verify what happened.
            </p>
          </div>

          <PrivateDemoForm key={interest} interest={interest} />

          <div className={styles.guide}>
            <div className={styles.agenda}>
              <h2 className={styles.nextTitle}>Your walkthrough</h2>
              <ol className={styles.notes}>
                {demoSteps.map(({ icon: Icon, title, detail }) => (
                  <li key={title}>
                    <Icon size={20} aria-hidden="true" />
                    <div>
                      <strong>{title}</strong>
                      <p>{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className={styles.secondary}>
              {supportEmail && (
                <p>
                  Direct inquiry{" "}
                  <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
                </p>
              )}
              <Link className="ed-link" href="/landing/demo">
                Try an interactive example <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link className="ed-link" href="/landing/legal/contact-us">
                Legal &amp; registered office details{" "}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </EditorialPage>
  );
}
