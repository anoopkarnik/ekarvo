import { askInput, askPulse } from "@/lib/pulse/assistant";
import {
  frontlineBoardInput,
  frontlineChangeInput,
} from "@/lib/pulse/frontline/input";
import { voice, voiceInput } from "@/lib/pulse/voice";
import { dispatch, driveInput } from "@/lib/pulse/frontline/drive";
import { changeFrontline } from "@/lib/pulse/frontline/commands";
import { getFrontlineBoard } from "@/lib/pulse/frontline/queries";
import { createTRPCRouter, protectedProcedure } from "../init";

export const pulseFrontlineRouter = createTRPCRouter({
  ask: protectedProcedure
    .input(askInput)
    .mutation(({ ctx, input }) => askPulse(ctx.session.user.id, input)),
  voice: protectedProcedure
    .input(voiceInput)
    .mutation(({ ctx, input }) => voice(ctx.session.user.id, input)),
  drive: protectedProcedure
    .input(driveInput)
    .mutation(({ ctx, input }) => dispatch(ctx.session.user.id, input)),
  board: protectedProcedure
    .input(frontlineBoardInput)
    .query(({ ctx, input }) => getFrontlineBoard(ctx.session.user.id, input)),
  change: protectedProcedure
    .input(frontlineChangeInput)
    .mutation(({ ctx, input }) => changeFrontline(ctx.session.user.id, input)),
});
