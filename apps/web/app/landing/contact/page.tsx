import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PrivateDemoForm } from "@/components/landing/ekarvo/editorial/PrivateDemoForm";
import styles from "@/components/landing/ekarvo/editorial/private-demo.module.css";

export const metadata = createSeoMetadata({
  title: "Request a Private Demo — Ekarvo",
  description:
    "Walk through one delivery decision with the Ekarvo team, from operating constraints to the evidence you need to act.",
  pathname: "/landing/contact",
});

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const { product } = await searchParams;
  const interest =
    product === "operations-os" || product === "autonomous-execution"
      ? product
      : "not-sure";
  return (
    <EditorialPage>
      <EditorialHero
        title="Request a private demo."
        lead="Bring a delivery decision you’re facing. We’ll use synthetic data to walk through the options, the trade-offs and the evidence you’d need to act."
      />
      <section className="ed-wrap ed-section" aria-label="Demo request details">
        <div className={styles.layout}>
          <div>
            <h2>Start with one workflow.</h2>
            <ul className={styles.notes}>
              <li>
                <strong>Assess a commitment</strong>See whether the team can
                take on new work within its capacity and service obligations.
              </li>
              <li>
                <strong>Respond to a shortfall</strong>Compare a staffing move
                and overtime before deciding which teams absorb the change.
              </li>
              <li>
                <strong>Evaluate an execution step</strong>Discuss what could be
                assisted or automated and what evidence would prove completion.
              </li>
            </ul>
          </div>
          <PrivateDemoForm interest={interest} />
        </div>
      </section>
    </EditorialPage>
  );
}
