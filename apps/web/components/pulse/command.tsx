"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { ArrowUpRight, Lock } from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import {
  coveragePct,
  marginBridge,
  type RecoveryWorkflow,
} from "@/lib/pulse/presentation";
import type { Dashboard } from "./PulseWorkspace";
import {
  Button,
  Field,
  Notice,
  Panel,
  Table,
  selectClass,
  usePulseText,
} from "./ui";

type Portfolio = inferRouterOutputs<AppRouter>["pulse"]["portfolio"];

export function useFormat() {
  const locale = useLocale(),
    t = usePulseText();
  const number = (value: number | null | undefined, digits = 1) =>
    typeof value === "number"
      ? new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
          value,
        )
      : t("noEvidence");
  return {
    number,
    pct: (value: number | null | undefined) =>
      typeof value === "number" ? `${number(value)}%` : t("noEvidence"),
    usd: (value: number | null | undefined) =>
      typeof value === "number"
        ? new Intl.NumberFormat(locale, {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0,
          }).format(value)
        : t("noEvidence"),
  };
}

/** Selected client at a glance: service, capacity and (when permitted) margin. */
export function ContextStrip({ d }: { d: Dashboard }) {
  const t = usePulseText(),
    f = useFormat(),
    sla = d.metrics.slaPct,
    atRisk = sla !== null && sla < d.account.targetSla,
    margin = d.metrics.finance?.marginPct;
  return (
    <dl className="flex flex-wrap items-stretch gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-xs shadow-sm">
      <div>
        <dt className="text-[10px] uppercase text-slate-400">
          {t("slaVsTarget")}
        </dt>
        <dd
          className={`text-sm font-bold ${atRisk ? "text-red-600" : "text-emerald-700"}`}
        >
          {f.pct(sla)}{" "}
          <span className="text-[11px] font-normal text-slate-500">
            {`/ ${f.pct(d.account.targetSla)}`}
          </span>
        </dd>
      </div>
      <div className="w-px bg-slate-200" />
      <div>
        <dt className="text-[10px] uppercase text-slate-400">
          {t("coveragePct")}
        </dt>
        <dd className="text-sm font-bold text-slate-900">
          {f.pct(coveragePct(d.metrics))}
        </dd>
      </div>
      {d.metrics.finance && (
        <>
          <div className="w-px bg-slate-200" />
          <div>
            <dt className="text-[10px] uppercase text-slate-400">
              {t("marginPct")}
            </dt>
            <dd
              className={`text-sm font-bold ${
                margin !== null &&
                margin !== undefined &&
                d.account.targetMargin !== undefined &&
                margin < d.account.targetMargin
                  ? "text-red-600"
                  : "text-slate-900"
              }`}
            >
              {f.pct(margin)}
              {d.account.targetMargin !== undefined && (
                <span className="text-[11px] font-normal text-slate-500">
                  {` / ${f.pct(d.account.targetMargin)}`}
                </span>
              )}
            </dd>
          </div>
        </>
      )}
      {d.account.fenced && (
        <span className="inline-flex items-center gap-1 self-center rounded bg-amber-50 px-2 py-1 text-[10px] uppercase text-amber-800">
          <Lock className="size-3" />
          {t("fenced")}
        </span>
      )}
    </dl>
  );
}

/** Evidence lines behind a decision opportunity, computed from the same scoped metrics. */
export function useOpportunityEvidence(d: Dashboard) {
  const t = usePulseText(),
    f = useFormat(),
    m = d.metrics;
  return (workflow: string): string[] => {
    if (workflow === "SERVICE_RECOVERY")
      return [
        `${t("onTime")}: ${f.number(m.onTime, 0)} / ${t("due")}: ${f.number(m.due, 0)}`,
        `${t("backlog")}: ${f.number(m.openingBacklog, 0)} → ${f.number(m.backlog, 0)}`,
        `${t("coveragePct")}: ${f.pct(coveragePct(m))}`,
      ];
    if (workflow === "QUALITY_RECOVERY") {
      const top = [...m.defects].sort((a, b) => b.count - a.count)[0];
      return [
        `${t("audited")}: ${f.number(m.audited, 0)} · ${t("defectItems")}: ${f.number(m.defectItems, 0)}`,
        `${t("firstPassPct")}: ${f.pct(m.firstPassPct)}`,
        ...(top ? [`${t("topDefect")}: ${top.label} (${top.count})`] : []),
        `${t("reworkHours")}: ${f.number(m.reworkHours)}`,
      ];
    }
    return m.finance
      ? [
          `${t("revenue")}: ${f.usd(m.finance.revenue)}`,
          `${t("contribution")}: ${f.usd(m.finance.contribution)}`,
          `${t("rework")}: ${f.usd(m.finance.rework)}`,
        ]
      : [];
  };
}

