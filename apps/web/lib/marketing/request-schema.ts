import { z } from "zod";

export const requestIdSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "Enter a valid request ID and deletion token.",
  );
const field = (max: number, required = false) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : ""),
    z
      .string()
      .max(max, `Use ${max} characters or fewer.`)
      .min(required ? 1 : 0, "Complete this field."),
  );

export const workflowValuesSchema = z.object({
  name: field(120, true),
  email: field(254, true).refine(
    (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Enter a valid email address.",
  ),
  organization: field(200, true),
  role: field(120),
  workflow: field(2000, true),
  criteria: field(1000),
  product: field(50).refine(
    (value) =>
      [
        "operations-os",
        "autonomous-execution",
        "platform",
        "partnership",
        "not-sure",
      ].includes(value),
    "Select an area of interest.",
  ),
});
export const contactRequestSchema = workflowValuesSchema.extend({
  requestId: requestIdSchema,
});
export const privateDemoRequestSchema = workflowValuesSchema.extend({
  role: field(120, true),
  product: z.enum([
    "operations-os",
    "autonomous-execution",
    "platform",
    "partnership",
    "not-sure",
  ]),
  criteria: field(1000).optional().default(""),
  requestId: z.uuidv4(),
  website: field(0).optional().default(""),
});
export const deleteRequestSchema = z.object({
  id: requestIdSchema,
  token: requestIdSchema,
});
export type WorkflowRequestValues = z.output<typeof workflowValuesSchema>;
