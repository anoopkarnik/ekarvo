import { createTRPCRouter, protectedProcedure } from "../init";
import {
  operatingAttributeInput,
  operatingBatchInput,
  operatingPolicyInput,
  operatingReadInput,
  readOperatingModel,
  registerOperatingBatch,
  saveOperatingAttribute,
  saveOperatingPolicy,
} from "@/lib/pulse/operating-model";

import {
  operatingPreviewInput,
  previewOperatingCapacity,
  validateOperatingPreviewInput,
} from "@/lib/pulse/operating-preview";

export const pulseOperatingModelRouter = createTRPCRouter({
  previewCapacity: protectedProcedure
    .input(operatingPreviewInput)
    .query(({ ctx, input }) =>
      previewOperatingCapacity(ctx.session.user.id, input),
    ),
  validateCapacity: protectedProcedure
    .input(validateOperatingPreviewInput)
    .query(async ({ ctx, input }) => {
      const current = await previewOperatingCapacity(
        ctx.session.user.id,
        input,
      );
      return { fresh: current.token === input.token };
    }),
  read: protectedProcedure
    .input(operatingReadInput)
    .query(({ ctx, input }) => readOperatingModel(ctx.session.user.id, input)),
  savePolicy: protectedProcedure
    .input(operatingPolicyInput)
    .mutation(({ ctx, input }) =>
      saveOperatingPolicy(ctx.session.user.id, input),
    ),
  saveAttribute: protectedProcedure
    .input(operatingAttributeInput)
    .mutation(({ ctx, input }) =>
      saveOperatingAttribute(ctx.session.user.id, input),
    ),
  registerBatch: protectedProcedure
    .input(operatingBatchInput)
    .mutation(({ ctx, input }) =>
      registerOperatingBatch(ctx.session.user.id, input),
    ),
});
