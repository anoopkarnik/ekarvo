import { describe, expect, it } from "vitest";
import { reconcileOperatingDemand, type DemandBatch } from "./operating-demand";

const fourDayDueAt = "2026-12-18T03:30:00.000Z";
const batch: DemandBatch = {
  id: "b1",
  queueId: "q1",
  arrivedAt: "2026-12-14T03:30:00.000Z",
  deadline: { kind: "known", dueAt: fourDayDueAt },
  units: 500,
  priority: 1,
  workUnit: "case",
  requiredSkill: "intake",
  minimumProficiency: 2,
};

describe("reconcileOperatingDemand", () => {
  it("does not double-count the 100 itemized units of a 500-unit batch or discard inherited standards", () => {
    const itemDueAt = "2026-12-15T03:30:00.000Z";
    const { demand, issues } = reconcileOperatingDemand({
      batches: [batch],
      items: [
        {
          id: "i1",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 100,
          status: "open",
          deadline: { kind: "known", dueAt: itemDueAt },
        },
      ],
    });
    expect(issues).toEqual([]);
    expect(demand).toMatchObject([
      {
        sourceId: "b1",
        remainingUnits: 400,
        deadline: { dueAt: fourDayDueAt },
      },
      {
        sourceId: "i1",
        remainingUnits: 100,
        deadline: { dueAt: itemDueAt },
        requiredSkill: "intake",
        minimumProficiency: 2,
        priority: 1,
        workUnit: "case",
      },
    ]);
  });

  it("deducts completed and cancelled linked units once when included in batch progress", () => {
    const { demand, issues } = reconcileOperatingDemand({
      batches: [{ ...batch, completedUnits: 120, cancelledUnits: 10 }],
      items: [
        {
          id: "i1",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 40,
          status: "rework",
        },
        {
          id: "i2",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 50,
          status: "completed",
        },
        {
          id: "i3",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 10,
          status: "cancelled",
        },
      ],
    });
    expect(issues).toEqual([]);
    expect(demand).toMatchObject([
      { sourceId: "b1", stage: "received", remainingUnits: 330 },
      { sourceId: "i1", stage: "rework", remainingUnits: 40 },
    ]);
  });

  it("replaces approved units with received units using occurrence identity even when some are already completed", () => {
    const { demand, issues } = reconcileOperatingDemand({
      batches: [
        {
          ...batch,
          units: 200,
          intakeOccurrenceId: "occ1",
          completedUnits: 75,
        },
      ],
      approvedIntake: [
        { ...batch, id: "occ1", arrivedAt: "2026-12-16T03:30:00Z" },
      ],
    });
    expect(issues).toEqual([]);
    expect(demand).toMatchObject([
      {
        sourceId: "b1",
        stage: "received",
        remainingUnits: 125,
        arrivedAt: batch.arrivedAt,
      },
      {
        sourceId: "occ1",
        stage: "approved",
        remainingUnits: 300,
        arrivedAt: "2026-12-16T03:30:00.000Z",
      },
    ]);
  });

  it("distinguishes no deadline and unknown without counting either toward a fabricated cutoff", () => {
    const { demand, issues } = reconcileOperatingDemand({
      batches: [
        { ...batch, deadline: { kind: "none" } },
        {
          ...batch,
          id: "b2",
          deadline: { kind: "unresolved", reason: "Missing source commitment" },
        },
      ],
    });
    expect(demand.map(({ deadline }) => deadline.kind)).toEqual([
      "none",
      "unresolved",
    ]);
    expect(issues).toEqual([
      {
        source: "batch",
        sourceId: "b2",
        code: "UNRESOLVED_DEADLINE",
        message: "Missing source commitment",
      },
    ]);
  });

  it("reports duplicate and cross-queue links without adding those items to demand", () => {
    const item = {
      id: "i1",
      batchId: "b1",
      queueId: "outside",
      arrivedAt: batch.arrivedAt,
      status: "open" as const,
    };
    const { demand, issues } = reconcileOperatingDemand({
      batches: [batch],
      items: [item, { ...item, id: "i2" }, { ...item, id: "i2" }],
    });
    expect(demand.map(({ remainingUnits }) => remainingUnits)).toEqual([500]);
    expect(issues.map(({ code }) => code)).toContain("DUPLICATE_ID");
    expect(issues.map(({ code }) => code)).toContain("INVALID_ITEM_LINK");
  });

  it("reports and corrects a linked item timestamp earlier than the receipt", () => {
    const result = reconcileOperatingDemand({
      batches: [batch],
      items: [
        {
          id: "i1",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: "2026-12-13T00:00:00Z",
          status: "open",
        },
      ],
    });
    expect(
      result.demand.find(({ source }) => source === "item")?.arrivedAt,
    ).toBe(batch.arrivedAt);
    expect(result.issues.map(({ code }) => code)).toEqual([
      "ITEM_BEFORE_BATCH",
    ]);
  });

  it("preserves fractional item volumes when Decimal inputs accumulate as floating-point numbers", () => {
    const result = reconcileOperatingDemand({
      batches: [{ ...batch, units: 0.3 }],
      items: [
        {
          id: "i1",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 0.1,
          status: "open",
        },
        {
          id: "i2",
          batchId: "b1",
          queueId: "q1",
          arrivedAt: batch.arrivedAt,
          units: 0.2,
          status: "open",
        },
      ],
    });
    expect(result.issues).toEqual([]);
    expect(result.demand.map(({ remainingUnits }) => remainingUnits)).toEqual([
      0.1, 0.2,
    ]);
  });

  it("retains actual surplus over approved volume without adding more forecast demand", () => {
    const { demand, issues } = reconcileOperatingDemand({
      batches: [{ ...batch, intakeOccurrenceId: "occ1" }],
      approvedIntake: [{ ...batch, id: "occ1", units: 100 }],
    });
    expect(demand.map(({ remainingUnits }) => remainingUnits)).toEqual([500]);
    expect(issues.map(({ code }) => code)).toEqual(["INTAKE_OVER_RECEIPT"]);
  });
});
