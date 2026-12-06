import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { AutonomySpectrum } from "./AutonomySpectrum";

it("shows the action boundary, required control and evidence for the selected level", () => {
  render(<AutonomySpectrum />);
  const spectrum = within(
    screen.getByRole("group", { name: "Explore the proposed control model" }),
  );
  expect(spectrum.getByRole("radio", { name: "Understand" })).toBeChecked();
  expect(screen.getByText("Read only")).toBeVisible();

  fireEvent.click(spectrum.getByRole("radio", { name: "Execute" }));
  expect(spectrum.getByRole("radio", { name: "Execute" })).toBeChecked();
  expect(screen.getByText("Only approved actions")).toBeVisible();
  expect(
    screen.getByText(/an execution receipt and verification/),
  ).toBeVisible();

  fireEvent.click(spectrum.getByRole("radio", { name: "Optimize" }));
  expect(spectrum.getByRole("radio", { name: "Optimize" })).toBeChecked();
  expect(screen.getByText("Policy changes require review")).toBeVisible();
  expect(screen.getByText(/Keep the existing authority ceiling/)).toBeVisible();
});
