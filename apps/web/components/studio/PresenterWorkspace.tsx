"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  LogOut,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  AUDIENCE_PRESETS,
  type AudienceTrack,
  type DemoPersonaRole,
} from "@/lib/studio/scenarios";

type ForecastSnapshot = {
  demand: number | null;
  requiredHours: number | null;
  plannedHours: number | null;
  gapHours: number | null;
  gapUnits: number | null;
};

export function PresenterWorkspace({
  initialAudience,
  prospectName,
  allowedPersonas,
  expiresAt,
  inviteToken,
  baselineForecast,
  stabilizedForecast,
  isAuthorizedPresenter,
}: {
  initialAudience: AudienceTrack;
  prospectName: string;
  allowedPersonas: readonly DemoPersonaRole[];
  expiresAt: number;
  inviteToken?: string;
  baselineForecast: ForecastSnapshot;
  stabilizedForecast: ForecastSnapshot;
  isAuthorizedPresenter: boolean;
}) {
  const [audience, setAudience] = useState<AudienceTrack>(initialAudience);
  const [activePersona, setActivePersona] = useState<DemoPersonaRole>(
    allowedPersonas[0] ?? "OPS_DIRECTOR",
  );
  const [sceneIndex, setSceneIndex] = useState(0);
  const [checkpointSimulated, setCheckpointSimulated] = useState(false);

  const preset = AUDIENCE_PRESETS[audience];
  const scene = preset.scenes[sceneIndex] ?? preset.scenes[0]!;
  const activeForecast = checkpointSimulated
    ? stabilizedForecast
    : baselineForecast;

  // Exchange ?invite= query token into an HttpOnly cookie cleanly and remove token from browser URL bar.
  useEffect(() => {
    if (!inviteToken) return;
    let active = true;
    fetch("/api/studio/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: inviteToken }),
    })
      .then(() => {
        if (active && typeof window !== "undefined") {
          window.history.replaceState(null, "", "/studio/present");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [inviteToken]);

  async function exitStudio() {
    await fetch("/api/studio/session", { method: "DELETE" }).catch(() => {});
    window.location.href = isAuthorizedPresenter ? "/studio" : "/landing";
  }

  const remainingMinutes = Math.max(
    1,
    Math.round((expiresAt - Date.now()) / 60_000),
  );

  return (
    <div className="min-h-screen bg-[#091519] text-[#eaf7f3]">
      <header className="border-b border-emerald-200/15 bg-[#0c1d24]/95 px-6 py-3.5 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/35 bg-emerald-400/10 font-mono text-emerald-200">
              ≋
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {prospectName}
                </span>
                <span className="rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                  MERIDIAN SYNTHETIC · ISOLATED
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Tier 2 Experience Studio · Session valid ~{remainingMinutes}m
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-lg border border-emerald-200/20 bg-[#091519] p-1"
              role="group"
              aria-label="Persona lens switcher"
            >
              {allowedPersonas.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setActivePersona(role)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    activePersona === role
                      ? "bg-[#97e8d0] text-[#092e29]"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {role.replace("_", " ")}
                </button>
              ))}
            </div>

            {isAuthorizedPresenter && (
              <select
                aria-label="Presenter audience track"
                value={audience}
                onChange={(e) => {
                  setAudience(e.target.value as AudienceTrack);
                  setSceneIndex(0);
                  setCheckpointSimulated(false);
                }}
                className="rounded-lg border border-emerald-200/25 bg-[#091519] px-2.5 py-1.5 text-xs text-white"
              >
                {Object.values(AUDIENCE_PRESETS).map((item) => (
                  <option key={item.track} value={item.track}>
                    Track: {item.track}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setCheckpointSimulated(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/25 px-3 py-1.5 text-xs font-medium text-emerald-100 hover:bg-emerald-950/60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={exitStudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/25 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-emerald-950/60"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-200/15 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase">
              {preset.label} · Perspective: {activePersona.replace("_", " ")}
            </p>
            <p className="mt-1 text-sm text-slate-300">{preset.focusSummary}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {preset.scenes.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSceneIndex(idx)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  sceneIndex === idx
                    ? "border-emerald-300 bg-emerald-400/20 text-white"
                    : "border-emerald-200/20 text-slate-300 hover:text-white"
                }`}
              >
                {idx + 1}. {item.pillar}
              </button>
            ))}
          </div>
        </div>

        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-200/20 bg-[#0e2229]/90 p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-emerald-400/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                EKARVO {scene.product}
              </span>
              <span
                className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                  scene.maturityLabel === "Validated Core"
                    ? "bg-sky-400/15 text-sky-200"
                    : scene.maturityLabel === "Controlled Preview"
                      ? "bg-amber-400/15 text-amber-200"
                      : "bg-purple-400/15 text-purple-200"
                }`}
              >
                {scene.maturityLabel}
              </span>
            </div>

            <h1 className="mt-4 text-3xl leading-tight font-semibold text-white">
              {scene.headline}
            </h1>
            <p className="mt-3 text-base text-slate-300">{scene.narrative}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {scene.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-emerald-200/15 bg-[#091519]/90 p-4"
                >
                  <p className="text-xs text-slate-400">{kpi.label}</p>
                  <p className="mt-1 text-xl font-semibold text-white">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-200/80">
                    {kpi.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-emerald-200/15 pt-5">
              <button
                type="button"
                onClick={() => setCheckpointSimulated((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#97e8d0] px-4 py-2.5 text-sm font-semibold text-[#092e29] transition hover:bg-[#b7f3da]"
              >
                {checkpointSimulated ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Checkpoint Applied — Toggle to Baseline
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="h-4 w-4" />
                    {scene.checkpointLabel}
                  </>
                )}
              </button>
              <span className="text-xs text-slate-400">{scene.evidenceNote}</span>
            </div>
          </div>

          <aside className="space-y-4 rounded-2xl border border-emerald-200/20 bg-[#0e2229]/90 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-[0.12em] text-emerald-300 uppercase">
                Canonical Pulse Engine Readout
              </p>
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/15 bg-[#091519] px-4 py-3">
                <span className="text-sm text-slate-300">Total Queue Demand</span>
                <span className="font-mono text-base font-semibold text-white">
                  {activeForecast.demand?.toLocaleString() ?? "—"} units
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/15 bg-[#091519] px-4 py-3">
                <span className="text-sm text-slate-300">Required Capacity</span>
                <span className="font-mono text-base font-semibold text-white">
                  {activeForecast.requiredHours?.toFixed(1) ?? "—"} hrs
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/15 bg-[#091519] px-4 py-3">
                <span className="text-sm text-slate-300">
                  Net Available Hours (Overlap-Safe)
                </span>
                <span className="font-mono text-base font-semibold text-emerald-200">
                  {activeForecast.plannedHours?.toFixed(1) ?? "—"} hrs
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/15 bg-[#091519] px-4 py-3">
                <span className="text-sm text-slate-300">Projected Hour Gap</span>
                <span
                  className={`font-mono text-base font-semibold ${
                    (activeForecast.gapHours ?? 0) > 10
                      ? "text-amber-300"
                      : "text-emerald-300"
                  }`}
                >
                  {activeForecast.gapHours?.toFixed(1) ?? "0.0"} hrs
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/15 bg-[#091519]/80 p-4 text-xs text-slate-300">
              <p className="font-semibold text-emerald-200">
                Active Governance Guard ({activePersona.replace("_", " ")})
              </p>
              <p className="mt-1">
                {activePersona === "FINANCE_CONTROLLER"
                  ? "Finance Controller attestation active: period close and margin floor verification enabled without operational shift-edit overlap."
                  : activePersona === "OUTCOME_REVIEWER"
                    ? "Outcome Reviewer active: verifies COMPLETED -> VERIFIED transitions independently (approver self-verification blocked)."
                    : activePersona === "SUPERVISOR"
                      ? "Supervisor desk active: intraday reallocation and coaching assignment within approved roster ceiling."
                      : "Operations Director active: approves multi-queue rebalance proposals; empirical closure still routes to Outcome Reviewer."}
              </p>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
