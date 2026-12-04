import {
  addPlanningDays,
  planningMonday,
  planningWeekdays,
} from "./planning-model";

export type LaunchStage = "signed" | "pipeline";

export const launchPaths = {
  hire: { days: 3, training: [3, 4], ramp: [0.85, 0.65], funded: 0, fee: 72 },
  crossTrain: {
    days: 2,
    training: [5, 6],
    ramp: [0.92, 0.72],
    funded: 0.25,
    fee: 95,
  },
  redeploy: {
    days: 1,
    training: [1, 2],
    ramp: [0.98, 0.9],
    funded: 1,
    fee: 28,
  },
} as const;

export type LaunchPath = keyof typeof launchPaths;
export type LaunchOutcome =
  | "outsideHorizon"
  | "invalidSeats"
  | "unsigned"
  | "outsideWindow"
  | "shortfall"
  | "eligible";
type Book = {
  ref: string;
  team: string;
  signed: string;
  pipeline: string;
  units: number;
  potential: number;
  price: number;
  probability: number;
  seats: number;
};

export type LaunchBasis = {
  book: Book;
  hours: number;
  rate: number;
  shrink: number;
  unitCost: number;
  donorPool: number;
  pto: number;
  closures: readonly { date: string; from: number; to: number }[];
};

export function launchOffer(book: Book, stage: LaunchStage) {
  const signed = stage === "signed";
  return {
    reference: book.ref + (signed ? "-SOW-04" : "-OPP-07"),
    name: book[stage],
    weeklyUnits: signed ? book.units : book.potential,
    unitPrice: book.price,
    probability: signed ? 100 : book.probability,
    earliest: signed ? 0 : 1,
    latest: signed ? 3 : 4,
  };
}

export function launchCalendar(operatingDate: string) {
  const monday = planningMonday(operatingDate);
  return Array.from({ length: 4 }, (_, index) =>
    planningWeekdays(addPlanningDays(monday, index * 7)),
  ).flat();
}

const emptyHours = () => ({
  paid: 0,
  preStart: 0,
  holiday: 0,
  pto: 0,
  training: 0,
  shrink: 0,
  ramp: 0,
  displaced: 0,
  net: 0,
});

export function launchScenario(
  basis: LaunchBasis,
  operatingDate: string,
  input: {
    stage: LaunchStage;
    path: LaunchPath;
    start: string;
    seats?: number;
  },
) {
  const { book } = basis;
  const { stage, path: route, start } = input;
  const path = launchPaths[route];
  const offer = launchOffer(book, stage);
  const calendar = launchCalendar(operatingDate);
  const week = planningWeekdays(
    planningMonday(calendar.includes(start) ? start : operatingDate),
  );
  const startIndex = week.indexOf(start);
  const limit =
    route === "hire"
      ? book.seats
      : route === "crossTrain"
        ? book.seats - 1
        : Math.min(basis.donorPool, book.seats - 1);
  const seats = input.seats ?? limit;
  const validSeats = Number.isInteger(seats) && seats > 0 && seats <= limit;
  const first = Math.min(seats, Math.ceil(book.seats * 0.6));
  const dayHours = basis.hours / 5;
  const hours = emptyHours();
  const cohorts = validSeats
    ? [first, seats - first].flatMap((people, index) => {
        if (!people) return [];
        const ready = index === 0 ? 0 : path.days;
        const training = path.training[index]!;
        const ramp = path.ramp[index]!;
        const cohort = emptyHours();
        for (let day = ready; day < week.length; day += 1) {
          const paid = people * dayHours;
          cohort.paid += paid;
          if (day < startIndex) {
            cohort.preStart += paid;
            continue;
          }
          const closure = basis.closures.find((row) => row.date === week[day]);
          const holiday = closure
            ? people *
              Math.max(
                0,
                Math.min(dayHours, closure.to / 60) - closure.from / 60,
              )
            : 0;
          const pto = ((paid - holiday) * basis.pto) / 100;
          const available = paid - holiday - pto;
          const trainingHours =
            day === ready ? Math.min(available, people * training) : 0;
          const shrink = (available - trainingHours) * basis.shrink;
          const trained = available - trainingHours - shrink;
          const rampLoss = trained * (1 - ramp);
          const displaced = available * (1 - basis.shrink) * path.funded;
          cohort.holiday += holiday;
          cohort.pto += pto;
          cohort.training += trainingHours;
          cohort.shrink += shrink;
          cohort.ramp += rampLoss;
          cohort.displaced += displaced;
          cohort.net += trained - rampLoss - displaced;
        }
        for (const key of Object.keys(hours) as (keyof typeof hours)[]) {
          hours[key] += cohort[key];
        }
        return [
          {
            index,
            seats: people,
            ready: week[ready]!,
            training,
            ramp,
            net: cohort.net,
          },
        ];
      })
    : [];
  const demandUnits =
    startIndex < 0 ? 0 : Math.round(offer.weeklyUnits * ((5 - startIndex) / 5));
  const capacityUnits = Math.floor((hours.net * basis.rate) / 4);
  const payroll = validSeats
    ? Math.round(hours.paid * basis.unitCost * (1 - path.funded))
    : 0;
  const trainerCost = validSeats ? seats * path.fee : 0;
  const directCost = payroll + trainerCost;
  const revenue = demandUnits * offer.unitPrice;
  const uncovered = Math.max(0, demandUnits - capacityUnits);
  const outcome: LaunchOutcome =
    startIndex < 0
      ? "outsideHorizon"
      : !validSeats
        ? "invalidSeats"
        : stage === "pipeline"
          ? "unsigned"
          : startIndex < offer.earliest || startIndex > offer.latest
            ? "outsideWindow"
            : uncovered > 0
              ? "shortfall"
              : "eligible";
  return {
    offer,
    week,
    hours,
    cohorts,
    limit,
    seats,
    demandUnits,
    capacityUnits,
    directCost,
    payroll,
    trainerCost,
    revenue,
    contribution: revenue - directCost,
    uncovered,
    outcome,
    weightedUnits: Math.round((demandUnits * offer.probability) / 100),
  };
}
