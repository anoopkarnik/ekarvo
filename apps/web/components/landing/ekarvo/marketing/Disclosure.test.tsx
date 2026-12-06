import React from "react";
import { readFileSync } from "node:fs";
import { URL as NodeURL } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Disclosure } from "./Disclosure";
import Approach, {
  metadata as approachMetadata,
} from "@/app/landing/approach/page";
import Platform, {
  metadata as platformMetadata,
} from "@/app/landing/platform/page";
import Trust, { metadata as trustMetadata } from "@/app/landing/trust/page";
import Company, {
  metadata as companyMetadata,
} from "@/app/landing/company/page";

vi.mock("next/navigation", () => ({ usePathname: () => "/landing" }));
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const pages = [
  [Approach, "Approach", "More automation does not necessarily create a better operation.", approachMetadata],
  [Platform, "Platform", "Intelligence that works with your enterprise.", platformMetadata],
  [Trust, "Trust", "Intelligence with enterprise control.", trustMetadata],
  [Company, "Company", "India built a global delivery economy. Its next chapter is intelligent delivery.", companyMetadata],
] as const;

describe("editorial routes", () => {
  it.each(pages)("renders the %s route with a clear heading and active navigation", (Page, name, title, meta) => {
    render(<Page />);
    const main = within(screen.getByRole("main"));
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("heading", { level: 1 })).toHaveTextContent(title);
    expect(
      main
        .getAllByRole("link", {
          name: /Request a private demo|Discuss your operation|Discuss your delivery environment/,
        })
        .at(-1),
    ).toHaveAttribute("href", "/landing/contact");
    expect(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    expect(meta.alternates?.canonical).toMatch(new RegExp(`/landing/${name.toLowerCase()}$`));
  });

  it("changes contribution under fixed revenue with the same operating cost", () => {
    render(<Approach />);
    expect(screen.getByText("−40%", { exact: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fixed revenue" }));
    expect(screen.getByText("+40%", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("100 revenue · 65 cost · 35 contribution")).toBeInTheDocument();
  });

  it("retains the direct link to the outcome contract", () => {
    const markup = renderToStaticMarkup(<Approach />);
    expect(markup).toContain('id="outcome-contract"');
    expect(markup).toContain('href="/downloads/outcome-contract.txt"');
  });
});

describe("native disclosure", () => {
  it("reflects pointer changes in aria-expanded", async () => {
    const { container } = render(
      <Disclosure question="What establishes completion?">
        <p>Evidence against agreed criteria.</p>
      </Disclosure>,
    );
    const summary = screen
      .getByText("What establishes completion?")
      .closest("summary")!;
    const details = container.querySelector("details")!;
    expect(summary).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(summary);
    await waitFor(() =>
      expect(summary).toHaveAttribute("aria-expanded", "true"),
    );
    expect(details.open).toBe(true);
    fireEvent.click(summary);
    await waitFor(() =>
      expect(summary).toHaveAttribute("aria-expanded", "false"),
    );
  });

  it.each(["Enter", " "])(
    "opens and closes from the keyboard with %s",
    (key) => {
      const { container } = render(
        <Disclosure question="Keyboard question">
          <p>Readable answer</p>
        </Disclosure>,
      );
      const summary = container.querySelector("summary")!;
      summary.focus();
      fireEvent.keyDown(summary, { key });
      expect(container.querySelector("details")).toHaveAttribute("open");
      expect(summary).toHaveAttribute("aria-expanded", "true");
      fireEvent.keyDown(summary, { key });
      expect(container.querySelector("details")).not.toHaveAttribute("open");
      expect(summary).toHaveFocus();
    },
  );

  it("renders its native control and complete answer without JavaScript", () => {
    const markup = renderToStaticMarkup(
      <Disclosure question="Static question">
        <p>Static answer remains in the document.</p>
      </Disclosure>,
    );
    expect(markup).toContain("<details");
    expect(markup).toContain("<summary");
    // Native semantics must stay authoritative when hydration never runs.
    expect(markup).not.toContain("aria-expanded");
    expect(markup).toContain("Static answer remains in the document.");
  });

  it("opens and focuses a direct disclosure hash, including later hash changes", () => {
    window.history.replaceState(null, "", "/landing/trust#missing-evidence");
    const { container } = render(
      <Disclosure id="missing-evidence" question="Missing evidence">
        <p>Recovery step</p>
      </Disclosure>,
    );
    expect(container.querySelector("details")).toHaveAttribute("open");
    expect(container.querySelector("summary")).toHaveFocus();
    cleanup();
    window.history.replaceState(null, "", "/landing/trust");
    const next = render(
      <Disclosure id="missing-evidence" question="Missing evidence">
        <p>Recovery step</p>
      </Disclosure>,
    );
    window.history.replaceState(null, "", "/landing/trust#missing-evidence");
    fireEvent(window, new Event("hashchange"));
    expect(next.container.querySelector("details")).toHaveAttribute("open");
    expect(next.container.querySelector("summary")).toHaveFocus();
  });

  it("keeps its summary at least 44px tall with the scoped stylesheet", () => {
    const style = document.createElement("style");
    style.textContent = readFileSync(
      new NodeURL("../../../../app/landing/marketing.css", import.meta.url),
      "utf8",
    );
    document.head.appendChild(style);
    try {
      const { container } = render(
        <div className="ek-site marketing-site">
          <Disclosure question="Sized question">
            <p>Answer</p>
          </Disclosure>
        </div>,
      );
      expect(
        Number.parseFloat(
          getComputedStyle(container.querySelector("summary")!).minHeight,
        ),
      ).toBeGreaterThanOrEqual(44);
    } finally {
      style.remove();
    }
  });
});
