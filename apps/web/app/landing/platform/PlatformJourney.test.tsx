import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PlatformJourney } from "./PlatformJourney";

afterEach(cleanup);

function openStep(name: string) {
  fireEvent.click(screen.getByRole("tab", { name }));
  return within(screen.getByRole("tabpanel", { name }));
}

it("retains source context across documents, voice settings and scoped access", () => {
  render(<PlatformJourney />);

  const voice = openStep("Voice AI");
  fireEvent.click(voice.getByRole("checkbox", { name: /speaker opts in/i }));
  expect(voice.getByRole("blockquote")).toHaveTextContent("before five");
  expect(voice.getByRole("status")).toHaveTextContent(
    /original transcript retained/i,
  );

  const pdf = openStep("Documents");
  expect(pdf.getByText("SR-2058")).toBeInTheDocument();
  expect(pdf.getByText("17:00")).toBeInTheDocument();

  const coverage = openStep("Applications");
  expect(coverage.getByText("Through 18:00")).toBeInTheDocument();
  fireEvent.click(coverage.getByRole("button", { name: "API response" }));
  expect(coverage.getByText(/"coverage_ends": "18:00"/)).toBeInTheDocument();
  expect(openStep("Voice AI").getByRole("checkbox")).toBeChecked();
});

it("requires approval, execution and a matching acknowledgment in order", () => {
  render(<PlatformJourney />);

  const evidence = openStep("Outcome verification");
  expect(
    evidence.queryByRole("button", { name: /verify the acknowledgment/i }),
  ).not.toBeInTheDocument();
  fireEvent.click(evidence.getByRole("button", { name: "Open execution" }));
  const execution = within(
    screen.getByRole("tabpanel", { name: "Governed execution" }),
  );
  expect(
    execution.queryByRole("button", { name: "Simulate transfer" }),
  ).not.toBeInTheDocument();
  fireEvent.click(execution.getByRole("button", { name: "Open approval" }));
  const review = within(
    screen.getByRole("tabpanel", { name: "Employee assistance" }),
  );
  fireEvent.click(review.getByRole("button", { name: "Return to sender" }));
  expect(review.getByRole("status")).toHaveTextContent(
    "Transfer remains blocked.",
  );
  fireEvent.click(review.getByRole("button", { name: "Approve transfer" }));
  expect(review.getByRole("status")).toHaveTextContent("Transfer approved.");

  const approved = openStep("Governed execution");
  fireEvent.click(approved.getByRole("button", { name: "Simulate transfer" }));
  const submitted = openStep("Outcome verification");
  expect(submitted.getByText("Q-0416")).toBeInTheDocument();
  fireEvent.click(
    submitted.getByRole("button", { name: "Verify the acknowledgment" }),
  );
  expect(submitted.getByRole("status")).toHaveTextContent("Transfer verified.");

  fireEvent.click(screen.getByRole("button", { name: "Restart walkthrough" }));
  expect(screen.getByRole("tab", { name: "Voice AI" })).toHaveFocus();
  expect(openStep("Employee assistance").getByRole("status")).toHaveTextContent(
    /awaiting operations lead approval/i,
  );
});

it("supports keyboard navigation across the walkthrough", () => {
  render(<PlatformJourney />);
  fireEvent.keyDown(screen.getByRole("tab", { name: "Voice AI" }), {
    key: "ArrowRight",
  });
  const documents = screen.getByRole("tab", { name: "Documents" });
  expect(documents).toHaveFocus();
  expect(documents).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(documents, { key: "End" });
  expect(
    screen.getByRole("tab", { name: "Outcome verification" }),
  ).toHaveFocus();
});
