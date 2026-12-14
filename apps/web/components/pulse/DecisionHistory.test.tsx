import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "@workspace/i18n/messages";

const state = vi.hoisted(() => ({
  leadership: false,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: { queryKey?: string[] }) => {
    if (options.queryKey?.[0] === "decisionLog") {
      return {
        data: {
          leadership: state.leadership,
          receipts: [
            {
              id: "r-1",
              at: "2026-11-08T10:00:00.000Z",
              type: "simulation",
              label: "2 redeployed · 2h OT",
              status: "APPROVED",
              detail: "Verified fixture receipt",
            },
          ],
        },
        error: null,
      };
    }
    return { data: undefined, error: null };
  },
}));

vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    pulse: {
      bootstrap: {
        queryOptions: () => ({ queryKey: ["bootstrap"] }),
      },
      workspace: {
        decisionLog: {
          queryOptions: (input: unknown) => ({ queryKey: ["decisionLog", input] }),
        },
      },
      dashboard: {
        queryOptions: (input: unknown) => ({ queryKey: ["dashboard", input] }),
      },
    },
    organization: {
      current: {
        queryOptions: () => ({ queryKey: ["organizationCurrent"] }),
      },
    },
  }),
}));

vi.mock("./OutcomeReviewQueue", () => ({
  OutcomeReviewQueue: () => <div data-testid="outcome-review-queue" />,
}));

vi.mock("./decisions", () => ({
  ActionLedger: () => <div data-testid="action-ledger" />,
}));

import { DecisionHistory } from "./DecisionHistory";

const scope = {
  organizationId: "org-1",
  accountId: "acc-1",
  operatingDate: "2026-11-09",
  from: "2026-11-01",
  through: "2026-11-11",
  userId: "user-1",
};

describe("DecisionHistory", () => {
  it("renders the Decision history heading aligned with the sidebar label for Operations Lead", () => {
    state.leadership = false;
    const messages = getMessages("en");
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <DecisionHistory {...scope} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      messages.pulse.pages["decision-history"],
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Decision history");
  });

  it("renders the Decision history heading aligned with the sidebar label for Leadership", () => {
    state.leadership = true;
    const messages = getMessages("en");
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <DecisionHistory {...scope} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      messages.pulse.pages["decision-history"],
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Decision history");
  });

  it("aligns the Spanish heading with the Spanish sidebar label", () => {
    state.leadership = false;
    const messages = getMessages("es");
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <DecisionHistory {...scope} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      messages.pulse.pages["decision-history"],
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Historial de decisiones",
    );
  });
});
