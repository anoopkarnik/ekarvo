import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { DriveCaseHero } from "@/components/landing/ekarvo/product-pages/ProductCaseHero";
import { DriveKnowledgeToExpertise } from "@/components/landing/ekarvo/drive-page/DriveKnowledgeToExpertise";
import { DriveExpertiseReuse } from "@/components/landing/ekarvo/drive-page/DriveExpertiseReuse";
import { DriveMultimodalStudio } from "@/components/landing/ekarvo/drive-page/DriveMultimodalStudio";
import { DriveProductExplorer } from "@/components/landing/ekarvo/drive-page/DriveProductExplorer";
import { DriveVerificationWorkspace } from "@/components/landing/ekarvo/drive-page/DriveVerificationWorkspace";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "@/components/landing/ekarvo/pulse-page/pulse-drive-pages.css";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Drive",
  description:
    "Turn enterprise expertise into execution. Capture knowledge, build reusable expertise, execute work across people and software and verify outcomes.",
  pathname: "/landing/products/autonomous-execution",
});

export default function DrivePage() {
  return (
    <EditorialPage active="Products">
      <div className="ed-drive-detail">
        <DriveCaseHero />
        <DriveKnowledgeToExpertise />
        <DriveExpertiseReuse />
        <DriveMultimodalStudio />
        <DriveProductExplorer />
        <DriveVerificationWorkspace />
        <EditorialClose
          title="Put your enterprise expertise to work."
          product="drive"
        />
      </div>
    </EditorialPage>
  );
}
