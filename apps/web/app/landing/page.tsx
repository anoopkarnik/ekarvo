import LandingPage from "@/blocks/landing/LandingPage";
import { createSeoMetadata } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: "Enterprise operations, moving as one.",
  siteName: "EKARVO",
  description:
    "Explore Ekarvo Pulse for operational decisions and Ekarvo Drive for executing approved procedures and verifying results.",
  pathname: "/landing",
});

export default function Page() {
  return <LandingPage />;
}
