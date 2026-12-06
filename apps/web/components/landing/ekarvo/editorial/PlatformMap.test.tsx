import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PlatformMap } from "./PlatformMap";

afterEach(cleanup);

it("draws one highlighted node per layer for the selected audience", () => {
  render(<PlatformMap />);
  const map = screen.getByRole("figure", {
    name: "Ekarvo target architecture",
  });
  const business = within(map).getByRole("button", { name: "Business" });
  const technology = within(map).getByRole("button", { name: "Technology" });
  const governance = within(map).getByRole("button", { name: "Governance" });
  const highlighted = () =>
    Array.from(map.querySelectorAll('[data-highlight="true"]')).map(
      (node) => node.firstChild?.textContent,
    );

  expect(business).toHaveAttribute("aria-pressed", "true");
  expect(highlighted()).toEqual([
    "Workspace",
    "Pulse",
    "Work and service commitments",
    "Operational context",
    "Documents and external tools",
    "People and teams",
  ]);

  fireEvent.click(technology);
  expect(technology).toHaveAttribute("aria-pressed", "true");
  expect(business).toHaveAttribute("aria-pressed", "false");
  expect(highlighted()).toEqual([
    "Embedded assistance",
    "Drive",
    "Capacity and expertise",
    "Execution optimization",
    "APIs and application interaction",
    "Existing systems",
  ]);

  fireEvent.click(governance);
  expect(governance).toHaveAttribute("aria-pressed", "true");
  expect(technology).toHaveAttribute("aria-pressed", "false");
  expect(highlighted()).toEqual([
    "Conversational interface",
    "Drive",
    "Commercial terms",
    "Governance and assurance",
    "Communication",
    "People and teams",
  ]);
  expect(map.querySelector('[aria-live="polite"]')).toHaveTextContent(
    "scope, authority and evidence",
  );
});
