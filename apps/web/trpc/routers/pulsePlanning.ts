import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import {
  publishCapacity,
  queryCapacity,
  reviewCapacity,
  saveCapacity,
} from "@/lib/pulse/planning-capacity";
import { queryForecast } from "@/lib/pulse/planning-forecast";
import {
  decideDemoLaunch,
  queryLaunches,
  reviewLaunch,
  saveLaunch,
} from "@/lib/pulse/planning-launches";
import {
  queryCommercial,
  savePricingStudy,
} from "@/lib/pulse/planning-commercial";
import {
  capacityInput,
  commercialInput,
  decideDemoLaunchInput,
  forecastInput,
  launchesInput,
  publishCapacityInput,
  reviewCapacityInput,
  reviewLaunchInput,
  saveCapacityInput,
  saveLaunchInput,
  savePricingStudyInput,
} from "@/lib/pulse/planning-schemas";

export const pulsePlanningRouter = createTRPCRouter({
  forecast: protectedProcedure
    .input(forecastInput)
    .query(({ ctx, input }) => queryForecast(ctx.session.user.id, input)),
  capacity: protectedProcedure
    .input(capacityInput)
    .query(({ ctx, input }) => queryCapacity(ctx.session.user.id, input)),
  saveCapacity: protectedProcedure
    .input(saveCapacityInput)
    .mutation(({ ctx, input }) => saveCapacity(ctx.session.user.id, input)),
  reviewCapacity: protectedProcedure
    .input(reviewCapacityInput)
    .mutation(({ ctx, input }) => reviewCapacity(ctx.session.user.id, input)),
  publishCapacity: protectedProcedure
    .input(publishCapacityInput)
    .mutation(({ ctx, input }) => publishCapacity(ctx.session.user.id, input)),
  launches: protectedProcedure
    .input(launchesInput)
    .query(({ ctx, input }) => queryLaunches(ctx.session.user.id, input)),
  saveLaunch: protectedProcedure
    .input(saveLaunchInput)
    .mutation(({ ctx, input }) => saveLaunch(ctx.session.user.id, input)),
  reviewLaunch: protectedProcedure
    .input(reviewLaunchInput)
    .mutation(({ ctx, input }) => reviewLaunch(ctx.session.user.id, input)),
  decideDemoLaunch: protectedProcedure
    .input(decideDemoLaunchInput)
    .mutation(({ ctx, input }) => decideDemoLaunch(ctx.session.user.id, input)),
  commercial: protectedProcedure
    .input(commercialInput)
    .query(({ ctx, input }) => queryCommercial(ctx.session.user.id, input)),
  savePricingStudy: protectedProcedure
    .input(savePricingStudyInput)
    .mutation(({ ctx, input }) => savePricingStudy(ctx.session.user.id, input)),
});
