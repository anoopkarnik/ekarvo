import {
  frontlineBoardInput,
  frontlineChangeInput,
} from "@/lib/pulse/frontline/input";
import { changeFrontline } from "@/lib/pulse/frontline/commands";
import { getFrontlineBoard } from "@/lib/pulse/frontline/queries";
import { createTRPCRouter, protectedProcedure } from "../init";

export const pulseFrontlineRouter = createTRPCRouter({
  board: protectedProcedure
    .input(frontlineBoardInput)
    .query(({ ctx, input }) => getFrontlineBoard(ctx.session.user.id, input)),
  change: protectedProcedure
    .input(frontlineChangeInput)
    .mutation(({ ctx, input }) => changeFrontline(ctx.session.user.id, input)),
});
