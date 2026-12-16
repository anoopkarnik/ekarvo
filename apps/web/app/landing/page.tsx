import LandingPage from "@/blocks/landing/LandingPage";
import { createSeoMetadata } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: "An enterprise that acts as one.",
  siteName: "EKARVO",
  description:
    "Explore Ekarvo Pulse for operational intelligence and Ekarvo Drive for governed autonomous execution across enterprise systems.",
  pathname: "/landing",
});

export default function Page() {
  return <LandingPage />;
}
