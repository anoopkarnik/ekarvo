import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DecisionProof } from "./DecisionProof";
import PulsePage, { metadata } from "@/app/landing/products/operations-os/page";
vi.mock("next/navigation", () => ({
  usePathname: () => "/landing/products/operations-os",
}));
afterEach(cleanup);

describe("Pulse product flow", () => {
  it("keeps its initial explanation visible in server HTML before JavaScript", () => {
    const html = renderToStaticMarkup(<DecisionProof />);
    expect(html).toContain("A commitment starts to drift.");
    expect(html).toContain("opacity:1");
    expect(html).not.toContain("opacity:0");
  });
  it("wires authority, exception recovery, evidence and learning to the pure model", () => {
    render(<DecisionProof />);
    fireEvent.click(screen.getByRole("button", { name: "Execute" }));
    expect(
      screen.getByRole("button", { name: /Run example action/ }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Simulate" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Reassign eligible capacity/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Authorize" }));
    fireEvent.click(screen.getByRole("button", { name: /Approve this scope/ }));
    fireEvent.click(screen.getByRole("button", { name: "Execute" }));
    fireEvent.click(screen.getByRole("button", { name: /Raise an exception/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Paused.");
    screen.getByRole("button", { name: /Return for approval/ }).focus();
    fireEvent.click(
      screen.getByRole("button", { name: /Return for approval/ }),
    );
    expect(
      screen.getByRole("button", { name: /Approve this scope/ }),
    ).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: /Approve this scope/ }));
    fireEvent.click(screen.getByRole("button", { name: "Execute" }));
    fireEvent.click(screen.getByRole("button", { name: /Run example action/ }));
    fireEvent.click(screen.getByRole("button", { name: "Verify" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Check example evidence/ }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "learning remains open",
    );
    fireEvent.click(screen.getByRole("button", { name: "Learn" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Capture the learning/ }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Example loop complete",
    );
    fireEvent.click(screen.getByRole("button", { name: /Start again/ }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Compare two possible responses.",
    );
  });
  it("renders the public Pulse exhibit and independently compares three decisions", () => {
    render(<PulsePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Run the operation with the whole picture.",
    );
    expect(
      screen.getByRole("navigation", { name: "Main navigation" }),
    ).toBeVisible();
    expect(screen.getByRole("contentinfo")).toBeVisible();
    expect(
      screen.getByRole("img", { name: /Demand versus qualified capacity/ }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Explore capabilities" }),
    ).toHaveAttribute("href", "#capabilities-carousel");
    expect(
      screen
        .getAllByRole("link", { name: "Request a private demo" })
        .some(
          (link) =>
            link.getAttribute("href") ===
            "/landing/contact?product=operations-os",
        ),
    ).toBe(true);
    for (const tab of [
      "Plan",
      "Deliver",
      "Perform",
      "Assure",
      "Develop",
      "Economics",
      "Transform",
    ]) {
      expect(screen.getByRole("tab", { name: tab })).toBeVisible();
    }
    expect(screen.getByText("80 units uncovered")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Phase the start" }));
    expect(screen.getByText("All 960 units covered")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Use six hours of overtime" }),
    );
    expect(screen.getByText("60 units still uncovered")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Test a hybrid plan" }));
    expect(screen.getByText("₹42,000 modeled contribution")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Phase the start" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(metadata.title).toMatch(/^Ekarvo Pulse/);
    expect(metadata.alternates?.canonical).toContain(
      "/landing/products/operations-os",
    );
  });
});
