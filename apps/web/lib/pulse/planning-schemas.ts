import { z } from "zod";
import { id, scopeSchema } from "./schemas";
import {
  isPlanningDate,
  planningMonday,
  planningWeekdays,
} from "./planning-model";

const date = z.string().refine(isPlanningDate, "Choose a valid date.");
const week = date.refine(
  (value) => !isPlanningDate(value) || planningMonday(value) === value,
  "Select a Monday.",
);
const amount = z.number().min(0).max(10_000_000);
const note = z.string().trim().min(1).max(2000);
const percent = z.number().min(0).max(100);
export const forecastInput = scopeSchema
  .extend({
    operatingDate: date,
    start: date,
    horizon: z.union([
      z.literal(4),
      z.literal(8),
      z.literal(12),
      z.literal(16),
      z.literal(26),
      z.literal(52),
    ]),
    grain: z.enum(["WEEK", "MONTH"]),
    version: z.enum(["published", "working", "explicit"]).default("published"),
    portfolio: z.boolean().default(false),
    queueId: id.optional(),
  })
  .refine(
    (value) => !(value.portfolio && value.queueId),
    "Choose an account before filtering by queue.",
  );

const queueWeek = scopeSchema.extend({ week });
export const capacityInput = queueWeek;
export const saveCapacityInput = queueWeek
  .extend({
    queueId: id,
    expectedVersion: z.number().int().min(0),
    arrivals: amount,
    openingBacklog: amount,
    rework: amount,
    unitsPerHour: z.number().positive().max(100_000),
    grossHours: amount,
    leaveHours: amount,
    supportHours: amount,
    source: note,
  })
  .refine(
    (value) => value.leaveHours + value.supportHours <= value.grossHours,
    {
      message: "Leave and support hours cannot exceed gross hours.",
      path: ["grossHours"],
    },
  );
export const publishCapacityInput = scopeSchema.extend({ planId: id });
export const reviewCapacityInput = publishCapacityInput
  .extend({
    status: z.enum(["ENDORSED", "CHALLENGED"]),
    evidence: note,
    proposedArrivals: amount.optional(),
  })
  .refine(
    (value) =>
      value.status !== "CHALLENGED" || value.proposedArrivals !== undefined,
    {
      message: "Enter the proposed arrivals.",
      path: ["proposedArrivals"],
    },
  );
export const launchesInput = scopeSchema.extend({
  operatingDate: date,
  portfolio: z.boolean().default(false),
});
export const decideDemoLaunchInput = scopeSchema.extend({
  operatingDate: date,
  startDate: date,
  path: z.enum(["hire", "crossTrain", "redeploy"]),
  seats: z.number().int().min(1).max(100),
  recurrence: z.enum(["ONE_OFF", "WEEKLY"]),
  status: z.enum(["APPROVED", "REJECTED"]),
});
export const saveLaunchInput = scopeSchema
  .extend({
    queueId: id,
    reference: z.string().trim().min(1).max(96),
    name: z.string().trim().min(1).max(160),
    startDate: date.refine(
      (value) =>
        !isPlanningDate(value) ||
        planningWeekdays(planningMonday(value)).includes(value),
      "Choose a weekday.",
    ),
    endDate: date.optional(),
    recurrence: z.enum(["ONE_OFF", "WEEKLY"]),
    units: z.number().positive().max(10_000_000),
    staffing: z.enum(["EXISTING", "OVERTIME", "HIRE", "TRANSFER"]),
    staffingFte: z.number().min(0).max(10_000),
  })
  .refine(
    (value) =>
      !value.endDate ||
      (value.recurrence === "WEEKLY" && value.endDate >= value.startDate),
    {
      message: "Recurring demand must end on or after its start date.",
      path: ["endDate"],
    },
  );
export const reviewLaunchInput = scopeSchema.extend({
  launchId: id,
  revision: z.number().int().positive(),
  status: z.enum(["APPROVED", "REJECTED"]),
});
export const commercialInput = scopeSchema
  .extend({
    from: date,
    through: date,
    portfolio: z.boolean().default(false),
  })
  .refine(({ from, through }) => {
    const span = Date.parse(through) - Date.parse(from);
    return span >= 0 && span <= 365 * 86_400_000;
  }, "Choose a reporting period of up to one year.");
export const savePricingStudyInput = scopeSchema
  .extend({
    from: date,
    through: date,
    requestId: z.string().uuid(),
    label: z.string().trim().min(1).max(160),
    discountPct: percent,
    marginFloor: percent.max(99.99),
    downsideCost: amount,
    savings: amount,
    gainsharePct: percent,
    productivityTarget: z.number().min(1).max(500).optional(),
    priceBasis: z.literal("WEEKLY_MODEL").optional(),
  })
  .refine(({ from, through }) => {
    const span = Date.parse(through) - Date.parse(from);
    return span >= 0 && span <= 365 * 86_400_000;
  }, "Choose a reporting period of up to one year.");
