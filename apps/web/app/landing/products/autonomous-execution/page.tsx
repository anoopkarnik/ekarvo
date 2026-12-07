import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import {
  DriveJourneyHero,
  DriveKnowledgeFlow,
} from "@/components/landing/ekarvo/drive-page/DriveJourney";
import { DriveExecutionJourney } from "@/components/landing/ekarvo/drive-page/DriveExecutionJourney";
import "@/components/landing/ekarvo/drive-page/drive-journey.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Drive",
  description:
    "Turn enterprise expertise into execution. Capture knowledge, build reusable expertise, execute work across people and software and verify outcomes.",
  pathname: "/landing/products/autonomous-execution",
});

export default function DrivePage() {
  return (
    <EditorialPage active="Products">
      <div className="dr-page">
        <DriveJourneyHero />
        <DriveKnowledgeFlow />
        <DriveExecutionJourney />
        <EditorialClose title="Put your enterprise expertise to work." product="drive" />
      </div>
    </EditorialPage>
  );
}
