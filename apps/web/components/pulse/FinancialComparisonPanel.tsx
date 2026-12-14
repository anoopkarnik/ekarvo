"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { formatMinorUnits } from "@/lib/pulse/financial-close-form";
import { useTRPC } from "@/trpc/client";
import { Button, Field, Notice, Panel, selectClass, usePulseText } from "./ui";

type Claim = {
  id: string;
  version: number;
  stage: string;
  actorId: string;
  createdAt: Date | string;
  detail: unknown;
  disposition: "RECORDED" | "SUPERSEDED" | "REVERSED";
};
type Action = {
  id: string;
  status: string;
  start: Date | string;
  end: Date | string;
};
type Scenario = { id: string; name: string; interventions: Action[] };
type Close = {
  id: string;
  fromDate: string;
  throughDate: string;
  version: number;
  currency: string;
  sourceRef: string;
};

export function FinancialComparisonPanel({
  organizationId,
  accountId,
  canControl,
  canReview,
}: {
  organizationId: string;
  accountId: string;
  canControl: boolean;
  canReview: boolean;
}) {
  const t = usePulseText(),
    trpc = useTRPC(),
    cache = useQueryClient();
  const locale = useLocale();
  const [id, setId] = useState(""),
    [closeId, setCloseId] = useState(""),
    [rationale, setRationale] = useState("");
  const scope = { organizationId, accountId };
  const scenariosQuery = useQuery(trpc.pulse.scenarios.queryOptions(scope));
  const closeQuery = useQuery(trpc.pulse.financialCloses.queryOptions(scope));
  const claimsQuery = useQuery({
    ...trpc.pulse.financialClaims.queryOptions({ organizationId, id }),
    enabled: !!id,
  });
  const refresh = () => {
    setRationale("");
    void cache.invalidateQueries({
      queryKey: trpc.pulse.financialClaims.pathKey(),
    });
  };
  const freeze = useMutation(
    trpc.pulse.freezeFinancialBaseline.mutationOptions({ onSuccess: refresh }),
  );
  const observe = useMutation(
    trpc.pulse.recordFinancialObservation.mutationOptions({
      onSuccess: refresh,
    }),
  );
  const verify = useMutation(
    trpc.pulse.verifyFinancialClaim.mutationOptions({ onSuccess: refresh }),
  );
  const reverse = useMutation(
    trpc.pulse.reverseFinancialClaim.mutationOptions({ onSuccess: refresh }),
  );
  const pending =
    freeze.isPending ||
    observe.isPending ||
    verify.isPending ||
    reverse.isPending;
  const scenarios = (scenariosQuery.data ?? []) as Scenario[];
  const choices = scenarios.flatMap((scenario) =>
    scenario.interventions.map((action) => ({ action, name: scenario.name })),
  );
  const selected = choices.find(({ action }) => action.id === id);
  const closes = (closeQuery.data ?? []) as Close[];
  const claims = (claimsQuery.data ?? []) as Claim[];
  const version = claims.at(-1)?.version ?? 0;
  const baseline = [...claims]
    .reverse()
    .find((claim) => claim.stage === "BASELINE");
  const observation = [...claims]
    .reverse()
    .find((claim) => claim.stage === "OBSERVATION");
  const active = claims.filter(
    (claim) => claim.stage === "VERIFIED" && claim.disposition !== "REVERSED",
  );
  const error = freeze.error || observe.error || verify.error || reverse.error;
  const ready =
    !!selected &&
    !claimsQuery.isPending &&
    !claimsQuery.error &&
    !claimsQuery.isFetching &&
    !error &&
    !pending;
  return (
    <Panel title={t("comparisonTitle")} description={t("comparisonDisclaimer")}>
      {scenariosQuery.error || closeQuery.error ? (
        <Notice error>
          {scenariosQuery.error?.message || closeQuery.error?.message}
        </Notice>
      ) : scenariosQuery.isPending || closeQuery.isPending ? (
        <Notice>{t("loading")}</Notice>
      ) : (
        <div className="space-y-4">
          <Field label={t("comparisonIntervention")}>
            <select
              disabled={pending}
              className={selectClass}
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setCloseId("");
                setRationale("");
                freeze.reset();
                observe.reset();
                verify.reset();
                reverse.reset();
              }}
            >
              <option value="">{t("comparisonSelectIntervention")}</option>
              {choices.map(({ action, name }) => (
                <option key={action.id} value={action.id}>
                  {name} · {action.status} · {action.id}
                </option>
              ))}
            </select>
          </Field>
          <p className="text-xs text-slate-600">{t("comparisonRecentInterventions")}</p>
          {id &&
            (claimsQuery.isPending ? (
              <Notice>{t("loading")}</Notice>
            ) : claimsQuery.error ? (
              <div className="space-y-2">
                <Notice error>{claimsQuery.error.message}</Notice>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void claimsQuery.refetch()}
                >
                  {t("comparisonRefresh")}
                </Button>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold">
                  {t("comparisonHistory")}
                </h3>
                {claims.length ? (
                  <ol className="space-y-2">
                    {claims.map((claim) => {
                      const detail =
                        claim.detail &&
                        typeof claim.detail === "object" &&
                        !Array.isArray(claim.detail)
                          ? (claim.detail as Record<string, unknown>)
                          : {};
                      const amount =
                        typeof detail.contributionChangeMinor === "number" &&
                        typeof detail.minorUnitExponent === "number" &&
                        typeof detail.currency === "string"
                          ? formatMinorUnits(
                              detail.contributionChangeMinor,
                              detail.minorUnitExponent,
                              detail.currency,
                            )
                          : null;
                      return (
                        <li
                          key={claim.id}
                          className="rounded border border-slate-200 p-3 text-xs text-slate-700"
                        >
                          <strong>
                            {[
                              "BASELINE",
                              "OBSERVATION",
                              "VERIFIED",
                              "REVERSED",
                            ].includes(claim.stage)
                              ? t(`comparisonStage_${claim.stage}`)
                              : claim.stage}
                          </strong>
                          {" · "}
                          {t(`comparisonDisposition_${claim.disposition}`)}
                          {" · "}
                          {claim.actorId}
                          {" · "}
                          {new Date(claim.createdAt).toLocaleString(locale)}
                          {amount && (
                            <p className="mt-1">
                              {t("comparisonChange")}
                              {": "}
                              {amount}
                            </p>
                          )}
                          {typeof detail.closeId === "string" && (
                            <p className="mt-1 break-all">
                              {t("comparisonSourceId")}
                              {": "}
                              {detail.closeId}
                            </p>
                          )}
                          {typeof detail.rationale === "string" && (
                            <p className="mt-1 break-words">
                              {detail.rationale}
                            </p>
                          )}
                          {canReview &&
                            claim.stage === "VERIFIED" &&
                            claim.disposition !== "REVERSED" && (
                              <Button
                                className="mt-2"
                                variant="outline"
                                disabled={!ready || !rationale.trim()}
                                onClick={() =>
                                  reverse.mutate({
                                    organizationId,
                                    id,
                                    targetId: claim.id,
                                    version,
                                    rationale,
                                  })
                                }
                              >
                                {t("comparisonReverse")}
                              </Button>
                            )}
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="text-xs text-slate-600">
                    {t("comparisonEmpty")}
                  </p>
                )}
                {baseline?.disposition === "SUPERSEDED" && (
                  <Notice error>
                    {selected?.action.status === "APPROVED"
                      ? t("comparisonBaselineCorrect")
                      : t("comparisonBaselineEscalate")}
                  </Notice>
                )}
                {canControl && (
                  <div className="space-y-3 border-t border-slate-200 pt-3">
                    <Field label={t("comparisonClose")}>
                      <select
                        className={selectClass}
                        value={closeId}
                        onChange={(e) => setCloseId(e.target.value)}
                      >
                        <option value="">{t("comparisonSelectClose")}</option>
                        {closes.map((close) => (
                          <option key={close.id} value={close.id}>
                            {close.fromDate}
                            {" – "}
                            {close.throughDate}
                            {" · "}
                            {close.currency}
                            {" · "}
                            {close.sourceRef}
                            {" · v"}
                            {close.version}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <p className="text-xs text-slate-600">
                      {t("comparisonRecentCloses")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          !ready ||
                          !closeId ||
                          (!!baseline &&
                            baseline.disposition !== "SUPERSEDED") ||
                          selected?.action.status !== "APPROVED"
                        }
                        onClick={() =>
                          freeze.mutate({
                            organizationId,
                            id,
                            closeId,
                            version,
                          })
                        }
                      >
                        {t("comparisonFreeze")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          !ready ||
                          !closeId ||
                          !baseline ||
                          baseline.disposition !== "RECORDED" ||
                          active.length > 0 ||
                          !["COMPLETED", "VERIFIED"].includes(
                            selected?.action.status ?? "",
                          )
                        }
                        onClick={() =>
                          observe.mutate({
                            organizationId,
                            id,
                            closeId,
                            version,
                          })
                        }
                      >
                        {t("comparisonObserve")}
                      </Button>
                    </div>
                    <p className="text-xs text-slate-600">
                      {t("comparisonControllerHelp")}
                    </p>
                  </div>
                )}
                {canReview && (
                  <div className="space-y-3 border-t border-slate-200 pt-3">
                    <Field label={t("comparisonRationale")}>
                      <textarea
                        className={selectClass}
                        maxLength={2000}
                        value={rationale}
                        onChange={(e) => setRationale(e.target.value)}
                      />
                    </Field>
                    <Button
                      type="button"
                      disabled={
                        !ready ||
                        !rationale.trim() ||
                        !observation ||
                        observation.disposition !== "RECORDED" ||
                        active.length > 0 ||
                        selected?.action.status !== "VERIFIED"
                      }
                      onClick={() =>
                        verify.mutate({
                          organizationId,
                          id,
                          version,
                          rationale,
                        })
                      }
                    >
                      {t("comparisonVerify")}
                    </Button>
                    <p className="text-xs text-slate-600">
                      {t("comparisonReviewerHelp")}
                    </p>
                  </div>
                )}
                {error && (
                  <div className="space-y-2">
                    <Notice error>{error.message}</Notice>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        freeze.reset();
                        observe.reset();
                        verify.reset();
                        reverse.reset();
                        void claimsQuery.refetch();
                      }}
                    >
                      {t("comparisonRefresh")}
                    </Button>
                  </div>
                )}
                {!error &&
                  !pending &&
                  (freeze.isSuccess ||
                    observe.isSuccess ||
                    verify.isSuccess ||
                    reverse.isSuccess) && (
                    <Notice>{t("comparisonSaved")}</Notice>
                  )}
              </>
            ))}
        </div>
      )}
    </Panel>
  );
}
