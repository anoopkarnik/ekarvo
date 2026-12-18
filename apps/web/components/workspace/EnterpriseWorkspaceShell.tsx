"use client";

import React, { useMemo, useState } from "react";
import { WorkspaceSearch } from "./WorkspaceSearch";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  GitBranch,
  Inbox,
  Layers,
  MessageSquareText,
  Play,
  ShieldCheck,
} from "lucide-react";
import {
  answerGroundedWorkspaceQuery,
  decisionHref,
  buildAuthorizedCommands,
  type EnterpriseWorkspaceSnapshot,
} from "@/lib/ekarvo/workspace-helpers";

export function EnterpriseWorkspaceShell({
  snapshot,
}: {
  snapshot: EnterpriseWorkspaceSnapshot;
}) {
  const [askInput, setAskInput] = useState("");
  const [askResult, setAskResult] = useState(() =>
    answerGroundedWorkspaceQuery(snapshot, "pending decisions"),
  );
  const [selectedReplayId, setSelectedReplayId] = useState<string | null>(
    snapshot.replayTimeline[0]?.id ?? null,
  );

  const authorizedCommands = useMemo(
    () => buildAuthorizedCommands(snapshot),
    [snapshot],
  );
  const selectedReplay =
    snapshot.replayTimeline.find((r) => r.id === selectedReplayId) ??
    snapshot.replayTimeline[0] ??
    null;

  function handleAskSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAskResult(answerGroundedWorkspaceQuery(snapshot, askInput));
  }

  return (
    <div className="min-h-screen bg-[#091519] text-[#eaf7f3]">
      <header className="sticky top-0 z-20 border-b border-emerald-200/15 bg-[#0c1d24]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300/35 bg-emerald-400/10 font-mono text-lg text-emerald-200">
              ≋
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                  Ekarvo Enterprise Home
                </p>
                {snapshot.isSeededDemo && (
                  <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                    Seeded Environment
                  </span>
                )}
              </div>
              <h1 className="text-lg font-semibold text-white">
                {snapshot.userName || snapshot.userEmail}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <WorkspaceSearch entries={authorizedCommands} label="Search & Jump"
              context="Visible accounts, decisions and destinations"
              empty="No matching destinations in this workspace." />
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/25 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-950/60"
            >
              <Play className="h-3.5 w-3.5" />
              Experience Studio
            </Link>

            {snapshot.hasPulseAccess && (
              <Link
                href="/pulse"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#97e8d0] px-4 py-2 text-xs font-semibold text-[#092e29] hover:bg-[#b7f3da]"
              >
                Open Ekarvo Pulse
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {/* KPI / Suite Launcher Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-5">
            <p className="text-xs font-medium text-emerald-300 uppercase">
              Authorized Accounts
            </p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {snapshot.accounts.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Scoped via Pulse account &amp; team grants
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-5">
            <p className="text-xs font-medium text-emerald-300 uppercase">
              Decision Inbox
            </p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {snapshot.decisionInbox.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Open decisions across visible accounts
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-5">
            <p className="text-xs font-medium text-emerald-300 uppercase">
              Outcome Replay Records
            </p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {snapshot.replayTimeline.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Signal-to-verification ledger chains
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-5">
            <p className="text-xs font-medium text-emerald-300 uppercase">
              Drive Outcome Contracts
            </p>
            <p className="mt-2 text-lg font-semibold text-amber-200">
              Controlled Preview
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Exception &amp; approval routing bound to Pulse rules
            </p>
          </div>
        </section>

        {/* Decision Inbox + Notifications */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-emerald-300" />
                <h2 className="text-base font-semibold text-white">
                  Governed Decision Inbox
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Separation-of-duties enforced server-side
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {snapshot.decisionInbox.length === 0 ? (
                <p className="rounded-xl border border-dashed border-emerald-200/20 p-5 text-sm text-slate-400">
                  No open interventions are visible with your current access.
                </p>
              ) : (
                snapshot.decisionInbox.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-emerald-200/15 bg-[#091519] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-white">
                          {item.scenarioName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.accountName} ({item.accountCode}) · {item.workflow}
                        </p>
                      </div>
                      <span className="rounded bg-emerald-400/15 px-2.5 py-0.5 font-mono text-xs text-emerald-200">
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">
                      {item.status === "COMPLETED" && item.isOwner
                        ? "Blocked from self-verification: requires another independent Outcome Reviewer."
                        : item.canApprove
                          ? "Review approval requirements in Decision history."
                          : "Open Pulse ledger to inspect scenario parameters and evidence."}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{item.resultSummary}</span>
                      <Link
                        href={decisionHref(item)}
                        className="font-medium text-emerald-200 hover:underline"
                      >
                        Review in Pulse →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-300" />
              <h2 className="text-base font-semibold text-white">
                Notification Center
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {snapshot.notifications.length === 0 ? (
                <p className="rounded-xl border border-dashed border-emerald-200/20 p-5 text-sm text-slate-400">
                  No decision notifications in this scope.
                </p>
              ) : (
                snapshot.notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    className="block rounded-xl border border-emerald-200/15 bg-[#091519] p-3.5 transition hover:border-emerald-300/40"
                  >
                    <p className="text-xs font-semibold text-emerald-200">
                      {n.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">{n.detail}</p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* P1 Signature: Operational Digital Twin + Decision-to-Outcome Replay */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-300" />
              <h2 className="text-base font-semibold text-white">
                Account commitments
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Service targets and open interventions for the selected organization.
            </p>
            <div className="mt-4 grid gap-3">
              {snapshot.accounts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-emerald-200/20 p-5 text-sm text-slate-400">
                  No BPO client accounts linked yet. Visit Experience Studio to
                  demonstrate Meridian Healthcare.
                </p>
              ) : (
                snapshot.accounts.map((acc) => (
                  <div
                    key={acc.accountId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/15 bg-[#091519] p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {acc.name}{" "}
                        <span className="font-mono text-xs text-emerald-300">
                          ({acc.code})
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">
                        {acc.vertical} · SLA Target {acc.targetSla}% · Grant:{" "}
                        {acc.role}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="text-emerald-200">
                        {acc.activeInterventions === null ? "Ledger restricted" :
                        `${acc.activeInterventions} active · ${acc.verifiedOutcomes} verified`}
                      </p>
                      {acc.fenced && (
                        <span className="text-amber-300">Fenced scope</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-emerald-300" />
              <h2 className="text-base font-semibold text-white">
                Decision-to-Outcome Replay
              </h2>
            </div>
            {snapshot.replayTimeline.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-emerald-200/20 p-5 text-sm text-slate-400">
                No replay chains recorded yet for this account scope.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {snapshot.replayTimeline.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedReplayId(item.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs ${
                        selectedReplay?.id === item.id
                          ? "border-emerald-300 bg-emerald-400/20 text-white"
                          : "border-emerald-200/20 text-slate-300"
                      }`}
                    >
                      {item.accountCode}: {item.scenarioName}
                    </button>
                  ))}
                </div>
                {selectedReplay && (
                  <ol className="space-y-2 rounded-xl border border-emerald-200/15 bg-[#091519] p-4 text-xs">
                    <li className="flex items-center gap-2 text-slate-200">
                      <Activity className="h-3.5 w-3.5 text-emerald-300" />
                      <strong>1. Signal Baseline:</strong>{" "}
                      {selectedReplay.baselineSummary}
                    </li>
                    <li className="flex items-center gap-2 text-slate-200">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                      <strong>2. Simulated Result:</strong>{" "}
                      {selectedReplay.resultSummary}
                    </li>
                    <li className="flex items-center gap-2 text-slate-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      <strong>3. Governance Status:</strong>{" "}
                      {selectedReplay.status} ({selectedReplay.workflow})
                    </li>
                  </ol>
                )}
              </div>
            )}
          </div>
        </section>

        {/* P1 Signature: Ask Ekarvo Grounded Evidence Panel */}
        <section className="rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-6">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-emerald-300" />
            <h2 className="text-base font-semibold text-white">
              Ask Ekarvo · Grounded Operational Evidence
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Search this workspace snapshot for approvals, reviews or service targets. Open a result to check the current record.
          </p>
          <form onSubmit={handleAskSubmit} className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              aria-label="Ask about operational evidence"
              placeholder="e.g. What decisions are pending verification? or Show account SLAs"
              className="min-w-[260px] flex-1 rounded-lg border border-emerald-200/25 bg-[#091519] px-3 py-2 text-sm text-white outline-none focus:border-emerald-300"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#97e8d0] px-4 py-2 text-xs font-semibold text-[#092e29] hover:bg-[#b7f3da]"
            >
              Query Evidence
            </button>
          </form>
          <div className="mt-4 rounded-xl border border-emerald-200/15 bg-[#091519] p-4">
            <p role="status" className="text-sm text-white">{askResult.answer}</p>
            {askResult.citations.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2 text-[11px] text-emerald-200">
                {askResult.citations.map((cite, index) => (
                  <li
                    key={askResult.links?.[index] ?? cite}
                    className="rounded border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5"
                  >
                    {askResult.links?.[index] ? <Link className="underline underline-offset-4" href={askResult.links[index]}>{cite}</Link> : cite}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

    </div>
  );
}
