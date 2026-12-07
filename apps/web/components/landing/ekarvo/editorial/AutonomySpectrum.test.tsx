import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AutonomySpectrum } from "./AutonomySpectrum";

afterEach(cleanup);

function controls() {
  return within(screen.getByRole("group", { name: "Select control mode" }));
}

it("previews actions and drafts without permitting submission outside Execute", () => {
  render(<AutonomySpectrum />);
  expect(controls().getByRole("radio", { name: "Understand" })).toBeChecked();
  expect(
    screen.queryByRole("button", { name: /approval|submission/ }),
  ).not.toBeInTheDocument();

  fireEvent.click(controls().getByRole("radio", { name: "Recommend" }));
  expect(
    screen.getByText("Refer the priority transfer to the operations lead."),
  ).toBeVisible();

  fireEvent.click(controls().getByRole("radio", { name: "Assist" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Prepare a review note" }),
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    /Draft for the operator/,
  );

  fireEvent.click(controls().getByRole("radio", { name: "Optimize" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Draft an evaluation change" }),
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    /Existing approval limits remain in force/,
  );
  expect(
    screen.queryByRole("button", { name: /approval|submission/ }),
  ).not.toBeInTheDocument();
});

it("requires approval above tolerance and verifies only after inspecting the receipt", () => {
  render(<AutonomySpectrum />);
  fireEvent.click(controls().getByRole("radio", { name: "Execute" }));
  expect(screen.getByText("Only approved actions")).toBeVisible();

  const approve = screen.getByRole("button", {
    name: "Record simulated approval",
  });
  expect(approve).toBeDisabled();
  expect(
    screen.queryByRole("button", { name: "Simulate submission" }),
  ).not.toBeInTheDocument();
  fireEvent.change(
    screen.getByLabelText("Why should this transfer be approved?"),
    {
      target: { value: "Confirmed revised deadline and coverage." },
    },
  );
  fireEvent.click(approve);
  expect(
    screen.getByText("Confirmed revised deadline and coverage."),
  ).toBeVisible();
  expect(screen.queryByText("Accepted and verified")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Simulate submission" }));
  expect(screen.getByText(/Q-0416 is available for review/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Verify the receipt" }));
  expect(screen.getByText("Accepted and verified")).toBeVisible();
});

it("keeps a missing receipt open and blocks another submission", () => {
  render(<AutonomySpectrum />);
  fireEvent.click(controls().getByRole("radio", { name: "Execute" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Example" }), {
    target: { value: "missing" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Simulate submission" }));
  expect(
    screen.queryByRole("button", { name: "Verify the receipt" }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Check the destination" }),
  );
  expect(screen.getByText("Open for reconciliation")).toBeVisible();
  expect(screen.getByText("Retry remains blocked")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Simulate submission" }),
  ).not.toBeInTheDocument();
});

it("holds a declined approval and keeps evidence for another request unresolved", () => {
  render(<AutonomySpectrum />);
  fireEvent.click(controls().getByRole("radio", { name: "Execute" }));
  fireEvent.click(screen.getByRole("button", { name: "Decline approval" }));
  expect(screen.getByText("Held by operations lead")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Simulate submission" }),
  ).not.toBeInTheDocument();

  fireEvent.change(screen.getByRole("combobox", { name: "Example" }), {
    target: { value: "mismatch" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Simulate submission" }));
  fireEvent.click(screen.getByRole("button", { name: "Verify the receipt" }));
  expect(screen.getByText("Open for reconciliation")).toBeVisible();
  expect(screen.queryByText("Accepted and verified")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Simulate submission" }),
  ).not.toBeInTheDocument();
});
