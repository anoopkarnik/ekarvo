import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductCarousel } from "./ProductCarousel";
import ProductsPage, { metadata } from "@/app/landing/products/page";
import { PRODUCTS } from "./data";

vi.mock("./SpatialScene", () => ({
  SpatialScene: ({ label }: { label: string }) => <figure aria-label={label} />,
}));

let reduced = false;
let motionChange: (() => void) | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      get matches() {
        return reduced;
      },
      addEventListener: (_: string, cb: () => void) => {
        motionChange = cb;
      },
      removeEventListener: vi.fn(),
    })),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  reduced = false;
  motionChange = undefined;
});

function setup() {
  const view = render(<ProductCarousel products={PRODUCTS} />);
  const track = screen.getByRole("group", { name: "Product views" });
  Object.defineProperty(track, "clientWidth", {
    configurable: true,
    value: 600,
  });
  return {
    ...view,
    track,
    back: screen.getByRole("button", { name: "Previous product" }),
    next: screen.getByRole("button", { name: "Next product" }),
  };
}
function selected(name: string, index: number) {
  expect(screen.getByRole("button", { name })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    `${name}, ${index + 1} of 2`,
  );
}

describe("Products carousel", () => {
  it("starts on Pulse with bounded navigation and inactive links inert", () => {
    const { container, back, next } = setup();
    selected("Ekarvo Pulse", 0);
    expect(
      screen.getByRole("heading", { name: "Ekarvo Pulse", level: 2 }),
    ).toBeInTheDocument();
    expect(back).toBeDisabled();
    expect(next).toBeEnabled();
    const slides = container.querySelectorAll("[data-product-slide]");
    expect(slides[0]).not.toHaveAttribute("inert");
    expect(slides[1]).toHaveAttribute("inert");
    expect(within(slides[0] as HTMLElement).getByRole("link")).toHaveAttribute(
      "href",
      "/landing/products/operations-os",
    );
    expect(slides[1]!.querySelector("a")).toHaveAttribute("tabindex", "-1");
  });
  it("selects tabs, updates status and enforces the last boundary", () => {
    const { container, back, next } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Ekarvo Drive" }));
    selected("Ekarvo Drive", 1);
    expect(next).toBeDisabled();
    expect(back).toBeEnabled();
    expect(
      container.querySelectorAll("[data-product-slide]")[0],
    ).toHaveAttribute("inert");
    expect(
      screen.getByRole("link", { name: "Explore Ekarvo Drive" }),
    ).toHaveAttribute("href", "/landing/products/autonomous-execution");
    expect(
      screen.getByRole("link", { name: "Explore Ekarvo Drive" }),
    ).toHaveAttribute("tabindex", "0");
    act(() => vi.advanceTimersByTime(600));
    expect(
      screen.getByRole("group", { name: "Product views" }).scrollLeft,
    ).toBe(600);
  });
  it("handles arrow keys and clamps at either end without moving keyboard focus", () => {
    const { track } = setup();
    track.focus();
    fireEvent.keyDown(track, { key: "ArrowLeft" });
    selected("Ekarvo Pulse", 0);
    fireEvent.keyDown(track, { key: "ArrowRight" });
    selected("Ekarvo Drive", 1);
    fireEvent.keyDown(track, { key: "ArrowRight" });
    selected("Ekarvo Drive", 1);
    fireEvent.keyDown(track, { key: "ArrowLeft" });
    selected("Ekarvo Pulse", 0);
    expect(track).toHaveFocus();
  });
  it("replaces pending animation on rapid opposite commands and ignores stale scrollend", () => {
    const { track, back, next } = setup();
    fireEvent.click(next);
    act(() => vi.advanceTimersByTime(80));
    expect(track.scrollLeft).toBeGreaterThan(0);
    fireEvent.click(back);
    fireEvent.scroll(track);
    fireEvent(track, new Event("scrollend"));
    selected("Ekarvo Pulse", 0);
    act(() => vi.advanceTimersByTime(1000));
    expect(track.scrollLeft).toBe(0);
    selected("Ekarvo Pulse", 0);
    expect(back).toBeDisabled();
    expect(next).toBeEnabled();
    fireEvent.click(next);
    fireEvent.click(back);
    fireEvent.click(next);
    act(() => vi.advanceTimersByTime(1000));
    expect(track.scrollLeft).toBe(600);
    selected("Ekarvo Drive", 1);
    expect(next).toBeDisabled();
  });
  it.each([
    "pointer press without dragging",
    "vertical wheel without horizontal movement",
  ])("finishes the requested slide after a mid-animation %s", (input) => {
    const { track, next, back, container } = setup();
    fireEvent.click(next);
    act(() => vi.advanceTimersByTime(80));
    expect(track.scrollLeft).toBeGreaterThan(0);
    expect(track.scrollLeft).toBeLessThan(600);
    // Flush the last animation scroll before interrupting. No horizontal
    // movement/event follows the pointer press or vertical wheel.
    fireEvent.scroll(track);
    if (input === "pointer press without dragging")
      fireEvent.pointerDown(track);
    else fireEvent.wheel(track, { deltaX: 0, deltaY: 120 });
    act(() => vi.advanceTimersByTime(1000));
    expect(track.scrollLeft).toBe(600);
    selected("Ekarvo Drive", 1);
    expect(next).toBeDisabled();
    expect(back).toBeEnabled();
    expect(
      container.querySelectorAll("[data-product-slide]")[0],
    ).toHaveAttribute("inert");
    expect(
      container.querySelectorAll("[data-product-slide]")[1],
    ).not.toHaveAttribute("inert");
  });

  it("allows successive horizontal wheel movement to select a different slide after interruption", () => {
    const { track, next } = setup();
    fireEvent.click(next);
    act(() => vi.advanceTimersByTime(80));
    fireEvent.wheel(track, { deltaX: -40 });
    track.scrollLeft = 450;
    fireEvent.scroll(track);
    fireEvent.wheel(track, { deltaX: -40 });
    expect(track.scrollLeft).toBe(450);
    track.scrollLeft = 200;
    fireEvent.scroll(track);
    act(() => vi.advanceTimersByTime(1000));
    expect(track.scrollLeft).toBe(0);
    selected("Ekarvo Pulse", 0);
    expect(next).toBeEnabled();
  });

  it("uses immediate movement for reduced motion, including preference changes mid-animation", () => {
    reduced = true;
    const { track, next, back } = setup();
    fireEvent.click(next);
    expect(track.scrollLeft).toBe(600);
    reduced = false;
    fireEvent.click(back);
    act(() => vi.advanceTimersByTime(50));
    expect(track.scrollLeft).toBeGreaterThan(0);
    expect(track.scrollLeft).toBeLessThan(600);
    reduced = true;
    act(() => motionChange?.());
    expect(track.scrollLeft).toBe(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(track.scrollLeft).toBe(0);
  });
  it("selects a directly scrolled slide and retains selection after resize", () => {
    const { track, next } = setup();
    fireEvent.pointerDown(track);
    track.scrollLeft = 600;
    fireEvent.scroll(track);
    act(() => vi.advanceTimersByTime(150));
    selected("Ekarvo Drive", 1);
    expect(next).toBeDisabled();
    Object.defineProperty(track, "clientWidth", {
      configurable: true,
      value: 400,
    });
    fireEvent(window, new Event("resize"));
    expect(track.scrollLeft).toBe(400);
  });

  it("moves focus to the track when a keyboard command deactivates its link", () => {
    const { track } = setup();
    const link = screen.getByRole("link", { name: "Explore Ekarvo Pulse" });
    link.focus();
    fireEvent.keyDown(link, { key: "ArrowRight" });
    selected("Ekarvo Drive", 1);
    expect(track).toHaveFocus();
  });

  it("keeps both product links available in server-rendered content", () => {
    const markup = renderToStaticMarkup(
      <ProductCarousel products={PRODUCTS} />,
    );
    expect(markup).not.toContain("inert");
    expect(markup).not.toContain('tabindex="-1"');
    expect(markup).toContain("Explore Ekarvo Pulse");
    expect(markup).toContain("Explore Ekarvo Drive");
  });
});

describe("Products overview route", () => {
  it("places both products and the private demo action in the opening composition", () => {
    render(<ProductsPage />);
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("heading", { level: 1 })).toHaveTextContent("Scale delivery, not just headcount.");
    expect(main.getByRole("link", { name: "Explore Ekarvo Pulse" })).toHaveAttribute("href", "/landing/products/operations-os");
    expect(main.getByRole("link", { name: "Explore Ekarvo Drive" })).toHaveAttribute("href", "/landing/products/autonomous-execution");
    expect(main.getAllByRole("link", { name: "Request a private demo" })[0]).toHaveAttribute("href", "/landing/contact");
    const navigation = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(navigation.getByRole("link", { name: "Products" })).toHaveAttribute("aria-current", "page");
    expect(navigation.getByRole("link", { name: "Industries" })).toHaveAttribute("href", "/landing/industries");
    expect(metadata.alternates?.canonical).toMatch(/\/landing\/products$/);
  });

  it("connects the capacity plan to policy and the approval hold", () => {
    render(<ProductsPage />);
    const constraint = screen.getByRole("button", { name: /^See the constraint/ });
    fireEvent.keyDown(constraint, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: /^Build the plan/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: "1,120 of 1,200 requests planned" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^Verify the work/ }));
    expect(screen.getByText("Security review required")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "APIs", exact: true }));
    expect(screen.getByText("Policy service · SR-4082")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review assumptions" }));
    expect(screen.getByText("Before you approve")).toBeVisible();
  });
});
