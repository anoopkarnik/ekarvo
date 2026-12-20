import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { DriveStory } from "@/components/landing/ekarvo/studio/StudioStories";

export const metadata = createSeoMetadata({
  title: "Ekarvo Drive",
  description:
    "Turn enterprise expertise into execution. Capture knowledge, build reusable expertise, execute work across people and software and verify outcomes.",
  pathname: "/landing/products/autonomous-execution",
});

export default function DrivePage() {
  return (
    <EditorialPage active="Products">
      <DriveStory />
    </EditorialPage>
  );
}
