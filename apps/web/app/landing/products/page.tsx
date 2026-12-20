import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { ProductsStory } from "@/components/landing/ekarvo/studio/StudioStories";

export const metadata = createSeoMetadata({
  title: "Products",
  description:
    "Plan work across people and AI in Pulse. Drive coordinates execution across tools and sends verified outcomes back to Pulse.",
  pathname: "/landing/products",
});

export default function ProductsPage() {
  return (
    <EditorialPage active="Products">
      <ProductsStory />
    </EditorialPage>
  );
}
