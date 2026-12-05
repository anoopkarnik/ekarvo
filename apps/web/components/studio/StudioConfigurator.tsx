"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Play, ShieldAlert, Trash2 } from "lucide-react";
import type { AudienceTrack, DemoPersonaRole } from "@/lib/studio/scenarios";
import type { StudioLinkRecord } from "@/lib/studio/access";

const TRACKS: { value: AudienceTrack; label: string }[] = [
  { value: "CEO", label: "CEO — Portfolio & Outcome Assurance" },
  { value: "COO", label: "COO — Capacity, Leave & SLA Fidelity" },
  { value: "CFO", label: "CFO — Commercial Margin & Controller Close" },
  { value: "CIO", label: "CIO — Four-Tier Architecture & Security" },
  { value: "BPO_LEADER", label: "Service Delivery — Queues & Coaching" },
];

const PERSONAS: { value: DemoPersonaRole; label: string }[] = [
  { value: "OPS_DIRECTOR", label: "Operations Director" },
  { value: "FINANCE_CONTROLLER", label: "Finance Controller" },
  { value: "OUTCOME_REVIEWER", label: "Outcome Reviewer" },
  { value: "SUPERVISOR", label: "Queue Supervisor" },
];

export function StudioConfigurator({
  initialLinks,
  presenterEmail,
}: {
  initialLinks: StudioLinkRecord[];
  presenterEmail: string;
}) {
  const [links, setLinks] = useState<StudioLinkRecord[]>(initialLinks);
  const [prospectName, setProspectName] = useState("Meridian Executive Briefing");
  const [audience, setAudience] = useState<AudienceTrack>("COO");
  const [ttlMinutes, setTtlMinutes] = useState<number>(120);
  const [allowedPersonas, setAllowedPersonas] = useState<DemoPersonaRole[]>([
    "OPS_DIRECTOR",
    "FINANCE_CONTROLLER",
    "OUTCOME_REVIEWER",
    "SUPERVISOR",
  ]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function togglePersona(role: DemoPersonaRole) {
    setAllowedPersonas((prev) =>
      prev.includes(role)
        ? prev.length > 1
          ? prev.filter((item) => item !== role)
          : prev
        : [...prev, role],
    );
  }

  async function issueLink(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/studio/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospectName,
          audience,
          ttlMinutes,
          allowedPersonas,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not issue demonstration link.");
        return;
      }
      setLinks((prev) => [json.record, ...prev]);
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setLatestUrl(`${origin}${json.presentPath}`);
    } catch {
      setError("Network error while creating Studio invitation.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    const res = await fetch(`/api/studio/links/${encodeURIComponent(id)}/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      const now = Date.now();
      setLinks((prev) =>
        prev.map((row) => (row.id === id ? { ...row, revokedAt: now } : row)),
      );
    }
  }

  async function copyUrl() {
    if (!latestUrl) return;
    await navigator.clipboard.writeText(latestUrl).catch(() => {});
    setCopied(true);
  }

  return (
    <div className="min-h-screen bg-[#091519] text-[#eaf7f3]">
      <header className="border-b border-emerald-200/15 bg-[#0c1d24]/90 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/30 bg-emerald-400/10 font-mono text-emerald-200">
              ≋
            </span>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                Ekarvo Experience Studio · Tier 2
              </p>
              <h1 className="text-lg font-semibold text-white">
                Demonstration Control &amp; Scoped Access Manager
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full border border-emerald-300/25 bg-emerald-950/60 px-3 py-1 text-xs text-emerald-200">
              Presenter: {presenterEmail}
            </span>
            <Link
              href={`/studio/present?audience=${audience}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#97e8d0] px-4 py-2 font-medium text-[#092e29] transition hover:bg-[#b7f3da]"
            >
              <Play className="h-4 w-4" />
              Launch Presenter Mode
            </Link>
            <Link
              href="/workspace"
              className="rounded-lg border border-emerald-200/25 px-3 py-2 text-emerald-100 transition hover:bg-emerald-950/60"
            >
              Enterprise Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-12">
        <section className="rounded-2xl border border-emerald-200/20 bg-[#0e2229]/90 p-6 lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-emerald-300 uppercase">
            Journey Composer
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Mint short-lived prospect link
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Prospects open Presenter Mode directly on an isolated synthetic
            Meridian Healthcare scenario — with no audience login screen and zero
            customer tenant access.
          </p>

          <form onSubmit={issueLink} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="studio-prospect"
                className="block text-xs font-medium tracking-wide text-emerald-100 uppercase"
              >
                Prospect / Session Label
              </label>
              <input
                id="studio-prospect"
                value={prospectName}
                onChange={(e) => setProspectName(e.target.value)}
                required
                minLength={2}
                maxLength={120}
                className="mt-1.5 w-full rounded-lg border border-emerald-200/25 bg-[#091519] px-3 py-2 text-sm text-white outline-none focus:border-emerald-300"
              />
            </div>

            <div>
              <label
                htmlFor="studio-audience"
                className="block text-xs font-medium tracking-wide text-emerald-100 uppercase"
              >
                Audience Journey Track
              </label>
              <select
                id="studio-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value as AudienceTrack)}
                className="mt-1.5 w-full rounded-lg border border-emerald-200/25 bg-[#091519] px-3 py-2 text-sm text-white outline-none focus:border-emerald-300"
              >
                {TRACKS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="studio-ttl"
                className="block text-xs font-medium tracking-wide text-emerald-100 uppercase"
              >
                Link Lifetime
              </label>
              <select
                id="studio-ttl"
                value={ttlMinutes}
                onChange={(e) => setTtlMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-emerald-200/25 bg-[#091519] px-3 py-2 text-sm text-white outline-none focus:border-emerald-300"
              >
                <option value={15}>15 minutes (Live call)</option>
                <option value={120}>2 hours (Executive briefing)</option>
                <option value={1440}>24 hours (Review committee)</option>
                <option value={10080}>7 days (Evaluation window)</option>
              </select>
            </div>

            <fieldset>
              <legend className="text-xs font-medium tracking-wide text-emerald-100 uppercase">
                Allowed Persona Lenses in Session
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {PERSONAS.map((persona) => {
                  const active = allowedPersonas.includes(persona.value);
                  return (
                    <button
                      key={persona.value}
                      type="button"
                      onClick={() => togglePersona(persona.value)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                        active
                          ? "border-emerald-300/60 bg-emerald-400/15 text-white"
                          : "border-emerald-200/15 bg-[#091519]/60 text-slate-400"
                      }`}
                    >
                      {persona.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {error && (
              <p className="rounded-lg border border-rose-400/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-lg bg-[#97e8d0] px-4 py-2.5 text-sm font-semibold text-[#092e29] transition hover:bg-[#b7f3da] disabled:opacity-60"
            >
              {creating ? "Minting HMAC invitation..." : "Issue Scoped Demo Link"}
            </button>
          </form>

          {latestUrl && (
            <div className="mt-5 rounded-xl border border-emerald-300/35 bg-emerald-950/50 p-4">
              <p className="text-xs font-semibold text-emerald-200 uppercase">
                Signed Presenter URL Ready
              </p>
              <p className="mt-1 break-all font-mono text-xs text-slate-200">
                {latestUrl}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyUrl}
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300/40 bg-emerald-900/50 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800/60"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy link"}
                </button>
                <a
                  href={latestUrl}
                  className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Presenter View
                </a>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-emerald-200/20 bg-[#0e2229]/90 p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-emerald-300 uppercase">
                Demo Access Manager
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                Issued &amp; Revoked Invitations
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-[#091519] px-3 py-1 text-xs text-emerald-200">
              <ShieldAlert className="h-3.5 w-3.5" />
              Synthetic Isolation Enforced
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {links.length === 0 ? (
              <p className="rounded-xl border border-dashed border-emerald-200/20 p-6 text-center text-sm text-slate-400">
                No Experience Studio links issued yet. Configure a track on the
                left or launch Presenter Mode directly.
              </p>
            ) : (
              links.map((item) => {
                const expired = item.expiresAt <= Date.now();
                const statusLabel = item.revokedAt
                  ? "Revoked"
                  : expired
                    ? "Expired"
                    : "Active";
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200/15 bg-[#091519]/80 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">
                          {item.prospectName}
                        </span>
                        <span className="rounded bg-emerald-400/15 px-2 py-0.5 font-mono text-[11px] text-emerald-200">
                          {item.audience}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            statusLabel === "Active"
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-rose-500/20 text-rose-200"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Scope: {item.tenantScope} · Personas:{" "}
                        {item.allowedPersonas.join(", ")} · Expires{" "}
                        {new Date(item.expiresAt).toLocaleString()}
                      </p>
                    </div>
                    {statusLabel === "Active" && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-950/50 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-900/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke Immediately
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
