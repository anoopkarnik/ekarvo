"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { OperationsModel } from "@/lib/pulse/prototype-views";
import { Button, Field, Panel, Table, selectClass } from "./ui";
import { useFrontline } from "./useFrontline";
import { OnboardingSupply } from "./FrontlineOnboarding";
import { engagementGap, staffedMinutes } from "./FrontlineTeam";
import { PageLink } from "./PageLink";

type Model = Omit<OperationsModel, "queues" | "roster"> & {
  queues: (OperationsModel["queues"][number] & { repoId: string })[];
  roster: {
    id: string;
    name: string;
    queueId: string;
    shift: string;
    effectiveProficiency: string;
    effectiveSkillScore: number;
  }[];
};

/** Roster reference hours for a queue's pods: the prototype's pre-fill values. */
export function podReferenceFor(
  model: Model | null | undefined,
  externalId: string,
) {
  const queue = model?.queues.find((row) => row.id === externalId);
  return queue
    ? {
        gross: queue.refGrossHours,
        leave: queue.refPtoHours,
        support: queue.refSupportHours,
        net: queue.refNetHours,
      }
    : undefined;
}

/** Dated staffing assumptions: the queue's reference profiles for the week. */
export function StaffingReference({
  model,
  queueExternalId,
  week,
}: {
  model: Model;
  queueExternalId: string;
  week: string;
}) {
  const t = useTranslations("pulsePlanning");
  const queue = model.queues.find((row) => row.id === queueExternalId);
  if (!queue) return null;
  const profiles = model.roster.filter(
    (row) => row.queueId === queueExternalId,
  );
  return (
    <Panel
      eyebrow={t("staffingEyebrow")}
      title={t("staffingTitle", { queue: queue.name, week })}
      description={t("staffingBody", { count: profiles.length })}
    >
      <p className="text-xs text-slate-600">{t("staffingUnknown")}</p>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-teal-800">
          {t("inspectProfiles", { count: profiles.length })}
        </summary>
        <div className="mt-2">
          <Table
            headers={[
              t("profile"),
              t("referenceShift"),
              t("referenceProficiency"),
              t("effectiveSkill"),
            ]}
            rows={profiles.map((row) => [
              row.name,
              row.shift,
              row.effectiveProficiency,
              row.effectiveSkillScore,
            ])}
          />
        </div>
      </details>
    </Panel>
  );
}

export function CapacityAddons({
  organizationId,
  accountId,
  operatingDate,
  model,
  selectedId,
  onSelect,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  model: Model | null | undefined;
  selectedId: string;
  onSelect: (queueId: string) => void;
}) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const [pod, setPod] = useState("all");
  const [status, setStatus] = useState("all");
  const { board } = useFrontline({
    organizationId,
    accountId,
    page: "operations-desk",
    operatingDate,
    from: operatingDate,
    through: operatingDate,
  });
  const queues = (model?.queues ?? []).filter(
    (queue) =>
      (pod === "all" || queue.podIds.includes(pod)) &&
      (status === "all" ||
        (status === "unauthored" && queue.authoredHours === null) ||
        (status === "authored" && queue.authoredHours !== null) ||
        (status === "tight" && queue.riskLevel === "Action needed")),
  );
  const gap = board.data ? engagementGap(board.data, operatingDate) : null;
  return (
    <>
      {model && (
        <details className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <summary className="cursor-pointer font-semibold text-teal-800">
            {t("matrixSummary", {
              count: model.queues.length,
              week: model.week,
            })}
          </summary>
          <h2 className="mt-3 text-sm font-semibold">{t("matrixTitle")}</h2>
          <div className="my-3 grid gap-3 sm:grid-cols-2">
            <Field label={t("filterPod")}>
              <select
                className={selectClass}
                value={pod}
                onChange={(event) => setPod(event.target.value)}
              >
                <option value="all">
                  {t("allSeniorPods", { count: model.pods.length })}
                </option>
                {model.pods.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("queueStatus")}>
              <select
                className={selectClass}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="all">
                  {t("allQueuesCount", { count: model.queues.length })}
                </option>
                <option value="unauthored">{t("unauthoredOnly")}</option>
                <option value="authored">{t("authoredPlans")}</option>
                <option value="tight">{t("tightCapacity")}</option>
              </select>
            </Field>
          </div>
          <div className="max-h-96 overflow-auto">
            <Table
              headers={[
                t("queueArchetype"),
                t("seniorPod"),
                t("dueWeek"),
                t("requiredH"),
                t("rosterRef"),
                t("authoredSupply"),
                t("status"),
                "",
              ]}
              rows={queues.slice(0, 20).map((queue) => [
                <span key="queue">
                  <strong>{queue.name}</strong>
                  <br />
                  <small className="text-slate-500">{queue.archetype}</small>
                </span>,
                queue.primaryPodName,
                number.format(queue.dueUnits),
                `${number.format(queue.requiredHours)} h`,
                `${number.format(queue.refNetHours)} h`,
                queue.authoredHours === null
                  ? "—"
                  : `${number.format(queue.authoredHours)} h`,
                queue.planStatus,
                queue.repoId === selectedId ? (
                  <span
                    key="selected"
                    className="text-xs font-semibold text-teal-800"
                  >
                    {t("selected")}
                  </span>
                ) : (
                  <Button
                    key="select"
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(queue.repoId)}
                  >
                    {t("select")}
                  </Button>
                ),
              ])}
            />
          </div>
        </details>
      )}
      {gap && (
        <Panel title={t("connectedShift")}>
          <p className="text-xs text-slate-600">
            {t("connectedShiftBody", {
              date: operatingDate,
              units: number.format(gap.plan.volume),
              hours: number.format(
                staffedMinutes(board.data!, operatingDate) / 60,
              ),
            })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PageLink page="forecast">{t("reviewShiftForecastLink")}</PageLink>
            <PageLink page="whole-day-allocations">
              {t("openAllocations")}
            </PageLink>
          </div>
        </Panel>
      )}
      {board.data && (
        <OnboardingSupply board={board.data} operatingDate={operatingDate} />
      )}
    </>
  );
}
