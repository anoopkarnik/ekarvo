import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { PrivateDemoWorkspace } from "@/components/landing/ekarvo/editorial/PrivateDemoForm";
import styles from "@/components/landing/ekarvo/editorial/private-demo.module.css";

export const metadata = createSeoMetadata({
  title: "Request a Private Demo — Ekarvo",
  description:
    "Bring a delivery decision to a private Ekarvo demonstration. Explore the options, trade-offs and evidence you would need to act.",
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
  const supportEmail =
    process.env.NEXT_PUBLIC_SUPPORT_MAIL?.trim() || "support@bayesian-labs.com";

  return (
    <EditorialPage>
      <section className={styles.stage} aria-labelledby="contact-title">
        <PrivateDemoWorkspace
          key={interest}
          interest={interest}
          supportEmail={supportEmail}
        />
      </section>
    </EditorialPage>
  );
}
