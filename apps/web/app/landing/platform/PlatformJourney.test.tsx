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

  fireEvent.click(
    screen.getByRole("button", { name: /INV-5182.*Freight above tolerance/ }),
  );
  const pdf = within(screen.getByRole("tabpanel", { name: "Read" }));
  expect(pdf.getByText("₹3,990")).toBeInTheDocument();
  expect(screen.getByText("₹1,46,490")).toBeInTheDocument();

  const voice = openStep("Listen");
  fireEvent.click(voice.getByRole("checkbox", { name: /speaker opts in/i }));
  const transcript = voice.getByRole("blockquote");
  expect(transcript).toHaveTextContent("₹3,990");
  expect(voice.getByText(/original transcript retained/i)).toBeInTheDocument();

  const check = openStep("Check");
  expect(check.getByText("2.0%")).toBeInTheDocument();
  expect(check.getByText("2.8%")).toBeInTheDocument();
  fireEvent.click(check.getByRole("button", { name: "API response" }));
  expect(check.getByText(/"purchase_order": "PO-2181"/)).toBeInTheDocument();
});

it("requires approval and a matching receipt and clears evidence when the decision changes", () => {
  render(<PlatformJourney />);

  const evidence = openStep("Verify");
  expect(
    evidence.queryByRole("button", { name: /check example receipt/i }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    evidence.getByRole("button", { name: /open controller review/i }),
  );

  const review = within(screen.getByRole("tabpanel", { name: "Review" }));
  expect(review.getByText("₹1,140")).toBeInTheDocument();
  fireEvent.click(review.getByRole("button", { name: "Approve variance" }));
  expect(review.getByText(/receipt pending/i)).toBeInTheDocument();

  const approved = openStep("Verify");
  fireEvent.click(
    approved.getByRole("button", { name: /check example receipt/i }),
  );
  expect(approved.getByText("AP-0742")).toBeInTheDocument();
  expect(
    approved.getByText(/INV-5182 · ₹1,46,490 matches/),
  ).toBeInTheDocument();

  fireEvent.click(
    openStep("Review").getByRole("button", { name: "Return for correction" }),
  );
  const returned = openStep("Verify");
  expect(returned.queryByText("AP-0742")).not.toBeInTheDocument();
  expect(
    returned.queryByRole("button", { name: /check example receipt/i }),
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Restart walkthrough" }));
  expect(screen.getByRole("tab", { name: "Ask" })).toHaveFocus();
  expect(
    openStep("Review").getByText(/held until a controller decides/i),
  ).toBeInTheDocument();
});

it("supports keyboard navigation across the walkthrough", () => {
  render(<PlatformJourney />);

  fireEvent.keyDown(screen.getByRole("tab", { name: "Ask" }), {
    key: "ArrowRight",
  });
  const read = screen.getByRole("tab", { name: "Read" });
  expect(read).toHaveFocus();
  expect(read).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(read, { key: "End" });
  expect(screen.getByRole("tab", { name: "Verify" })).toHaveFocus();
});
