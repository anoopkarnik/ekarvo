import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pulseMessages from "../../../../packages/i18n/src/messages/en/pulse.json";
import { OperatingModelConfiguration } from "./OperatingModelConfiguration";

const api = vi.hoisted(() => ({
  read: vi.fn(),
  savePolicy: vi.fn(),
  registerBatch: vi.fn(),
  previewCapacity: vi.fn(),
  validateCapacity: vi.fn(),
}));

vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    pulse: {
      pathKey: () => ["pulse"],
      operatingModel: {
        read: {
          queryOptions: (input: unknown) => ({
            queryKey: ["pulse", "operatingModel", input],
            queryFn: () => api.read(input),
          }),
        },
        savePolicy: {
          mutationOptions: (options: object) => ({
            ...options,
            mutationFn: (input: unknown) => api.savePolicy(input),
          }),
        },
        previewCapacity: {
          queryOptions: (input: unknown) => ({
            queryKey: ["pulse", "previewCapacity", input],
            queryFn: () => api.previewCapacity(input),
          }),
        },
        validateCapacity: {
          queryOptions: (input: unknown) => ({
            queryKey: ["pulse", "validateCapacity", input],
            queryFn: () => api.validateCapacity(input),
          }),
        },
        registerBatch: {
          mutationOptions: (options: object) => ({
            ...options,
            mutationFn: (input: unknown) => api.registerBatch(input),
          }),
        },
      },
    },
  }),
}));

const queue = {
  id: "queue-a",
  name: "Queue A",
  archetype: "Intake",
  teams: [
    { id: "team-a", name: "Pod A" },
    { id: "team-b", name: "Pod B" },
  ],
};
const response = {
  queues: [queue],
  selectedQueueId: queue.id,
  policy: { kind: "relative", amount: 7, unit: "days", clock: "elapsed" },
  source: "archetype",
  version: "revision-1",
  effectiveAt: "2026-07-01T00:00:00.000Z",
  timezone: "Asia/Kolkata",
  canConfigure: true,
  configurationScopes: ["queue", "archetype", "account"],
  canRegister: true,
  history: [],
  batches: [],
};

function show(view: "policy" | "inflow", onQueueChange = () => {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider
        locale="en"
        messages={{ pulse: pulseMessages }}
        timeZone="UTC"
      >
        <OperatingModelConfiguration
          organizationId="workspace-a"
          accountId="account-a"
          view={view}
          onQueueChange={onQueueChange}
          onViewChange={() => {}}
        />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.read.mockReset().mockResolvedValue(response);
  api.savePolicy.mockReset().mockResolvedValue({});
  api.registerBatch.mockReset().mockResolvedValue({});
  api.previewCapacity.mockReset().mockResolvedValue({
    token: "preview-token",
    result: {
      deadlineBuckets: [
        {
          dueAt: "2026-07-03T00:00:00.000Z",
          workUnit: "claim",
          dueUnits: 50,
          projectedOnTimeUnits: 30,
          unitsAtRisk: 20,
        },
      ],
      workerTime: [],
      issues: [],
    },
    coverage: { publishedAssignments: 4, unavailableIntervals: 2 },
    scope: "registered-batches",
  });
  api.validateCapacity.mockReset().mockResolvedValue({ fresh: false });
});

afterEach(cleanup);

