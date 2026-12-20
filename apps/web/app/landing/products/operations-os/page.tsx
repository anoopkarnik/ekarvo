import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { PulsePageClient } from "@/components/landing/ekarvo/pulse-page/PulsePageClient";
import "@/components/landing/ekarvo/pulse-page/pulse-editorial.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Pulse",
  description:
    "Manage people, AI assistants and autonomous agents together. Forecast demand, guide live calls and turn quality reviews into personalized training.",
  pathname: "/landing/products/operations-os",
});

export default function PulsePage() {
  return (
    <EditorialPage active="Products">
      <PulsePageClient />
    </EditorialPage>
  );
}
