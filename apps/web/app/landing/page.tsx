import LandingPage from "@/blocks/landing/LandingPage";
import { createSeoMetadata } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: "People and agents. One commitment.",
  siteName: "EKARVO",
  description:
    "Explore how Ekarvo is building Pulse and Drive to plan work across people and AI agents, govern execution and measure the cost of verified outcomes.",
  pathname: "/landing",
});

export default function Page() {
  return <LandingPage />;
}