describe("Operating model configuration", () => {
  it("withholds the old policy form while a different queue is loading", async () => {
    api.read.mockResolvedValue({
      ...response,
      queues: [queue, { ...queue, id: "queue-b", name: "Queue B" }],
    });
    const pending = new Promise<void>(() => {});
    const changeQueue = vi.fn(() => pending);
    show("policy", changeQueue);
    await screen.findByRole("button", { name: "Review policy change" });
    fireEvent.change(screen.getByRole("combobox", { name: "Work queue" }), {
      target: { value: "queue-b" },
    });
    await waitFor(() => expect(changeQueue).toHaveBeenCalledWith("queue-b"));
    expect(
      screen.queryByRole("button", { name: "Review policy change" }),
    ).toBeNull();
    expect(screen.getByText("Loading the operating model…")).toBeVisible();
  });

  it("shows inherited policy provenance and submits a dated queue default", async () => {
    show("policy");
    expect(await screen.findByText("Inherited from archetype")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Turnaround duration"), {
      target: { value: "5" },
    });
    fireEvent.change(
      screen.getByLabelText("Effective time in UTC (blank for now)"),
      { target: { value: "2030-07-02T09:00" } },
    );
    fireEvent.change(screen.getByLabelText("Reason for change"), {
      target: { value: "Revised target" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Review policy change" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Publish policy" }));
    await waitFor(() =>
      expect(api.savePolicy).toHaveBeenCalledWith({
        organizationId: "workspace-a",
        accountId: "account-a",
        queueId: queue.id,
        scope: "queue",
        effectiveAt: "2030-07-02T09:00:00.000Z",
        reason: "Revised target",
        policy: { kind: "relative", amount: 5, unit: "days", clock: "elapsed" },
      }),
    );
    await waitFor(() => expect(api.read).toHaveBeenCalledTimes(2));
  });

  it("registers an actual batch with a four-day override and its delivery team", async () => {
    show("inflow");
    await screen.findByRole("button", { name: "Register batch" });
    fireEvent.change(screen.getByLabelText("Batch reference"), {
      target: { value: "Friday arrivals" },
    });
    fireEvent.change(screen.getByLabelText("Units received"), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText("Delivery team"), {
      target: { value: "team-b" },
    });
    fireEvent.change(screen.getByLabelText("Service commitment"), {
      target: { value: "relative" },
    });
    fireEvent.change(screen.getByLabelText("Turnaround duration"), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText("Intake reason or source"), {
      target: { value: "Client cutover" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Register batch" }));
    await waitFor(() =>
      expect(api.registerBatch).toHaveBeenCalledWith({
        organizationId: "workspace-a",
        accountId: "account-a",
        queueId: queue.id,
        teamId: "team-b",
        subject: "Friday arrivals",
        units: 500,
        priority: 50,
        requestId: expect.any(String),
        reason: "Client cutover",
        policy: { kind: "relative", amount: 4, unit: "days", clock: "elapsed" },
      }),
    );
  });

  it("shows deadline-free and unresolved demand separately and hides unauthorized forms", async () => {
    api.read.mockResolvedValue({
      ...response,
      canConfigure: false,
      canRegister: false,
      batches: [
        {
          id: "1",
          subject: "First batch",
          arrivedAt: "2026-07-01T00:00:00.000Z",
          units: 20,
          remainingUnits: 15,
          deadline: { kind: "none" },
          policyVersion: null,
          priority: 50,
        },
        {
          id: "2",
          subject: "Second batch",
          arrivedAt: "2026-07-01T00:00:00.000Z",
          units: 60,
          remainingUnits: 40,
          deadline: { kind: "unresolved", reason: "Missing recorded arrival" },
          policyVersion: null,
          priority: 100,
        },
      ],
    });
    show("inflow");
    expect(await screen.findByText("First batch")).toBeVisible();
    expect(screen.getAllByText("No deadline")).toHaveLength(2);
    expect(screen.getAllByText("Deadline unresolved")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Register batch" })).toBeNull();
  });
});

it("calculates a dated capacity preview and prompts to recalculate when inputs change", async () => {
  show("inflow");
  await screen.findByRole("button", { name: "Calculate capacity" });
  fireEvent.change(screen.getByLabelText("Window start in UTC"), {
    target: { value: "2026-07-01T00:00" },
  });
  fireEvent.change(screen.getByLabelText("Window end in UTC"), {
    target: { value: "2026-07-05T00:00" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Calculate capacity" }));
  expect(
    await screen.findByRole("columnheader", { name: "Units at risk" }),
  ).toBeVisible();
  expect(screen.getByText("claim")).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Check preview freshness" }),
  );
  expect(
    await screen.findByText("Inputs changed. Calculate a new preview."),
  ).toBeVisible();
  expect(api.validateCapacity).toHaveBeenCalledWith({
    organizationId: "workspace-a",
    accountId: "account-a",
    queueId: "queue-a",
    from: "2026-07-01T00:00:00.000Z",
    through: "2026-07-05T00:00:00.000Z",
    token: "preview-token",
  });
});

it("distinguishes missing shift standards from explicit zero minutes", async () => {
  api.read.mockResolvedValue({
    ...response,
    serviceCalendar: { calendar: { weeklyWindows: [], timezone: "UTC" } },
  });
  show("policy");
  expect((await screen.findByText("Protected QA / shift")).nextElementSibling)
    .toHaveTextContent("Unavailable");
  expect(screen.getByText("Work unit").nextElementSibling)
    .toHaveTextContent("Unavailable");
  expect(screen.queryByText(/480 min/)).toBeNull();
  cleanup();
  api.read.mockResolvedValue({
    ...response,
    productivityStandard: { protectedQaMinutesPerShift: 0 },
  });
  show("policy");
  expect((await screen.findByText("Protected QA / shift")).nextElementSibling)
    .toHaveTextContent("0 min");
});
