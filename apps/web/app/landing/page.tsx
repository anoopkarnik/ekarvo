import LandingPage from "@/blocks/landing/LandingPage";
import { createSeoMetadata } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: "People and agents. One enterprise.",
  siteName: "EKARVO",
  description:
    "Explore Ekarvo Pulse for operational intelligence and Ekarvo Drive for governed autonomous execution. Connect decisions, expertise and verified outcomes.",
  pathname: "/landing",
});

export default function Page() {
  return <LandingPage />;
}
