import LandingPage from "@/blocks/landing/LandingPage";
import { createSeoMetadata } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: "Expertise, woven in.",
  siteName: "EKARVO",
  description:
    "See how Ekarvo Pulse finds gaps in an operating plan and Ekarvo Drive follows approved procedures through to verified results.",
  pathname: "/landing",
});

export default function Page() {
  return <LandingPage />;
}
