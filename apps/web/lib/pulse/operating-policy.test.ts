import { describe, expect, it } from "vitest";
import {
  policyScopes,
  resolveDefaultPolicy,
  resolveWorkCommitment,
  type PolicyVersion,
} from "./operating-policy";

const date = (day: number) => new Date(Date.UTC(2026, 11, day, 12));
const queue = {
  id: "q",
  archetype: "claims",
  slaHours: 24,
  requiredSkill: "Claims",
};
const policy = (days: number) =>
  ({ kind: "relative", amount: days, unit: "days", clock: "elapsed" }) as const;
const archetype: PolicyVersion = {
  id: "a1",
  scope: "archetype",
  scopeKey: "claims",
  effectiveAt: date(1),
  policy: policy(7),
};

describe("operating deadline policies", () => {
  it("inherits from the archetype and resolves queue and skill independently", () => {
    const queueVersion: PolicyVersion = {
      ...archetype,
      id: "q1",
      scope: "queue",
      scopeKey: "q",
      effectiveAt: date(5),
      policy: policy(5),
    };
    expect(
      resolveDefaultPolicy(queue, [archetype, queueVersion], date(3)),
    ).toMatchObject({
      version: "a1",
      source: "archetype",
      policy: policy(7),
      requiredSkill: "Claims",
    });
    expect(
      resolveDefaultPolicy(queue, [archetype, queueVersion], date(6)),
    ).toMatchObject({
      version: "q1",
      source: "queue",
      policy: policy(5),
      requiredSkill: "Claims",
    });
  });

  it("binds an exception to the batch and preserves the original version after a prospective change", () => {
    const original = resolveDefaultPolicy(queue, [archetype], date(3));
    const later = {
      ...archetype,
      id: "a2",
      effectiveAt: date(6),
      policy: policy(5),
    };
    const exception = resolveWorkCommitment(original, date(3), policy(4));
    expect(exception).toMatchObject({
      deadline: { kind: "known", dueAt: date(7).toISOString() },
      policyVersion: "a1",
      overridden: true,
    });
    expect(resolveWorkCommitment(original, date(3))).toMatchObject({
      deadline: { kind: "known", dueAt: date(10).toISOString() },
      policyVersion: "a1",
    });
    expect(
      resolveWorkCommitment(
        resolveDefaultPolicy(queue, [later, archetype], date(6)),
        date(6),
      ),
    ).toMatchObject({
      deadline: { kind: "known", dueAt: date(11).toISOString() },
      policyVersion: "a2",
    });
    expect(exception.deadline).toEqual({
      kind: "known",
      dueAt: date(7).toISOString(),
    });
  });

  it("distinguishes no deadline from unresolved and protects an inherited deadline", () => {
    const none = resolveDefaultPolicy(
      queue,
      [{ ...archetype, policy: { kind: "none" } }],
      date(3),
    );
    expect(resolveWorkCommitment(none, date(3)).deadline).toEqual({
      kind: "none",
    });
    expect(resolveWorkCommitment(none, date(3), policy(4)).deadline).toEqual({
      kind: "known",
      dueAt: date(7).toISOString(),
    });
    const unknown = resolveDefaultPolicy(
      { ...queue, slaHours: Number.NaN },
      [],
      date(3),
    );
    expect(resolveWorkCommitment(unknown, date(3)).deadline.kind).toBe(
      "unresolved",
    );
    expect(() =>
      resolveWorkCommitment(
        resolveDefaultPolicy(queue, [archetype], date(3)),
        date(3),
        policy(8),
      ),
    ).toThrow(/inherited deadline/i);
    expect(() =>
      resolveWorkCommitment(
        resolveDefaultPolicy(queue, [archetype], date(3)),
        date(3),
        { kind: "none" },
      ),
    ).toThrow(/inherited deadline/i);
  });

  it("identifies the explicit legacy rule and gates policy writes by grant", () => {
    const legacy = resolveDefaultPolicy(queue, [], date(3));
    expect(legacy.source).toBe("legacy");
    expect(resolveWorkCommitment(legacy, date(3)).deadline).toMatchObject({
      kind: "known",
      dueAt: date(4).toISOString(),
    });
    expect(policyScopes("COO_EXECUTIVE", [], queue)).toEqual([
      "queue",
      "archetype",
      "account",
      "enterprise",
    ]);
    expect(policyScopes("COO_EXECUTIVE", ["team"], queue)).toEqual([]);
    expect(policyScopes("OPS_MANAGER", [], queue)).toEqual([]);
    expect(policyScopes("TEAM_LEAD", ["team"], queue)).toEqual([]);
  });

  it("supports enterprise fallback and explicit child inherit resets", () => {
    const enterprise = {
      id: "ent-1",
      scope: "enterprise" as const,
      scopeKey: "",
      effectiveAt: date(1),
      policy: policy(10),
    };
    const accountOverride = {
      id: "acc-1",
      scope: "account" as const,
      scopeKey: "acct-a",
      effectiveAt: date(2),
      policy: policy(6),
    };
    const queueOverride = {
      id: "q-1",
      scope: "queue" as const,
      scopeKey: "q",
      effectiveAt: date(3),
      policy: policy(3),
    };
    const queueReset = {
      id: "q-2",
      scope: "queue" as const,
      scopeKey: "q",
      effectiveAt: date(4),
      policy: { kind: "inherit" as const },
    };

    expect(resolveDefaultPolicy(queue, [enterprise], date(2), "acct-a")).toMatchObject({
      source: "enterprise",
      version: "ent-1",
      policy: policy(10),
    });
    expect(
      resolveDefaultPolicy(
        queue,
        [enterprise, accountOverride, queueOverride],
        date(3),
        "acct-a",
      ),
    ).toMatchObject({
      source: "queue",
      version: "q-1",
      policy: policy(3),
    });
    expect(
      resolveDefaultPolicy(
        queue,
        [enterprise, accountOverride, queueOverride, queueReset],
        date(4),
        "acct-a",
      ),
    ).toMatchObject({
      source: "account",
      version: "acc-1",
      policy: policy(6),
    });
  });
});
