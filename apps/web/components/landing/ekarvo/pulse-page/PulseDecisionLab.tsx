"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { evaluateLab, type LabApprovals, type LabBase, type LabParams } from "@/lib/pulse/decision-lab";
import { DemoLink } from "@/components/landing/ekarvo/editorial/Editorial";

// Calibrated Pulse portfolio scenario grounded in validated evaluateLab engine
const LAB_PARAMS: LabParams = {
  headcount: 14,
  hours: 37.5,
  shrink: 0.12,
  rate: 20,
  volume: 6840,
  backlog: 155,
  unitCost: 26,
  donorPool: 4,
  pto: 4,
  referencePto: 4,
};

const LAB_BASE: LabBase = {
  capacity: 2240,
  demand: 2871,
  reworkUnits: 0,
  totalCost: 62000,
  revenue: 96000,
};

const LAB_APPROVALS: LabApprovals = {
  staff: 0,
  overtime: 0,
  capacityUnits: 0,
  directCost: 0,
  reworkUnits: 0,
  qualityCost: 0,
};

type ResponseId = "reallocate" | "overtime" | "schedule" | "hybrid";

const RESPONSES: readonly {
  id: ResponseId;
  label: string;
  desc: string;
  scenario: { staff: number; overtime: number; scheduleShiftUnits: number; hybridAutomationUnits: number };
  staffMove: string;
  scheduleNote: string;
  hybridNote: string;
}[] = [
  {
    id: "reallocate",
    label: "Reallocate qualified capacity",
    desc: "Move 2 certified operators from protected Claims South pool while honoring donor floor.",
    scenario: { staff: 2, overtime: 0, scheduleShiftUnits: 0, hybridAutomationUnits: 0 },
    staffMove: "+2 certified staff transferred",
    scheduleNote: "All filing cutoffs unchanged (17:00 IST)",
    hybridNote: "Manual review across all items",
  },
  {
    id: "overtime",
    label: "Add overtime",
    desc: "Approve +2 targeted overtime hours on primary queue; donor team keeps 100% of original pool.",
    scenario: { staff: 0, overtime: 2, scheduleShiftUnits: 0, hybridAutomationUnits: 0 },
    staffMove: "0 donor transfers · +2h targeted OT",
    scheduleNote: "Same-day SLA preserved at 1.5x labor cost",
    hybridNote: "Human-led overtime coverage",
  },
  {
    id: "schedule",
    label: "Adjust the delivery schedule",
    desc: "Transfer 1 certified operator and phase 240 low-urgency follow-ups into Friday morning window.",
    scenario: { staff: 1, overtime: 0, scheduleShiftUnits: 240, hybridAutomationUnits: 0 },
    staffMove: "+1 certified staff transferred",
    scheduleNote: "240 non-urgent items re-phased to Friday",
    hybridNote: "Donor buffer stays +36% above protected floor",
  },
  {
    id: "hybrid",
    label: "Evaluate hybrid delivery",
    desc: "Pair 2 flex operators with Drive straight-through verification on routine items.",
    scenario: { staff: 2, overtime: 0, scheduleShiftUnits: 0, hybridAutomationUnits: 314 },
    staffMove: "+2 flex staff · Drive straight-through rules",
    scheduleNote: "All 2,871 items cleared inside cutoff",
    hybridNote: "Automated checks handle deterministic matches",
  },
] as const;

