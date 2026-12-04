"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/shadcn/tabs";
import type { enterpriseInventory } from "@/lib/pulse/enterprise-inventory";
import { filterRoster } from "@/lib/pulse/enterprise-roster-filter";
import { csvCell } from "@/lib/pulse/csv";
import { Button, Field, Input, Panel, Table, selectClass } from "./ui";

type Inventory = ReturnType<typeof enterpriseInventory>;

export function EnterpriseInventory({
  inventory,
  exportDataset,
}: {
  inventory: Inventory;
  exportDataset: string;
}) {
  const t = useTranslations("pulse.enterprise");
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("");
  const [phase, setPhase] = useState("");
  const [shift, setShift] = useState("");
  const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const format = (value: number | null) => value == null ? "—" : formatter.format(value);
  const roster = filterRoster(inventory.roster, { search, team, phase, shift });
  const phases = [...new Set(inventory.archetypes.map((row) => row.phase))];
  const shifts = [...new Set(inventory.roster.map((row) => row.shift))];
  const archetypes = inventory.archetypes.filter((row) =>
    (!phase || row.phase === phase) &&
    (`${row.id} ${row.name} ${row.description}`).toLowerCase().includes(search.trim().toLowerCase())
  );
  const selectedPod = inventory.pods.find((row) => row.teamId === team);
  const queues = inventory.queues.filter((row) =>
    (!phase || row.phase === phase) && (!selectedPod || row.lead === selectedPod.name) &&
    (`${row.id} ${row.name} ${row.archetype} ${row.lead ?? ""}`).toLowerCase().includes(search.trim().toLowerCase())
  );
  const demand = inventory.queues.reduce((total, queue) => total + queue.weeklyInflow, 0);
  const fte = inventory.queues.reduce((total, queue) => total + (queue.requiredFte ?? 0), 0);
  const rosterHeaders = [t("practitioner"), t("supervisor"), t("shift"), t("assignment"), t("targetRate"),
    t("velocity"), t("attainment"), t("skillQa"), t("credential"), t("status")];
  const rosterRow = (row: Inventory["roster"][number]) => [
    `${row.name} · ${row.id} · #${row.serial}`, row.supervisor, row.shift,
    `${row.queueName} · ${row.archetype}`, t("hourly", { rate: format(row.targetRate) }),
    t("hourly", { rate: format(row.demonstratedRate) }),
    row.attainment == null ? "—" : t("percentage", { value: format(row.attainment) }),
    t("skillRecord", { score: row.skillScore, pass: row.qaPassRate, streak: row.consecutivePasses }),
    row.credentialExpires, row.status,
  ];
  const archetypeHeaders = [t("archetype"), t("phase"), t("standardRate"), t("qualified"), t("guided")];
  const archetypeRow = (row: Inventory["archetypes"][number]) => [
    `${row.id} · ${row.name} · ${row.description}`, row.phase,
    t("hourly", { rate: format(row.standardRatePerHour) }), row.qualified, row.guided,
  ];
  const queueHeaders = [t("queue"), t("phase"), t("standardRate"), t("weeklyDemand"), t("requiredFte"),
    t("targetSla"), t("supervisor"), t("status")];
  const queueRow = (row: Inventory["queues"][number]) => [
    `${row.id} · ${row.name} · ${row.archetype}`, row.phase,
    t("hourly", { rate: format(row.standardRate) }), row.weeklyInflow, format(row.requiredFte),
    row.targetSla, row.lead, row.status,
  ];
  const download = (kind: "roster" | "archetypes" | "queues") => {
    const rows = {
      roster: () => [rosterHeaders, ...inventory.roster.map(rosterRow)],
      archetypes: () => [archetypeHeaders, ...inventory.archetypes.map(archetypeRow)],
      queues: () => [queueHeaders, ...inventory.queues.map(queueRow)],
    }[kind]();
    const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `pulse-enterprise-${kind}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const csvButton = (kind: "roster" | "archetypes" | "queues") => (
    <Button type="button" variant="outline" onClick={() => download(kind)}>
      {t(`download.${kind}`)}
    </Button>
  );
  const velocity = inventory.roster.length
    ? inventory.roster.reduce((total, row) => total + (row.demonstratedRate ?? 0), 0) / inventory.roster.length
    : null;
  const stats = [
    ["practitioners", t("hub.operators", { count: inventory.roster.length }), t("hub.pods", { count: inventory.pods.length })],
    ["leadership", t("hub.leadershipValue", { seniors: inventory.pods.length, leads: inventory.leads.length }), t("hub.governance")],
    ["taxonomy", t("hub.archetypes", { count: inventory.archetypes.length }), t("hub.phases")],
    ["queues", t("hub.queuesCount", { count: inventory.queues.length }), t("hub.incoming", { units: formatter.format(demand) })],
    ["labor", t("hub.fte", { value: format(fte) }), t("hub.velocity", { rate: format(velocity) })],
  ] as const;
  return (
    <>
    <div className="space-y-1">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">{t("hub.eyebrow")}</p>
      <h2 className="text-xl font-semibold">{t("hub.title")}</h2>
      <p className="text-sm text-slate-600">{t("hub.subtitle", { operators: inventory.roster.length, seniors: inventory.pods.length, leads: inventory.leads.length, archetypes: inventory.archetypes.length, queues: inventory.queues.length })}</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map(([key, value, note]) => (
        <div key={key} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{t(`hub.${key}`)}</div>
          <div className="mt-2 text-xl font-semibold">{value}</div>
          <div className="mt-1 text-xs text-slate-600">{note}</div>
        </div>
      ))}
    </div>
    <Tabs defaultValue="roster" className="space-y-4">
      <TabsList aria-label={t("views")} className="h-auto flex-wrap justify-start">
        <TabsTrigger value="roster">{t("rosterTab", { total: inventory.roster.length, visible: roster.length })}</TabsTrigger>
        <TabsTrigger value="pods">{t("podsTab", { pods: inventory.pods.length, leads: inventory.leads.length })}</TabsTrigger>
        <TabsTrigger value="archetypes">{t("archetypesTab", { total: inventory.archetypes.length, visible: archetypes.length })}</TabsTrigger>
        <TabsTrigger value="queues">{t("queuesTab", { total: inventory.queues.length, visible: queues.length })}</TabsTrigger>
        <TabsTrigger value="exports">{t("exportsTab")}</TabsTrigger>
      </TabsList>
      <TabsContent value="roster">
        <Panel title={t("rosterTitle")} action={
          <Button type="button" variant="outline" onClick={() => download("roster")}>
            {t("hub.exportOperators", { count: inventory.roster.length })}
          </Button>
        }>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Field label={t("search")}>
              <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
            </Field>
            <Field label={t("supervisor")}>
              <select className={selectClass} value={team} onChange={(event) => setTeam(event.target.value)}>
                <option value="">{t("allPods", { count: inventory.pods.length })}</option>
                {inventory.pods.map((row) => <option key={row.id} value={row.teamId}>{t("reports", { name: row.name, count: row.reports })}</option>)}
              </select>
            </Field>
            <Field label={t("phase")}>
              <select className={selectClass} value={phase} onChange={(event) => setPhase(event.target.value)}>
                <option value="">{t("allPhases")}</option>
                {phases.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label={t("shift")}>
              <select className={selectClass} value={shift} onChange={(event) => setShift(event.target.value)}>
                <option value="">{t("allShifts")}</option>
                {shifts.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
          <Table headers={rosterHeaders} rows={roster.slice(0, 50).map(rosterRow)} />
          {roster.length > 50 && (
            <details className="mt-4">
              <summary className="mb-3 cursor-pointer text-sm">{t("moreWorkers", { count: roster.length - 50 })}</summary>
              <Table headers={rosterHeaders} rows={roster.slice(50).map(rosterRow)} />
            </details>
          )}
          <p className="mt-3 text-sm text-slate-600">{t("showingRoster", { visible: roster.length, total: inventory.roster.length })}</p>
        </Panel>
      </TabsContent>
      <TabsContent value="pods">
        <div className="space-y-4">
          <Panel title={t("leadership", { count: inventory.leads.length })}>
            <div className="grid gap-3 md:grid-cols-2">
              {inventory.leads.map((row) => (
                <div key={row.id} className="rounded-lg bg-slate-50 p-4 text-sm">
                  <h3 className="font-semibold">{row.name}</h3>
                  <p>{row.title}</p>
                  <p>{t("span", { location: row.location, count: row.spanOfControl })}</p>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title={t("pods", { count: inventory.pods.length })}>
            <div className="grid gap-3 md:grid-cols-2">
              {inventory.pods.map((row) => (
                <div key={row.id} className="rounded-lg bg-slate-50 p-4 text-sm">
                  <h3 className="font-semibold">{row.name}</h3>
                  <p>{row.team}</p>
                  <p>{t("podStats", { reports: row.reports, quota: row.qaQuota, production: row.productionFte * 100 })}</p>
                  <p>{t("podAttainment", { value: format(row.attainment) })}</p>
                  <details className="mt-2">
                    <summary className="cursor-pointer">{t("viewPod", { count: row.reports })}</summary>
                    <ul className="mt-2 space-y-1">{inventory.roster.filter((person) => person.teamId === row.teamId)
                      .map((person) => <li key={person.id}>{`${person.name} (${person.id}) · ${person.queueName}`}</li>)}</ul>
                  </details>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </TabsContent>
      <TabsContent value="archetypes">
        <Panel title={t("archetypesTitle")} action={csvButton("archetypes")}>
          <Table headers={archetypeHeaders} rows={archetypes.map(archetypeRow)} />
        </Panel>
      </TabsContent>
      <TabsContent value="queues">
        <Panel title={t("queuesTitle")} action={csvButton("queues")}>
          <p className="mb-3 text-sm text-slate-600">{t("demandSummary", { demand: format(demand), fte: format(fte) })}</p>
          <Table headers={queueHeaders} rows={queues.map(queueRow)} />
        </Panel>
      </TabsContent>
      <TabsContent value="exports">
        <Panel title={t("lineage")}>
          <p className="mb-3 text-sm text-slate-600">{t("source")}</p>
          <div className="flex flex-wrap gap-2">
            {csvButton("roster")}{csvButton("archetypes")}{csvButton("queues")}
            <Button asChild variant="outline"><a href={exportDataset}>{t("download.dataset")}</a></Button>
          </div>
        </Panel>
      </TabsContent>
    </Tabs>
    </>
  );
}
