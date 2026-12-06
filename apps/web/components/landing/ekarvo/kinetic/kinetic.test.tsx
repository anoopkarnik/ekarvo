import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConnectedHeroScene } from "./ConnectedHeroScene";
import { ProductExhibition } from "./ProductExhibition";
import { ExpertiseAssembly } from "./ExpertiseAssembly";
import { ExecutionFabric } from "./ExecutionFabric";
import { MultimodalWorkspace } from "./MultimodalWorkspace";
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

  it("supports question chips, voice playback toggle and proposal staging", () => {
    render(<MultimodalWorkspace />);
    expect(screen.getByText(/Can we accept additional work next week\?/i)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "What is affecting contribution?" }));
    expect(screen.getByText(/Lowering operating cost from 75 to 65 units/i)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Compare terms" }));
    expect(screen.getByRole("button", { name: "Staged for approval" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Play guided voice example" }));
    expect(screen.getByRole("button", { name: "Stop example speech playback" })).toBeVisible();
  });

  it("updates projected shift capacity on the 18-item horizontal operating timeline", () => {
    render(<OutcomeFeedback forcedReducedMotion />);
    expect(screen.getAllByText(/512 u/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Updated operating plan" }));
    expect(screen.getAllByText(/476 u/).length).toBeGreaterThan(0);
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

  it("renders domain explorer and panoramic shift illustration", () => {
    render(<IndustryLandscape />);
    fireEvent.click(screen.getByRole("tab", { name: "Finance and accounting" }));
    expect(screen.getByText(/Three-Way Match Ledger/)).toBeVisible();
    cleanup();
    render(<DeliveryShiftVisual />);
    expect(screen.getByText(/Enterprise Teams · Domain Rigor/)).toBeInTheDocument();
    expect(screen.getByText(/Same Teams · Expanded Operational Delivery/)).toBeInTheDocument();
  });
});