export function PulseDecisionLab() {
  const [selectedId, setSelectedId] = useState<ResponseId>("reallocate");
  const [leaveResponse, setLeaveResponse] = useState<"reassign" | "overtime">("reassign");
  const prefersReduced = useReducedMotion() ?? false;

  const current = RESPONSES.find((r) => r.id === selectedId) ?? RESPONSES[0]!;

  const evaluation = evaluateLab(LAB_PARAMS, LAB_BASE, LAB_APPROVALS, {
    donor: "eligible",
    staff: current.scenario.staff,
    overtime: current.scenario.overtime,
  });

  const addedFromHybridOrSchedule = current.scenario.scheduleShiftUnits + current.scenario.hybridAutomationUnits;
  const effectiveGap = Math.max(0, Math.round(evaluation.result.gap - addedFromHybridOrSchedule));
  const coveredCapacity = Math.min(
    Math.round(evaluation.result.demand),
    Math.round(evaluation.result.capacity + current.scenario.hybridAutomationUnits),
  );
  const effectiveDemand = Math.round(evaluation.result.demand - current.scenario.scheduleShiftUnits);
  const serviceRiskPct = ((100 * effectiveGap) / Math.max(1, effectiveDemand)).toFixed(1);
  const incrementalCost =
    evaluation.incrementalCost + (current.scenario.hybridAutomationUnits > 0 ? 1150 : 0);
  const contributionDelta =
    current.id === "hybrid"
      ? "+₹4,820 net gain"
      : incrementalCost === 0
        ? "₹0 extra cash cost"
        : `+$${incrementalCost.toLocaleString()} incremental`;

  const movedUnits = Math.round(evaluation.result.capacity - evaluation.baseline.capacity + current.scenario.hybridAutomationUnits);

  return (
    <section
      className="ek-band-forest"
      id="workflow-example"
      aria-labelledby="decision-lab-heading"
    >
      <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem 2rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#98C8B8" }}>
              PULSE DECISION LAB
            </span>
            <h2 id="decision-lab-heading" style={{ marginTop: "0.45rem", marginBottom: "0.45rem" }}>
              See the consequences before making the decision.
            </h2>
            <p style={{ margin: 0, maxWidth: "56ch" }}>
              Compare operational responses against validated demand, donor protection limits, service exposure and contribution before approving any move.
            </p>
          </div>
          <Link
            href="/landing/demo#operations"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "#8FE2C4",
              fontWeight: 620,
              fontSize: "0.95rem",
              textDecoration: "none",
            }}
          >
            <span>Run the full capacity simulation</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {/* Main Scenario Laboratory */}
        <div
          style={{
            background: "#FFFFFF",
            color: "#0D2622",
            borderRadius: 12,
            border: "1px solid #C5D4CC",
            boxShadow: "0 30px 70px rgba(3, 12, 10, 0.45)",
            overflow: "hidden",
          }}
        >
          <div className="pd-split-sidebar" style={{ padding: "clamp(1.1rem, 2.5vw, 1.75rem)" }}>
            {/* Left 4 Response Controls */}
            <div style={{ display: "grid", gap: "0.65rem" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Choose operational response
              </div>
              {RESPONSES.map((opt) => {
                const selected = opt.id === current.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedId(opt.id)}
                    style={{
                      padding: "0.85rem 0.95rem",
                      borderRadius: 9,
                      border: `1.5px solid ${selected ? "#0B6158" : "#DCE4DE"}`,
                      background: selected ? "#ECF5F1" : "#FAFBF9",
                      textAlign: "left",
                      cursor: "pointer",
                      display: "grid",
                      gap: "0.25rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.9375rem", color: "#0D2622" }}>{opt.label}</strong>
                      {selected && <CheckCircle2 size={16} color="#0B6158" aria-hidden="true" />}
                    </div>
                    <span style={{ fontSize: "0.8rem", color: "#45584F", lineHeight: 1.4 }}>{opt.desc}</span>
                  </button>
                );
              })}

              <div
                style={{
                  marginTop: "0.25rem",
                  padding: "0.75rem 0.85rem",
                  borderRadius: 8,
                  background: "#F5F8F6",
                  border: "1px solid #DCE4DE",
                  fontSize: "0.8rem",
                  color: "#102F29",
                  display: "flex",
                  gap: "0.45rem",
                  alignItems: "flex-start",
                }}
              >
                <ShieldCheck size={16} color="#0B6158" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>
                  Donor guardrail enforced: <b>{Math.round(evaluation.donor.remainingCapacity)} u</b> remaining against{" "}
                  <b>{Math.round(evaluation.donor.protectedDemand)} u</b> protected minimum.
                </span>
              </div>
            </div>

            {/* Right Synchronized Visual & Consequences Panel */}
            <div style={{ display: "grid", gap: "1rem" }}>
              {/* Animated Capacity Flow Between Donor Pool & Receiving Queue */}
              <div
                style={{
                  padding: "1rem 1.15rem",
                  borderRadius: 10,
                  border: "1px solid #DCE4DE",
                  background: "#FAFBF9",
                  display: "grid",
                  gap: "0.8rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>
                    Capacity flow &amp; queue coverage
                  </strong>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#0B6158" }}>
                    {current.staffMove} · {current.scheduleNote}
                  </span>
                </div>

                {/* SVG Animated Transfer Flow */}
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 120px minmax(0, 1fr)", alignItems: "center", gap: "0.65rem" }}>
                  <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #C5D4CC" }}>
                    <div style={{ fontSize: "0.74rem", color: "#45584F", fontWeight: 600 }}>Donor pool · Claims South</div>
                    <strong style={{ display: "block", fontSize: "1.12rem", color: "#0D2622", marginTop: "0.15rem" }}>
                      {Math.round(evaluation.donor.remainingCapacity)} u available
                    </strong>
                    <span style={{ fontSize: "0.74rem", color: evaluation.donor.gap === 0 ? "#0B6158" : "#7D4B10" }}>
                      Protected floor: {Math.round(evaluation.donor.protectedDemand)} u
                    </span>
                  </div>

                  <div style={{ textAlign: "center", display: "grid", justifyItems: "center", gap: "0.2rem" }}>
                    <motion.div
                      key={current.id}
                      initial={prefersReduced ? false : { x: -16, opacity: 0.4 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                        padding: "0.28rem 0.6rem",
                        borderRadius: 999,
                        background: "#0D2622",
                        color: "#8FE2C4",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                      }}
                    >
                      <span>+{movedUnits} u</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </motion.div>
                    <span style={{ fontSize: "0.7rem", color: "#45584F" }}>{current.hybridNote}</span>
                  </div>

                  <div style={{ padding: "0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158" }}>
                    <div style={{ fontSize: "0.74rem", color: "#45584F", fontWeight: 600 }}>Receiving queue · Primary</div>
                    <strong style={{ display: "block", fontSize: "1.12rem", color: "#0D2622", marginTop: "0.15rem" }}>
                      {coveredCapacity.toLocaleString()} / {effectiveDemand.toLocaleString()} u
                    </strong>
                    <span style={{ fontSize: "0.74rem", color: effectiveGap === 0 ? "#0B6158" : "#7D4B10", fontWeight: 650 }}>
                      {effectiveGap === 0 ? "0 u uncovered" : `${effectiveGap} u remaining`}
                    </span>
                  </div>
                </div>

                {/* Live Capacity Bar */}
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  <div style={{ height: 14, borderRadius: 7, background: "#E2EAE5", overflow: "hidden", display: "flex" }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.round((LAB_BASE.capacity / effectiveDemand) * 100))}%`,
                        background: "#0D4B43",
                        transition: "width 380ms ease",
                      }}
                    />
                    <div
                      style={{
                        width: `${Math.max(0, Math.min(100, Math.round(((coveredCapacity - LAB_BASE.capacity) / effectiveDemand) * 100)))}%`,
                        background: "#459B82",
                        transition: "width 380ms ease",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#45584F" }}>
                    <span>Baseline capacity: {LAB_BASE.capacity.toLocaleString()} u</span>
                    <span>Added cover: +{movedUnits} u</span>
                    <span>Uncovered: {effectiveGap} u</span>
                  </div>
                </div>
              </div>

              {/* 4 Simultaneous Outcome Metrics */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem" }}>
                <div style={{ padding: "0.8rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                  <div style={{ fontSize: "0.75rem", color: "#45584F" }}>Remaining workload</div>
                  <strong style={{ fontSize: "1.3rem", color: effectiveGap > 180 ? "#7D4B10" : "#0D2622" }}>
                    {effectiveGap} u
                  </strong>
                </div>
                <div style={{ padding: "0.8rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                  <div style={{ fontSize: "0.75rem", color: "#45584F" }}>Service exposure</div>
                  <strong style={{ fontSize: "1.3rem", color: Number(serviceRiskPct) > 8 ? "#7D4B10" : "#0B6158" }}>
                    {serviceRiskPct}%
                  </strong>
                </div>
                <div style={{ padding: "0.8rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                  <div style={{ fontSize: "0.75rem", color: "#45584F" }}>Modeled margin</div>
                  <strong style={{ fontSize: "1.3rem", color: "#0D2622" }}>
                    {evaluation.result.margin.toFixed(1)}%
                  </strong>
                </div>
                <div style={{ padding: "0.8rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #B9DCCE" }}>
                  <div style={{ fontSize: "0.75rem", color: "#45584F" }}>Commercial effect</div>
                  <strong style={{ fontSize: "1.05rem", color: "#0B6158" }}>{contributionDelta}</strong>
                </div>
              </div>

              {/* Integrated Unexpected Leave Check (#leave preserved for interactive check & E2E parity) */}
              <div
                id="leave"
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: 9,
                  background: "#F5F8F6",
                  border: "1px solid #DCE4DE",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem 1.25rem",
                }}
              >
                <div style={{ maxWidth: "36rem" }}>
                  <strong style={{ display: "block", fontSize: "0.875rem", color: "#0D2622" }}>
                    Unexpected leave stress check (240 u shortfall)
                  </strong>
                  <span style={{ fontSize: "0.8rem", color: "#45584F" }}>
                    {leaveResponse === "reassign"
                      ? "Reassigning qualified staff covers all 240 units while donor team keeps 60 spare units."
                      : "Overtime adds ₹3,600 and covers 180 units — leaving the donor team untouched."}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    aria-pressed={leaveResponse === "reassign"}
                    onClick={() => setLeaveResponse("reassign")}
                    style={{
                      minHeight: 40,
                      padding: "0.4rem 0.75rem",
                      borderRadius: 6,
                      border: `1px solid ${leaveResponse === "reassign" ? "#0B6158" : "#C5D4CC"}`,
                      background: leaveResponse === "reassign" ? "#0D2622" : "#FFFFFF",
                      color: leaveResponse === "reassign" ? "#FFFFFF" : "#102F29",
                      fontSize: "0.8rem",
                      fontWeight: 620,
                      cursor: "pointer",
                    }}
                  >
                    Reassign qualified staff
                  </button>
                  <button
                    type="button"
                    aria-pressed={leaveResponse === "overtime"}
                    onClick={() => setLeaveResponse("overtime")}
                    style={{
                      minHeight: 40,
                      padding: "0.4rem 0.75rem",
                      borderRadius: 6,
                      border: `1px solid ${leaveResponse === "overtime" ? "#0B6158" : "#C5D4CC"}`,
                      background: leaveResponse === "overtime" ? "#0D2622" : "#FFFFFF",
                      color: leaveResponse === "overtime" ? "#FFFFFF" : "#102F29",
                      fontSize: "0.8rem",
                      fontWeight: 620,
                      cursor: "pointer",
                    }}
                  >
                    Use six hours of overtime
                  </button>
                  <strong
                    aria-live="polite"
                    style={{
                      fontSize: "0.875rem",
                      color: leaveResponse === "overtime" ? "#7D4B10" : "#0B6158",
                      paddingLeft: "0.25rem",
                    }}
                  >
                    {leaveResponse === "overtime" ? "60 units still uncovered" : "240 units covered"}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Private Demo Strip at base of Lab */}
          <div
            style={{
              padding: "1rem clamp(1.1rem, 2.5vw, 1.75rem)",
              background: "#EFF5F2",
              borderTop: "1px solid #C5D4CC",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}
          >
            <strong style={{ fontSize: "1rem", color: "#0D2622" }}>
              Test these calculations against your own queues, donor constraints and commercial terms.
            </strong>
            <DemoLink product="pulse" />
          </div>
        </div>
      </div>
    </section>
  );
}
