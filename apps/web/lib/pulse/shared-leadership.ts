/**
 * Cross-engagement leadership allocation (prototype `shared-ledger.js`): one
 * engagement lead's dated time split across two engagements and costed at the
 * effective hourly rate. Isolated synthetic fixture; ids are stable only here.
 */
type LedgerTime = {
  id: string;
  person: string;
  engagement: string;
  date: string;
  start: number;
  end: number;
  activity: string;
};
type Ledger = {
  people: { id: string; name: string; role: string }[];
  engagements: { id: string; name: string }[];
  rates: {
    person: string;
    from: string;
    to: string;
    hourly: number;
    currency: "USD";
  }[];
  time: LedgerTime[];
};

export const sharedLeadershipLedger: Ledger = {
  people: [{ id: "lead-001", name: "Jordan Malik", role: "Engagement lead" }],
  engagements: [
    { id: "eng-meridian", name: "Meridian revenue operations" },
    { id: "eng-northstar", name: "Northstar finance operations" },
  ],
  rates: [
    {
      person: "lead-001",
      from: "2026-11-01",
      to: "2026-11-30",
      hourly: 80,
      currency: "USD",
    },
  ],
  time: [
    {
      id: "t-1",
      person: "lead-001",
      engagement: "eng-meridian",
      date: "2026-11-09",
      start: 0,
      end: 120,
      activity: "leadership",
    },
    {
      id: "t-2",
      person: "lead-001",
      engagement: "eng-northstar",
      date: "2026-11-09",
      start: 120,
      end: 480,
      activity: "leadership",
    },
  ],
};

const cents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

/** Worked time, FTE and rate-costed allocation per engagement for one day. */
export function reconcileSharedLedger(
  ledger: Ledger,
  date: string,
  standardMinutes = 480,
) {
  const rows = ledger.time.filter(
    (row) =>
      row.date === date && row.activity !== "leave" && row.activity !== "break",
  );
  const groups = new Map<
    string,
    { minutes: number; cost: number; missing: boolean; people: Set<string> }
  >();
  for (const row of rows) {
    const rate = ledger.rates.find(
      (entry) =>
        entry.person === row.person &&
        entry.from <= row.date &&
        entry.to >= row.date,
    );
    const minutes = row.end - row.start;
    const group = groups.get(row.engagement) ?? {
      minutes: 0,
      cost: 0,
      missing: false,
      people: new Set<string>(),
    };
    group.minutes += minutes;
    group.people.add(row.person);
    if (rate) group.cost += (minutes / 60) * rate.hourly;
    else group.missing = true;
    groups.set(row.engagement, group);
  }
  const engagements = [...groups].map(([id, group]) => ({
    id,
    name: ledger.engagements.find((row) => row.id === id)?.name ?? id,
    minutes: group.minutes,
    fte: group.minutes / standardMinutes,
    cost: group.missing ? null : cents(group.cost),
  }));
  return {
    engagements,
    people: new Set(rows.map((row) => row.person)).size,
    workedMinutes: rows.reduce((sum, row) => sum + row.end - row.start, 0),
    cost: engagements.some((row) => row.cost === null)
      ? null
      : cents(engagements.reduce((sum, row) => sum + (row.cost ?? 0), 0)),
  };
}
