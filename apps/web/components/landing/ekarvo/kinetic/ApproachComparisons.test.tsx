import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ApproachSystemFlowComparison } from "./ApproachComparisons";

afterEach(cleanup);

it("keeps reviewer capacity independent from invoice release and rule eligibility", () => {
  render(<ApproachSystemFlowComparison />);
  const reviewTime = screen.getByRole("slider", { name: "Reviewer time" });

  expect(screen.getByText("2 invoices on hold")).toBeVisible();
  fireEvent.change(reviewTime, { target: { value: "0" } });
  expect(screen.getByText("20 invoices on hold")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Redesign the handoff" }));
  expect(screen.getByText("8 invoices on hold")).toBeVisible();
  expect(screen.getByText("12 by rule")).toBeVisible();
  expect(screen.getByText("0 by reviewer")).toBeVisible();

  fireEvent.change(reviewTime, { target: { value: "120" } });
  expect(screen.getByText("No unresolved invoices")).toBeVisible();
  expect(screen.getByText("8 by reviewer")).toBeVisible();
});
