"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  formatMinorUnits,
  moneyToMinorUnits,
} from "@/lib/pulse/financial-close-form";
import { financialCloseEvidenceSchema } from "@/lib/pulse/financial-close";
import { useTRPC } from "@/trpc/client";
import {
  Button,
  Field,
  Input,
  Notice,
  Panel,
  selectClass,
  usePulseText,
} from "./ui";

type Row = {
  kind: "INVOICE" | "COST" | "CREDIT";
  id: string;
  sourceRef: string;
  date: string;
  amount: string;
  invoiceId: string;
  posted: boolean;
};
type CloseSummary = {
  id: string;
  fromDate: string;
  throughDate: string;
  currency: string;
  version: number;
  sourceRef: string;
  controllerId: string;
  evidence: unknown;
};
const blank = (kind: Row["kind"]): Row => ({
  kind,
  id: "",
  sourceRef: "",
  date: "",
  amount: "",
  invoiceId: "",
  posted: false,
});

/** Copies controller-provided source information; does not verify an accounting system. */
export function FinancialClosePanel({
  organizationId,
  accountId,
  canAttest,
}: {
  organizationId: string;
  accountId: string;
  canAttest: boolean;
}) {
  const t = usePulseText(),
    trpc = useTRPC(),
    cache = useQueryClient();
  const [from, setFrom] = useState(""),
    [through, setThrough] = useState("");
  const [closedAt, setClosedAt] = useState(""),
    [source, setSource] = useState("");
  const [currency, setCurrency] = useState(""),
    [teamId, setTeamId] = useState("");
  const [scale, setScale] = useState("");
  const [rows, setRows] = useState<Row[]>([blank("INVOICE"), blank("COST")]);
  const [confirmed, setConfirmed] = useState(false),
    [invalid, setInvalid] = useState(false);
  const input = { organizationId, accountId };
  const closes = useQuery(trpc.pulse.financialCloses.queryOptions(input));
  const closeRows = closes.data as CloseSummary[] | undefined;
  const validWindow =
    /^\d{4}-\d{2}-\d{2}$/.test(from) &&
    /^\d{4}-\d{2}-\d{2}$/.test(through) &&
    from <= through;
  const closeVersion = useQuery({
    ...trpc.pulse.financialCloseVersion.queryOptions({
      ...input,
      fromDate: from,
      throughDate: through,
    }),
    enabled: canAttest && validWindow,
    refetchOnWindowFocus: false,
  });
  const attest = useMutation(
    trpc.pulse.attestFinancialClose.mutationOptions({
      onSuccess: () => {
        setConfirmed(false);
        void cache.invalidateQueries({
          queryKey: trpc.pulse.financialCloses.pathKey(),
        });
        void cache.invalidateQueries({
          queryKey: trpc.pulse.financialCloseVersion.pathKey(),
        });
      },
    }),
  );
  const update = (index: number, change: Partial<Row>) =>
    setRows((previous) =>
      previous.map((row, i) =>
        i === index
          ? { ...row, ...change, posted: change.posted ?? false }
          : row,
      ),
    );
  return (
    <Panel title={t("closeTitle")} description={t("closeDescription")}>
      {closes.isPending ? (
        <Notice>{t("loading")}</Notice>
      ) : closes.error ? (
        <Notice error>{closes.error.message}</Notice>
      ) : (
        <>
          <h3 className="text-sm font-semibold">{t("closeHistory")}</h3>
          <p className="mt-1 text-xs text-slate-600">
            {t("comparisonRecentCloses")}
          </p>
          {closeRows?.length ? (
            <ul className="mt-2 space-y-2 text-xs text-slate-700">
              {closeRows.map((close) => {
                const parsed = financialCloseEvidenceSchema.safeParse(
                  close.evidence,
                );
                return (
                  <li
                    key={close.id}
                    className="rounded border border-slate-200 p-3"
                  >
                    <strong>
                      {close.fromDate}
                      {" – "}
                      {close.throughDate}
                    </strong>{" "}
                    · {close.currency} · {t("closeVersion")} {close.version}
                    <span className="mt-1 block break-words">
                      {close.sourceRef} · {close.controllerId}
                    </span>
                    {parsed.success && (
                      <details className="mt-2">
                        <summary className="cursor-pointer font-medium">
                          {t("closeInspect")}
                        </summary>
                        <p className="mt-2">
                          {t("closeScope")}
                          {": "}
                          {parsed.data.scopes
                            .map(
                              (scope) => scope.teamId || t("closeAccountWide"),
                            )
                            .join(", ")}
                        </p>
                        <p>
                          {t("closeReportingTimezone")}
                          {": "}
                          {parsed.data.reportingTimezone}
                        </p>
                        <ul className="mt-2 space-y-1">
                          {parsed.data.rows.map((row) => (
                            <li key={row.id} className="break-words">
                              {row.kind} · {row.id} · {row.sourceRef} ·{" "}
                              {row.date} ·{" "}
                              {formatMinorUnits(
                                row.amountMinor,
                                parsed.data.minorUnitExponent,
                                parsed.data.currency,
                              ) ?? "—"}
                              {row.invoiceId && (
                                <>
                                  {" "}
                                  · {t("closeInvoiceId")}
                                  {": "}
                                  {row.invoiceId}
                                </>
                              )}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-600">{t("closeEmpty")}</p>
          )}
          {canAttest && (
            <form
              className="mt-5 space-y-4 border-t border-slate-200 pt-4"
              onChange={(event) => {
                if (
                  !(
                    event.target instanceof HTMLInputElement &&
                    event.target.name === "close-overall-confirmation"
                  )
                )
                  setConfirmed(false);
              }}
              onSubmit={(event) => {
                event.preventDefault();
                const amounts = rows.map((row) =>
                  moneyToMinorUnits(row.amount, Number(scale)),
                );
                const timestamp = new Date(closedAt);
                if (
                  !confirmed ||
                  rows.some((row) => !row.posted) ||
                  !closeVersion.data ||
                  closeVersion.isFetching ||
                  !["0", "1", "2", "3"].includes(scale) ||
                  amounts.some((amount) => amount === null) ||
                  Number.isNaN(timestamp.valueOf())
                ) {
                  setInvalid(true);
                  return;
                }
                setInvalid(false);
                const version = closeVersion.data.version;
                const scope = { accountId, teamId: teamId.trim() || null };
                attest.mutate({
                  ...input,
                  version,
                  evidence: {
                    currency,
                    minorUnitExponent: Number(scale),
                    complete: true,
                    source,
                    closedAt: timestamp.toISOString(),
                    window: { from, through },
                    scopes: [scope],
                    rows: rows.map((row, index) => ({
                      ...scope,
                      id: row.id,
                      sourceRef: row.sourceRef,
                      date: row.date,
                      kind: row.kind,
                      amountMinor: amounts[index]!,
                      currency,
                      status: "POSTED" as const,
                      ...(row.kind === "INVOICE"
                        ? { creditTreatment: "SEPARATE" }
                        : {}),
                      ...(row.kind === "CREDIT"
                        ? { invoiceId: row.invoiceId }
                        : {}),
                    })),
                  },
                });
              }}
            >
              <h3 className="text-sm font-semibold">{t("closeCreate")}</h3>
              {validWindow && closeVersion.error && (
                <div className="space-y-2">
                  <Notice error>{closeVersion.error.message}</Notice>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void closeVersion.refetch()}
                  >
                    {t("closeRetry")}
                  </Button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={t("closeFrom")}>
                  <Input
                    type="date"
                    required
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </Field>
                <Field label={t("closeThrough")}>
                  <Input
                    type="date"
                    required
                    value={through}
                    onChange={(e) => setThrough(e.target.value)}
                  />
                </Field>
                <Field label={t("closeAt")}>
                  <Input
                    type="datetime-local"
                    required
                    value={closedAt}
                    onChange={(e) => setClosedAt(e.target.value)}
                  />
                </Field>
                <Field label={t("closeCurrency")}>
                  <Input
                    required
                    minLength={3}
                    maxLength={3}
                    pattern="[A-Z]{3}"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label={t("closeScale")}>
                  <select
                    required
                    className={selectClass}
                    value={scale}
                    onChange={(e) => setScale(e.target.value)}
                  >
                    <option value="">{t("closeScaleSelect")}</option>
                    {[0, 1, 2, 3].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("closeSource")}>
                  <Input
                    required
                    maxLength={200}
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  />
                </Field>
                <Field label={t("closeTeam")}>
                  <Input
                    maxLength={200}
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                  />
                </Field>
              </div>
              <div className="space-y-3">
                {rows.map((row, index) => (
                  <fieldset
                    key={index}
                    className="grid gap-3 rounded border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    <legend className="px-1 text-xs font-semibold">
                      {t("closeRow")} {index + 1}
                    </legend>
                    <Field label={t("closeKind")}>
                      <select
                        className={selectClass}
                        value={row.kind}
                        onChange={(e) =>
                          update(index, { kind: e.target.value as Row["kind"] })
                        }
                      >
                        <option value="INVOICE">{t("closeInvoice")}</option>
                        <option value="COST">{t("closeCost")}</option>
                        <option value="CREDIT">{t("closeCredit")}</option>
                      </select>
                    </Field>
                    <Field label={t("closeRowId")}>
                      <Input
                        required
                        maxLength={200}
                        value={row.id}
                        onChange={(e) => update(index, { id: e.target.value })}
                      />
                    </Field>
                    <Field label={t("closeRowSource")}>
                      <Input
                        required
                        maxLength={200}
                        value={row.sourceRef}
                        onChange={(e) =>
                          update(index, { sourceRef: e.target.value })
                        }
                      />
                    </Field>
                    <Field label={t("closeRowDate")}>
                      <Input
                        required
                        type="date"
                        value={row.date}
                        onChange={(e) =>
                          update(index, { date: e.target.value })
                        }
                      />
                    </Field>
                    <Field label={t("closeAmount")}>
                      <Input
                        required
                        maxLength={18}
                        inputMode="decimal"
                        value={row.amount}
                        onChange={(e) =>
                          update(index, { amount: e.target.value })
                        }
                      />
                    </Field>
                    {row.kind === "CREDIT" && (
                      <Field label={t("closeInvoiceId")}>
                        <Input
                          required
                          value={row.invoiceId}
                          onChange={(e) =>
                            update(index, { invoiceId: e.target.value })
                          }
                        />
                      </Field>
                    )}
                    <label className="flex items-start gap-2 text-xs text-slate-700 sm:col-span-2 lg:col-span-3">
                      <input
                        type="checkbox"
                        required
                        checked={row.posted}
                        onChange={(e) =>
                          update(index, { posted: e.target.checked })
                        }
                      />
                      {t("closeRowPosted")}
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setRows(rows.filter((_, i) => i !== index));
                        setConfirmed(false);
                      }}
                      disabled={rows.length <= 1}
                    >
                      {t("remove")}
                    </Button>
                  </fieldset>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRows([...rows, blank("COST")]);
                  setConfirmed(false);
                }}
              >
                {t("closeAddRow")}
              </Button>
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  name="close-overall-confirmation"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {t("closeConfirm")}
              </label>
              {invalid && <Notice error>{t("closeInvalid")}</Notice>}
              {attest.error && (
                <div className="space-y-2">
                  <Notice error>{attest.error.message}</Notice>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      attest.reset();
                      setConfirmed(false);
                      void closeVersion.refetch();
                    }}
                  >
                    {t("closeRetry")}
                  </Button>
                </div>
              )}
              {attest.isSuccess && <Notice>{t("closeSaved")}</Notice>}
              <Button
                disabled={
                  !confirmed ||
                  rows.some((row) => !row.posted) ||
                  !validWindow ||
                  attest.isPending ||
                  !closeVersion.data ||
                  closeVersion.isFetching ||
                  !!closeVersion.error
                }
              >
                {attest.isPending ? t("closeSaving") : t("closeSubmit")}
              </Button>
            </form>
          )}
        </>
      )}
    </Panel>
  );
}
