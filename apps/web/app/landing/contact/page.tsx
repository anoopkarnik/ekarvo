import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardList, Mail } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { PrivateDemoForm } from "@/components/landing/ekarvo/editorial/PrivateDemoForm";
import styles from "@/components/landing/ekarvo/editorial/private-demo.module.css";

export const metadata = createSeoMetadata({
  title: "Request a Private Demo — Ekarvo",
  description:
    "Bring a delivery decision to a private demonstration. See the options, trade-offs and evidence in a synthetic example.",
  pathname: "/landing/contact",
});

const demoSteps = [
  {
    icon: Mail,
    title: "We review your request",
    detail:
      "Describe the decision and where the work gets stuck. A short description is enough.",
  },
  {
    icon: CalendarClock,
    title: "We tailor the walkthrough",
    detail:
      "We use synthetic examples to examine the delivery options and constraints you describe.",
  },
  {
    icon: ClipboardList,
    title: "We discuss what a pilot would need",
    detail:
      "Identify a bounded workflow, the evidence to measure and the right people to involve.",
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
      <section
        className={`ed-wrap ed-section ${styles.layout}`}
        aria-label="Contact and private demonstration request"
      >
        <div className={styles.introduction}>
          <h1>Let’s talk about your operation.</h1>
          <p className={styles.lead}>
            Bring a delivery decision you’re facing. We’ll explore the options
            and the evidence you’d need to act.
          </p>

          <h2 className={styles.nextTitle}>What happens next</h2>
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

          <div className={styles.secondary}>
            {supportEmail && (
              <p>
                Direct inquiry{" "}
                <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
              </p>
            )}
            <Link className="ed-link" href="/landing/legal/contact-us">
              Legal &amp; registered office details{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <PrivateDemoForm key={interest} interest={interest} />
      </section>
    </EditorialPage>
  );
}
