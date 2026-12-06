import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrivateDemoForm } from "./PrivateDemoForm";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    support: {
      requestPrivateDemo: { mutationOptions: () => ({ mutationFn: send }) },
    },
  }),
}));

afterEach(() => {
  cleanup();
  send.mockReset();
});

it("keeps the request on a failed submission and confirms only a successful retry", async () => {
  send.mockRejectedValueOnce(new Error("Failed to fetch"));
  send.mockResolvedValueOnce({ accepted: true });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PrivateDemoForm interest="operations-os" />
    </QueryClientProvider>,
  );
  const submit = screen.getByRole("button", { name: "Request a private demo" });
  fireEvent.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Check the marked fields",
  );
  expect(send).not.toHaveBeenCalled();

  for (const [label, value] of [
    ["Name", "Alex Patel"],
    ["Business email", "alex@example.test"],
    ["Organization", "Example Operations"],
    ["Role", "Delivery lead"],
    ["Operational challenge", "Plan a new service commitment."],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  }
  fireEvent.click(submit);
  await screen.findByText(/Your entries are still here/);
  expect(screen.getByLabelText("Name", { exact: true })).toHaveValue(
    "Alex Patel",
  );
  const request = send.mock.calls[0]?.[0];
  expect(request).toMatchObject({
    product: "operations-os",
    criteria: "",
    requestId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });

  fireEvent.click(submit);
  const confirmation = await screen.findByRole("status");
  expect(send.mock.calls[1]?.[0]).toEqual(request);
  expect(confirmation).toHaveTextContent("We received your request");
  expect(confirmation).toHaveFocus();
});
