"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useTRPC } from "@/trpc/client";
import { ActionLedger } from "./decisions";
import { OutcomeReviewQueue } from "./OutcomeReviewQueue";
import { FinancialClosePanel } from "./FinancialClosePanel";
import { FinancialComparisonPanel } from "./FinancialComparisonPanel";
import { usePulseWorkspace } from "./usePulseWorkspace";
import { hasFinancials } from "@/lib/pulse/policy";
import { Notice, Panel, Table } from "./ui";
import { useFrontlineText } from "./FrontlineActions";

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  from: string;
  through: string;
  userId: string;
  observation?: string;
};

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** Decision history: immutable decision receipts and (for leadership) outcomes. */
export function DecisionHistory(scope: Scope) {
  const t = useFrontlineText(),
    trpc = useTRPC(),
    locale = useLocale();
  const { organization } = usePulseWorkspace();
  const account =
    organization?.id === scope.organizationId
      ? organization.accounts.find((item) => item.id === scope.accountId)
      : undefined;
  const input = {
    organizationId: scope.organizationId,
    accountId: scope.accountId,
  };
  const log = useQuery(trpc.pulse.workspace.decisionLog.queryOptions(input));
  const dashboard = useQuery({
    ...trpc.pulse.dashboard.queryOptions({
      ...input,
      from: scope.from,
      through: scope.through,
    }),
    enabled: log.data?.leadership === true,
  });
  const monday = addDays(
    scope.operatingDate,
    -((new Date(`${scope.operatingDate}T00:00:00Z`).getUTCDay() + 6) % 7),
  );
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    timeZone: "UTC",
  });
  const end = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const period = `${day.format(new Date(`${monday}T00:00:00Z`))}–${end.format(
    new Date(`${addDays(monday, 4)}T00:00:00Z`),
  )}`;
  const stamp = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  if (log.error) return <Notice error>{log.error.message}</Notice>;
  if (!log.data) return <Notice>{t("loading")}</Notice>;
  const { receipts, leadership } = log.data;
  return (
    <div className="space-y-5 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
            {t("decisions.eyebrow")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("decisions.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t("decisions.subtitle")}
          </p>
        </div>
        <p className="text-right text-xs text-slate-600">
          {t("decisions.period")}
          <br />
          <b>{t("decisions.periodValue", { period })}</b>
        </p>
      </header>
      <Panel
        title={t("decisions.logTitle")}
        description={t("decisions.logBody")}
        action={
          <span className="rounded bg-slate-100 px-2 py-1 text-xs">
            {t("leaveRecords", { count: receipts.length })}
          </span>
        }
      >
        {receipts.length ? (
          <Table
            headers={[
              t("decisions.recorded"),
              t("decisions.type"),
              t("decisions.decision"),
              t("status"),
              t("decisions.detail"),
            ]}
            rows={receipts.map((receipt) => [
              stamp.format(new Date(receipt.at)),
              t(`decisions.types.${receipt.type}`),
              receipt.type === "challenge"
                ? t("plan.perDay", { units: receipt.label })
                : receipt.label,
              t(`values.${receipt.status}`),
              receipt.detail || "—",
            ])}
          />
        ) : (
          <p className="text-xs text-slate-600">{t("decisions.empty")}</p>
        )}
      </Panel>
      <section className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-950">
        <strong>{t("decisions.governanceTitle")}</strong>
        <p className="mt-1">{t("decisions.governanceBody")}</p>
      </section>
      <OutcomeReviewQueue
        key={`${scope.accountId}:${scope.observation ?? ""}`}
        initialId={scope.observation}
        organizationId={scope.organizationId}
        accountId={scope.accountId}
        userId={scope.userId}
      />
      {account && hasFinancials(account.role, account.duties) && (
        <FinancialClosePanel
          organizationId={scope.organizationId}
          accountId={scope.accountId}
          canAttest={
            account.role === "COO_EXECUTIVE" &&
            account.duties?.includes("FINANCE_CONTROLLER") === true
          }
        />
      )}
      {account && hasFinancials(account.role, account.duties) && (
        <FinancialComparisonPanel
          organizationId={scope.organizationId}
          accountId={scope.accountId}
          canControl={
            account.role === "COO_EXECUTIVE" &&
            account.duties?.includes("FINANCE_CONTROLLER") === true
          }
          canReview={
            account.role === "COO_EXECUTIVE" &&
            account.duties?.includes("OUTCOME_REVIEWER") === true
          }
        />
      )}
      {leadership && (
        <Panel
          title={t("decisions.outcomeTitle")}
          description={t("decisions.outcomeBody")}
        >
          {dashboard.data ? (
            <ActionLedger
              input={{ ...input, from: scope.from, through: scope.through }}
              d={dashboard.data}
              userId={scope.userId}
            />
          ) : (
            <Notice>{t("loading")}</Notice>
          )}
        </Panel>
      )}
    </div>
  );
}