export function OpportunityCards({
  d,
  onOpen,
}: {
  d: Dashboard;
  onOpen: (workflow: RecoveryWorkflow) => void;
}) {
  const t = usePulseText(),
    f = useFormat(),
    evidence = useOpportunityEvidence(d);
  if (!d.opportunities.length) return <Notice>{t("noSignals")}</Notice>;
  return (
    <div className="space-y-3">
      {d.opportunities.map((o) => (
        <article
          key={o.workflow}
          className="rounded-lg border border-amber-200 bg-amber-50/60 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {t(o.workflow)}
            </h3>
            <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] text-amber-900">
              {`${f.pct(o.value)} / ${f.pct(o.target)}`}
            </span>
          </div>
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            {evidence(o.workflow).map((line) => (
              <li key={line}>{`• ${line}`}</li>
            ))}
          </ul>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => onOpen(o.workflow as RecoveryWorkflow)}
          >
            {t("diagnoseSimulate")}
            <ArrowUpRight className="size-3.5" />
          </Button>
        </article>
      ))}
    </div>
  );
}

/** Authorized clients with service, capacity, quality and — where permitted — margin. */
export function PortfolioMatrix({
  rows,
  selectedAccountId,
  onSelect,
}: {
  rows: Portfolio;
  selectedAccountId: string;
  onSelect: (accountId: string) => void;
}) {
  const t = usePulseText(),
    f = useFormat(),
    [vertical, setVertical] = useState("");
  const verticals = [...new Set(rows.map((r) => r.account.vertical))];
  const visible = rows.filter(
    (r) => !vertical || r.account.vertical === vertical,
  );
  const showMargin = rows.some((r) => r.metrics.finance);
  return (
    <Panel
      title={t("portfolio")}
      action={
        verticals.length > 1 ? (
          <div className="w-56">
            <Field label={t("vertical")}>
              <select
                className={selectClass}
                value={vertical}
                onChange={(e) => setVertical(e.target.value)}
              >
                <option value="">{t("allVerticals")}</option>
                {verticals.map((v) => (
                  <option key={v} value={v}>
                    {t(v)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : undefined
      }
    >
      <Table
        headers={[
          t("client"),
          t("fteTeams"),
          t("coveragePct"),
          t("slaVsTarget"),
          t("defectFpy"),
          ...(showMargin ? [t("marginPct")] : []),
          "",
        ]}
        rows={visible.map((r) => {
          const sla = r.metrics.slaPct,
            atRisk = sla !== null && sla < r.account.targetSla,
            selected = r.account.id === selectedAccountId;
          return [
            <div key="client">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                {r.account.name}
                {r.account.fenced && (
                  <Lock
                    className="size-3 text-amber-700"
                    aria-label={t("fenced")}
                  />
                )}
              </div>
              <div className="text-[11px] text-slate-500">
                {`${t(r.account.vertical)} · ${t(r.role)}`}
              </div>
            </div>,
            `${f.number(r.fte)} / ${r.teamCount}`,
            f.pct(coveragePct(r.metrics)),
            <span
              key="sla"
              className={`font-mono ${atRisk ? "font-bold text-red-600" : "text-emerald-700"}`}
            >
              {`${f.pct(sla)} / ${f.pct(r.account.targetSla)}`}
            </span>,
            `${f.pct(r.metrics.qaDefectPct)} / ${f.pct(r.metrics.firstPassPct)}`,
            ...(showMargin
              ? [
                  r.metrics.finance ? (
                    f.pct(r.metrics.finance.marginPct)
                  ) : (
                    <span key="margin" className="text-slate-400">
                      {t("restricted")}
                    </span>
                  ),
                ]
              : []),
            <Button
              key="open"
              size="sm"
              variant={selected ? "default" : "outline"}
              disabled={selected}
              onClick={() => onSelect(r.account.id)}
            >
              {selected ? t("selected") : t("open")}
            </Button>,
          ];
        })}
      />
    </Panel>
  );
}

/** Revenue → labor → overhead → contribution waterfall. Rework is part of labor, not charged again. */
export function MarginBridge({
  finance,
}: {
  finance: { revenue: number; labor: number; overhead: number };
}) {
  const t = usePulseText(),
    f = useFormat(),
    steps = marginBridge(finance),
    low = Math.min(0, ...steps.map((s) => s.start)),
    high = Math.max(1, ...steps.map((s) => s.end)),
    span = high - low;
  return (
    <div className="space-y-2" role="list" aria-label={t("finance")}>
      {steps.map((s) => (
        <div
          key={s.key}
          role="listitem"
          className="grid grid-cols-[7rem_1fr_6.5rem] items-center gap-3 text-xs"
        >
          <span className="text-slate-600">{t(s.key)}</span>
          <div className="relative h-5 rounded bg-slate-50">
            <div
              className={`absolute inset-y-0 rounded ${
                s.key === "revenue"
                  ? "bg-teal-600"
                  : s.key === "contribution"
                    ? s.value < 0
                      ? "bg-red-600"
                      : "bg-slate-900"
                    : "bg-rose-300"
              }`}
              style={{
                left: `${((s.start - low) / span) * 100}%`,
                width: `${Math.max(0.5, ((s.end - s.start) / span) * 100)}%`,
              }}
            />
          </div>
          <span className="text-right font-mono tabular-nums text-slate-900">
            {f.usd(s.value)}
          </span>
        </div>
      ))}
    </div>
  );
}
