import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PulsePageClient } from "@/components/landing/ekarvo/pulse-page/PulsePageClient";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "@/components/landing/ekarvo/pulse-page/pulse-drive-pages.css";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Pulse",
  description:
    "Run the operation with the whole picture. Connect forecast demand, qualified workforce capacity, service commitments and commercial economics.",
  pathname: "/landing/products/operations-os",
});

export default function PulsePage() {
  return (
    <EditorialPage active="Products">
      <PulsePageClient />
      <EditorialClose title="Bring your next operating decision." product="pulse" />
    </EditorialPage>
  );
}
