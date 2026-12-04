"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import type { queryForecast } from "@/lib/pulse/planning-forecast";
import { Notice, Panel, Table } from "./ui";

type Forecast = Awaited<ReturnType<typeof queryForecast>>;
type Format = (value: number | null) => string;

export function ForecastChart({
  kind,
  rows,
  format,
  formatPeriod,
}: {
  kind: "staffing" | "demand";
  rows: Forecast["totals"];
  format: Format;
  formatPeriod: (period: string) => string;
}) {
  const t = useTranslations("pulsePlanning");
  const chartId = useId();
  const staffing = kind === "staffing";
  const title = t(staffing ? "staffingChart" : "demandGapChart");
  const primary = t(staffing ? "requiredFte" : "demandUnits");
  const secondary = t(staffing ? "plannedFte" : "gapUnits");
  const primaryColor = "#0e796e";
  const secondaryColor = staffing ? "#4869bb" : "#b54e43";
  const points = rows.map((row) => ({
    key: row.period,
    period: formatPeriod(row.period),
    primary: staffing ? row.requiredFte : row.demand,
    known: staffing ? row.knownPlannedFte : row.knownGapUnits,
    complete: (staffing ? row.plannedFte : row.gapUnits) !== null,
    hasEvidence: staffing ? row.knownSupplyDays > 0 : row.knownGapUnits > 0,
  }));
  const width = 940;
  const height = 280;
  const left = 65;
  const right = 24;
  const top = 22;
  const floor = 218;
  const plotHeight = floor - top;
  const step = (width - left - right) / points.length;
  const barWidth = Math.min(30, step * 0.34);
  const maximum =
    Math.max(
      1,
      ...points.map((point) => Math.max(point.primary ?? 0, point.known)),
    ) * 1.12;
  const y = (value: number) => floor - (value / maximum) * plotHeight;
  const labelEvery = Math.max(1, Math.ceil(points.length / 12));

  return (
    <Panel title={title}>
      <div className="overflow-x-auto">
        <svg
          className="block w-full min-w-[640px]"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby={`${chartId}-title ${chartId}-description`}
        >
          <title id={`${chartId}-title`}>{title}</title>
          <desc id={`${chartId}-description`}>
            {t("forecastChartDescription")}
          </desc>
          {[0, 1, 2, 3, 4].map((tick) => {
            const value = (maximum * tick) / 4;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="#dce3e8"
                />
                <text
                  x={left - 10}
                  y={y(value) + 4}
                  textAnchor="end"
                  fontSize={11}
                  fill="#596777"
                >
                  {format(staffing ? value : Math.round(value))}
                </text>
              </g>
            );
          })}
          {points.map((point, index) => {
            const x = left + step * (index + 0.5);
            return (
              <g key={point.key} data-period={point.key}>
                {point.primary !== null && (
                  <rect
                    x={x - barWidth - 2}
                    y={y(point.primary)}
                    width={barWidth}
                    height={floor - y(point.primary)}
                    rx={2}
                    fill={primaryColor}
                  >
                    <title>{`${point.period}: ${primary} ${format(point.primary)}`}</title>
                  </rect>
                )}
                {point.complete || point.hasEvidence ? (
                  <rect
                    x={x + 2}
                    y={y(point.known)}
                    width={barWidth}
                    height={floor - y(point.known)}
                    rx={2}
                    fill={secondaryColor}
                    opacity={point.complete ? 1 : 0.55}
                    stroke={point.complete ? undefined : secondaryColor}
                    strokeDasharray={point.complete ? undefined : "3 2"}
                  >
                    <title>
                      {`${point.period}: ${secondary} ${point.complete ? format(point.known) : t("forecastAtLeast", { value: format(point.known) })}`}
                    </title>
                  </rect>
                ) : (
                  <text
                    x={x + barWidth / 2 + 2}
                    y={floor - 6}
                    textAnchor="middle"
                    fontSize={13}
                    fill="#596777"
                  >
                    {"?"}
                  </text>
                )}
                {(index % labelEvery === 0 || index === points.length - 1) && (
                  <text
                    x={x}
                    y={height - 40}
                    textAnchor="middle"
                    fontSize={11}
                    fill="#596777"
                  >
                    {point.period}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div
        aria-hidden="true"
        className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600"
      >
        <span className="flex items-center gap-2">
          <span
            className="size-2 rounded-sm"
            style={{ background: primaryColor }}
          />
          {primary}
        </span>
        <span className="flex items-center gap-2">
          <span
            className="size-2 rounded-sm"
            style={{ background: secondaryColor }}
          />
          {secondary}
        </span>
        <span>{t("forecastChartLegend")}</span>
      </div>
    </Panel>
  );
}

export function ForecastObserved({
  rows,
  format,
  formatPeriod,
}: {
  rows: Forecast["observed"];
  format: Format;
  formatPeriod: (period: string) => string;
}) {
  const t = useTranslations("pulsePlanning");
  const max = Math.max(1, ...rows.map((row) => row.workedFte));
  const headers = [
    t("period"),
    t("source"),
    t("forecastCoveredDays"),
    t("forecastContributors"),
    t("forecastProductionHours"),
    t("supportHours"),
    t("forecastWorkedFte"),
    t("forecastProductionFte"),
  ];
  return (
    <Panel title={t("forecastObservedTrend")}>
      <p className="mb-4 text-sm text-slate-600">
        {t("forecastObservedBasis")}
      </p>
      {!rows.length ? (
        <Notice>{t("forecastNoObservedTime")}</Notice>
      ) : (
        <>
          <div className="mb-4 space-y-3">
            {rows.map((row) => (
              <div
                key={`${row.period}:${row.source}`}
                className="grid items-center gap-2 text-xs sm:grid-cols-[minmax(9rem,1fr)_3fr_auto]"
              >
                <span>
                  {formatPeriod(row.period)} · {t(row.source)}
                </span>
                <div
                  aria-hidden="true"
                  className="h-3 overflow-hidden rounded bg-slate-100"
                >
                  <div
                    className="h-full rounded bg-teal-200"
                    style={{ width: `${(row.workedFte / max) * 100}%` }}
                  >
                    <div
                      className="h-full rounded bg-teal-700"
                      style={{
                        width: `${row.workedFte ? (row.productionFte / row.workedFte) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <span>
                  {t("forecastObservedReading", {
                    production: format(row.productionFte),
                    worked: format(row.workedFte),
                  })}
                </span>
              </div>
            ))}
          </div>
          <Table
            headers={headers}
            rows={rows.map((row) => [
              formatPeriod(row.period),
              t(row.source),
              format(row.coveredDays),
              format(row.contributorCount),
              format(row.productionHours),
              format(row.supportHours),
              format(row.workedFte),
              format(row.productionFte),
            ])}
          />
        </>
      )}
    </Panel>
  );
}
