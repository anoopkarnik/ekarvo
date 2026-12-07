import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ApproachSystemFlowComparison } from "./ApproachComparisons";

afterEach(cleanup);

it("keeps reviewer capacity independent from invoice release and rule eligibility", () => {
  render(<ApproachSystemFlowComparison />);
  const reviewTime = screen.getByRole("slider", { name: "Reviewer time" });

  expect(screen.getByText("2 requests on hold")).toBeVisible();
  fireEvent.change(reviewTime, { target: { value: "0" } });
  expect(screen.getByText("20 requests on hold")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Redesign the handoff" }));
  expect(screen.getByText("8 requests on hold")).toBeVisible();
  expect(screen.getByText("12 by rule")).toBeVisible();
  expect(screen.getByText("0 by reviewer")).toBeVisible();

  fireEvent.change(reviewTime, { target: { value: "120" } });
  expect(screen.getByText("No unresolved requests")).toBeVisible();
  expect(screen.getByText("8 by reviewer")).toBeVisible();
});

it("keeps the batch unarrived until release and uses elapsed review time", () => {
  render(<ApproachSystemFlowComparison />);
  const clock = screen.getByRole("slider", { name: "Clock" });
  fireEvent.change(clock, { target: { value: "540" } });
  expect(
    screen.getByText("Awaiting intake", { selector: "small" }),
  ).toBeVisible();

  fireEvent.change(clock, { target: { value: "645" } });
  expect(screen.getByText("20 requests on hold")).toBeVisible();
  expect(screen.getByText("0 by reviewer")).toBeVisible();

  fireEvent.change(clock, { target: { value: "675" } });
  expect(screen.getByText("19 requests on hold")).toBeVisible();
  expect(screen.getByText("1 by reviewer")).toBeVisible();
});
