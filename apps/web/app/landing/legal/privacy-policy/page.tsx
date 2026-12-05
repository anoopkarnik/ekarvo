import { getQueryClient, trpc } from "@/trpc/server";
import type { ReactElement } from "react";
import PrivacyPolicy from "@/blocks/landing/PrivacyPolicy";
import type { Metadata } from "next";
import { siteMetadata } from "@/lib/site-config/metadata";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata({
    title: "Privacy Policy",
    description:
      "Review how Ekarvo collects, protects, retains, and deletes personal data submitted across our enterprise intelligence website and evaluation forms.",
    pathname: "/landing/legal/privacy-policy",
  });
}

const Page = async (): Promise<ReactElement> => {
  const queryClient = getQueryClient();
  const data = await queryClient.ensureQueryData(
    trpc.landing.getLandingInfo.queryOptions(),
  );
  return <PrivacyPolicy privacyPolicy={data.privacyPolicy} />;
};

export default Page;
