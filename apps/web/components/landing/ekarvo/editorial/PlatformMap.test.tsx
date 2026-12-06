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

it("illuminates relevant platform components across Operations, Execution and Governance modes", () => {
  render(<PlatformMap />);
  const map = screen.getByRole("figure", {
    name: "Ekarvo three-region platform work surface",
  });
  const operations = within(map).getByRole("button", { name: "Operations" });
  const execution = within(map).getByRole("button", { name: "Execution" });
  const governance = within(map).getByRole("button", { name: "Governance" });

  expect(operations).toHaveAttribute("aria-pressed", "true");
  expect(map.querySelectorAll('[data-highlight="true"]')).toHaveLength(6);

  fireEvent.click(execution);
  expect(execution).toHaveAttribute("aria-pressed", "true");
  expect(map.querySelectorAll('[data-highlight="true"]')).toHaveLength(11);

  fireEvent.click(governance);
  expect(governance).toHaveAttribute("aria-pressed", "true");
  expect(map.querySelector('[aria-live="polite"]')).toHaveTextContent(
    "Explicit business policy",
  );
});
