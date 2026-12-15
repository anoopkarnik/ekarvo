import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "@workspace/i18n/messages";

const state = vi.hoisted(() => ({
  launchUnits: 150,
  launchUnitsAtSave: 50,
  arrivals: 100,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/pulse",
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useMutation: () => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
    error: null,
  }),
  useQuery: (options: { queryKey?: unknown[] }) => {
    const key = options.queryKey?.[0];
    if (key === "planningCapacity") {
      return {
        isPending: false,
        error: null,
        data: {
          role: "OPS_MANAGER",
          preferredQueueId: "q-1",
          queues: [
            {
              id: "q-1",
              name: "Denial follow-up",
              externalId: "q1",
              archetype: "Denials",
              referenceBacklog: 0,
              launchUnits: state.launchUnits,
              defaults: {
                arrivals: 200,
                openingBacklog: 0,
                rework: 0,
                unitsPerHour: 10,
                grossHours: 40,
                leaveHours: 0,
                supportHours: 0,
              },
            },
          ],
          plans: [
            {
              id: "plan-1",
              queueId: "q-1",
              week: "2026-11-09",
              version: 1,
              status: "DRAFT",
              arrivals: state.arrivals,
              openingBacklog: 0,
              rework: 0,
              unitsPerHour: 10,
              grossHours: 40,
              leaveHours: 0,
              supportHours: 0,
              launchUnitsAtSave: state.launchUnitsAtSave,
              source: "Ops plan",
              reviews: [],
            },
          ],
          fixtures: [],
        },
      };
    }
    return { data: undefined, isPending: false, error: null };
  },
}));

vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    pulse: {
      pathKey: () => ["pulse"],
      planning: {
        pathKey: () => ["planning"],
        capacity: {
          queryOptions: (input: unknown) => ({
            queryKey: ["planningCapacity", input],
          }),
        },
        saveCapacity: { mutationOptions: () => ({}) },
        publishCapacity: { mutationOptions: () => ({}) },
        reviewCapacity: { mutationOptions: () => ({}) },
      },
      frontline: {
        change: { mutationOptions: () => ({}) },
        board: { queryOptions: (input: unknown) => ({ queryKey: ["board", input] }) },
      },
    },
  }),
}));

vi.mock("./FrontlineQueues", () => ({
  useOperationsModel: () => null,
}));
vi.mock("./FrontlineTeam", () => ({
  CoverageDecision: () => <div data-testid="coverage-decision" />,
}));
vi.mock("./FrontlineDay", () => ({
  RecoveryReceipts: () => <div data-testid="recovery-receipts" />,
}));
vi.mock("./CapacityAddons", () => ({
  CapacityAddons: () => <div data-testid="capacity-addons" />,
  StaffingReference: () => null,
  podReferenceFor: () => undefined,
}));

import PlanningCapacity from "./PlanningCapacity";

describe("PlanningCapacity launchUnits and intake-basis integration (26269c0)", () => {
  it("applies queue.launchUnits delta to estimateInputs, shows basis notice, and blocks arrivals below signed intake", () => {
    const messages = getMessages("en");
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <PlanningCapacity
          organizationId="org-1"
          accountId="acc-1"
          operatingDate="2026-11-09"
          from="2026-11-09"
          through="2026-11-15"
          page="capacity-planning"
        />
      </NextIntlClientProvider>,
    );

    // 100 arrivals at save + (150 current launchUnits - 50 at save) = 200 demand units.
    expect(
      screen.getAllByText(messages.pulsePlanning.forecastPlanningBasis).length,
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("200").length).toBeGreaterThanOrEqual(1);

    // EditCapacity blocks saving when arrivals (100) < signed intake (150).
    const submit = screen.getByRole("button", {
      name: messages.pulsePlanning.sendRevisedPlan,
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toContain("150");
    expect(container).toBeTruthy();

    // Raising arrivals >= signed intake clears the error alert and enables submit.
    const arrivalsInput = screen.getAllByLabelText(
      messages.pulsePlanning.arrivals,
    )[0] as HTMLInputElement;
    fireEvent.change(arrivalsInput, { target: { value: "200" } });
    expect(submit.disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
