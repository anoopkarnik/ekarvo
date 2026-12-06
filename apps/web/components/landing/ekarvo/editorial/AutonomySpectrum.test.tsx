import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AutonomySpectrum } from "./AutonomySpectrum";

afterEach(cleanup);

it("shows the action boundary across Read, Recommend and Execute modes", () => {
  render(<AutonomySpectrum />);
  const control = within(
    screen.getByRole("group", { name: "Select control mode" }),
  );
  expect(control.getByRole("radio", { name: "Read" })).toBeChecked();
  expect(screen.getByText("Execution unavailable in Read mode")).toBeVisible();

  fireEvent.click(control.getByRole("radio", { name: "Recommend" }));
  expect(control.getByRole("radio", { name: "Recommend" })).toBeChecked();
  expect(screen.getByText("Recommendation staged — awaiting human choice")).toBeVisible();

  fireEvent.click(control.getByRole("radio", { name: "Execute" }));
  expect(control.getByRole("radio", { name: "Execute" })).toBeChecked();
  expect(screen.getByText("Only approved actions")).toBeVisible();
  expect(
    screen.getByText(/Restricted actions halt at the teal boundary/),
  ).toBeVisible();
});
