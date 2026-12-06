import { notFound } from "next/navigation";
import { KineticGalleryClient } from "@/components/landing/ekarvo/kinetic/KineticGalleryClient";

export const dynamic = "force-dynamic";

export default function KineticGalleryPage() {
  // Strictly development-only visual QA harness; return 404 in production.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return <KineticGalleryClient />;
}
