import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConnectedHeroScene } from "./ConnectedHeroScene";
import { ProductExhibition } from "./ProductExhibition";
import { ExpertiseAssembly } from "./ExpertiseAssembly";
import { ExecutionFabric } from "./ExecutionFabric";
import { ConversationalIntelligence } from "./ConversationalIntelligence";
import { ProductsHero, ProductsSurfaces } from "./ProductsStory";
import { OutcomeFeedback } from "./OutcomeFeedback";
import { PulseWorkspaceChapters } from "./PulseWorkspaceChapters";
import { DriveWorkspaceShowcase } from "./DriveWorkspaceShowcase";
import { IndustryLandscape } from "./IndustryLandscape";
import { DeliveryShiftVisual } from "./DeliveryShiftVisual";

afterEach(cleanup);

describe("Ekarvo customer-facing product and platform visuals", () => {
  it("renders Pulse operations workspace and Drive invoice reconciliation hero", () => {
    render(<ConnectedHeroScene forcedReducedMotion />);
    expect(screen.getAllByRole("link", { name: "Explore Ekarvo Pulse" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Explore Ekarvo Drive" }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Drive \/ Invoice reconciliation/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Approved allocation/)).toBeVisible();
  });

  it("switches ProductExhibition between Ekarvo Pulse and Ekarvo Drive", () => {
    render(<ProductExhibition />);
    expect(screen.getByText("See the whole operation.")).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Ekarvo Drive" }));
    expect(screen.getByText("Put enterprise expertise to work.")).toBeVisible();
  });

  it("renders two-page SOP spread and animated text strip transformation", () => {
    render(<ExpertiseAssembly forcedReducedMotion />);
    expect(screen.getByText(/AP POLICY · REV 4.1/)).toBeVisible();
    expect(screen.getByText(/Section 3.1 · Scope/)).toBeVisible();
    expect(screen.getByText("Invoice matching")).toBeVisible();
  });

  it("switches scenarios cleanly on open forest enterprise work surface", () => {
    render(<ExecutionFabric forcedReducedMotion />);
    expect(screen.getAllByText(/CX-310/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Reconcile an invoice" }));
    expect(screen.getAllByText(/INV-912/).length).toBeGreaterThan(0);
  });

  it("drives Jordan & Ekarvo conversation timeline, playback controls and Review assumptions", () => {
    render(<ConversationalIntelligence forcedReducedMotion />);
    expect(screen.getByText(/Could we take on another two hundred requests/, { selector: "p" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Can we take 200 more?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Constraint" }));
    expect(screen.getByRole("heading", { name: "200 requests short" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reallocate" }));
    expect(screen.getByText("80 requests still uncovered")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Combined plan" }));
    expect(screen.getByRole("heading", { name: "1,200 requests covered in the plan" })).toBeVisible();
    expect(screen.getByText("Proposed plan · approval pending")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Review assumptions" }));
    expect(screen.getByText("Before you approve")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Play conversation" }));
    expect(screen.getByRole("button", { name: "Pause conversation" })).toBeVisible();
  });

  it("tracks conditional request capacity and the execution exception", () => {
    render(<ProductsHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Scale delivery/);
    expect(screen.getByRole("img", { name: "1,000 of 1,200 requests planned" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Explore Ekarvo Pulse" })).toHaveAttribute(
      "href",
      "/landing/products/operations-os",
    );
    expect(screen.getByRole("link", { name: "Explore Ekarvo Drive" })).toHaveAttribute(
      "href",
      "/landing/products/autonomous-execution",
    );

    fireEvent.click(screen.getByRole("button", { name: /Build the plan/ }));
    expect(screen.getByRole("img", { name: "1,120 of 1,200 requests planned" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Verify the work/ }));
    expect(screen.getByRole("img", { name: "1,200 of 1,200 requests planned" })).toBeVisible();
    expect(screen.getByText("Security review required")).toBeVisible();
  });

  it("keeps the same record and its evidence across connected work surfaces", () => {
    render(<ProductsSurfaces />);
    expect(screen.getByText("Access request · SR-4082")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "APIs" }));
    expect(screen.getByText("Policy service · SR-4082")).toBeInTheDocument();
    expect(screen.getByText("Access control v4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Human assistance" }));
    expect(screen.getByText("Approval queue · SR-4082")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Awaiting approval");
  });

  it("updates reconciled outcome timeline between 1,198 accepted and pre-execution 1,120", () => {
    render(<OutcomeFeedback forcedReducedMotion />);
    expect(screen.getAllByText(/1,198 inv\./).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Updated operating plan" }));
    expect(screen.getAllByText(/1,120 inv\./).length).toBeGreaterThan(0);
  });

  it("switches all seven Pulse capability chapters and defaults Drive to Execution", () => {
    render(<PulseWorkspaceChapters />);
    fireEvent.click(screen.getByRole("tab", { name: "Economics" }));
    expect(screen.getByText("See the economics behind every decision.")).toBeVisible();
    cleanup();
    render(<DriveWorkspaceShowcase />);
    expect(screen.getByText(/Invoice Reconciliation · Batch #INV-4082/)).toBeVisible();
    expect(screen.getByText("TAX INVOICE")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Expertise" }));
    expect(screen.getByText("Reusable Expertise Library")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Evaluations" }));
    expect(screen.getByText(/CASE-03/)).toBeVisible();
  });

  it("switches the illustrative industry scenario and renders the panoramic shift", () => {
    render(<IndustryLandscape />);
    expect(screen.getByRole("radio", { name: "Healthcare RCM" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Enterprise Shared Services" }));
    expect(screen.getByRole("heading", { name: "Protect the close window." })).toBeVisible();
    expect(screen.getByRole("link", { name: "Discuss this workflow" })).toHaveAttribute(
      "href",
      "/landing/contact?product=platform",
    );
    cleanup();
    render(<DeliveryShiftVisual />);
    expect(screen.getByText(/Enterprise Teams · Domain Rigor/)).toBeInTheDocument();
    expect(screen.getByText(/Same Teams · Expanded Operational Delivery/)).toBeInTheDocument();
  });
});
