"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FrontlinePage } from "@/lib/pulse/frontline/state";
import { useTRPC } from "@/trpc/client";
import type { SaveFrontline } from "./FrontlineActions";

type WorkspaceProps = {
  organizationId: string;
  accountId: string;
  page: string;
  operatingDate: string;
  from: string;
  through: string;
  portfolio?: boolean;
};

/** Frontline board for a page plus the shared save mutation. */
export function useFrontline({
  organizationId,
  accountId,
  page,
  operatingDate,
  from,
  through,
}: WorkspaceProps) {
  const trpc = useTRPC(),
    cache = useQueryClient();
  const board = useQuery(
    trpc.pulse.frontline.board.queryOptions({
      organizationId,
      accountId,
      page: page as FrontlinePage,
      operatingDate,
      from,
      through,
    }),
  );
  const change = useMutation(trpc.pulse.frontline.change.mutationOptions());
  const save: SaveFrontline = async (input) => {
    await change.mutateAsync({
      ...input,
      organizationId,
      accountId,
      operatingDate: input.operatingDate || operatingDate,
      requestId: crypto.randomUUID(),
    });
    await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  };
  return { board, save };
}
