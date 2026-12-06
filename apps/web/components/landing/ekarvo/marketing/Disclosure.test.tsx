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
  {
    Page: Approach,
    name: "Approach",
    title: "Done is more than a status. Execution needs authority and proof.",
    eyebrow: "THE CONVENTIONAL APPROACH",
    meta: approachMetadata,
    seo: "Our approach — Ekarvo",
    description:
      "How Ekarvo replaces brittle task automation with captured expertise, reliable execution selection, human authority, and empirical verification.",
    links: [
      ["Download contract structure", "/downloads/outcome-contract.txt"],
      ["Review security & trust controls", "/landing/trust"],
    ],
    headings: [
      "Detect → Understand → Decide → Execute → Verify → Learn.",
      "Make the distinction that protects margin and auditability.",
    ],
  },
  {
    Page: Platform,
    name: "Platform",
    title:
      "Shared enterprise infrastructure built to layer cleanly over existing systems.",
    eyebrow: "01 · Enterprise Experiences",
    meta: platformMetadata,
    seo: "The platform — Ekarvo",
    description:
      "Six architectural layers connecting enterprise experiences, Pulse, Drive, shared expertise, connectivity adapters, and existing customer systems.",
    links: [
      [
        "Request architecture briefing",
        "/landing/contact?intent=architecture",
      ],
    ],
    headings: [
      "Workspace, Conversation, Voice & Embedded Assistance",
      "How Ekarvo connects without forcing a rip-and-replace program.",
    ],
  },
  {
    Page: Trust,
    name: "Trust",
    title: "Autonomy without clarity creates operational liability.",
    eyebrow: "EKARVO TRUST CENTER",
    meta: trustMetadata,
    seo: "Trust Center — Ekarvo",
    description:
      "Data protection, scoped permissions, AI governance, human oversight, outcome evidence, privacy, and operational resilience across the Ekarvo platform.",
    links: [["Review architecture controls", "/landing/contact?intent=security"]],
    headings: [
      "Data Protection",
      "Scoped Permissions",
      "AI Governance",
      "Human Oversight",
      "Outcome Evidence",
      "Privacy",
      "Resilience",
      "Graduated permission tied to operational certainty.",
      "Operational boundary questions.",
    ],
  },
  {
    Page: Company,
    name: "Company",
    title:
      "Infrastructure for enterprises transitioning to intelligent hybrid human–AI delivery.",
    eyebrow: "THE AUTONOMOUS EXECUTION COMPANY",
    meta: companyMetadata,
    seo: "Company — Ekarvo",
    description:
      "Ekarvo is The Autonomous Execution Company—building India-first operational intelligence and governed execution infrastructure for Managed Services, BPO, BPM, and GCC enterprises.",
    links: [["Explore product overview", "/landing/products"]],
    headings: [
      "Why Ekarvo exists.",
      "Two products grounded in one operational thesis.",
    ],
  },
];

describe("source editorial routes", () => {
  it.each(pages)(
    "renders $name hierarchy, destinations and active navigation",
    ({ Page, name, title, eyebrow, links, headings }) => {
      const { container } = render(<Page />);
      const main = within(screen.getByRole("main"));
      expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(main.getByRole("heading", { level: 1 })).toHaveTextContent(title);
      expect(main.getAllByText(eyebrow).length).toBeGreaterThan(0);
      for (const heading of headings)
        expect(
          main.getByRole("heading", { name: heading }),
        ).toBeInTheDocument();
      expect(container.querySelector("header")).toBeInTheDocument();
      for (const [label, href] of links)
        expect(main.getByRole("link", { name: label })).toHaveAttribute(
          "href",
          href,
        );
      expect(
        within(
          screen.getByRole("navigation", { name: "Main navigation" }),
        ).getByRole("link", { name }),
      ).toHaveAttribute("aria-current", "page");
      for (const link of main.getAllByRole("link")) {
        const href = link.getAttribute("href")!;
        expect(
          href.startsWith("#") ||
            href.startsWith("/landing/") ||
            href.startsWith("/downloads/") ||
            href.startsWith("https://"),
        ).toBe(true);
      }
    },
  );

  it.each(pages)(
    "sets $name source metadata and its mapped canonical",
    ({ name, meta, seo, description }) => {
      expect(meta.title).toBe(seo);
      expect(meta.description).toBe(description);
      expect(meta.alternates?.canonical).toMatch(
        new RegExp(`/landing/${name.toLowerCase()}$`),
      );
    },
  );

  it("retains static contract anchor and download", () => {
    const markup = renderToStaticMarkup(<Approach />);
    expect(markup).toContain('id="outcome-contract"');
    expect(markup).toContain('href="/downloads/outcome-contract.txt" download');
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
