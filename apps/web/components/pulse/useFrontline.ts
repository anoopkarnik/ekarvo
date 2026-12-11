"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FrontlinePage } from "@/lib/pulse/frontline/state";
import { useTRPC } from "@/trpc/client";
import type { SaveFrontline } from "./FrontlineActions";
import { useRef } from "react";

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
  const pending = useRef<{ fingerprint: string; id: string } | null>(null);
  const save: SaveFrontline = async (input) => {
    const fingerprint = JSON.stringify({
      input,
      organizationId,
      accountId,
      operatingDate,
    });
    if (pending.current?.fingerprint !== fingerprint)
      pending.current = { fingerprint, id: crypto.randomUUID() };
    await change.mutateAsync({
      ...input,
      organizationId,
      accountId,
      operatingDate: input.operatingDate || operatingDate,
      requestId: pending.current.id,
    });
    pending.current = null;
    await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  };
  return { board, save };
}
