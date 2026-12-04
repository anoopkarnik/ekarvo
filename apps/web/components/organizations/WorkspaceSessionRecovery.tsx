"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function WorkspaceSessionRecovery() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { data } = useQuery(trpc.organization.current.queryOptions());

  const { mutate: setActive } = useMutation(
    trpc.organization.setActive.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
        // Pulse updates its role and client navigation when the query refreshes.
        if (pathname !== "/pulse" && !pathname.startsWith("/pulse/")) {
          router.refresh();
        }
      },
    }),
  );

  const attemptedAutoSelect = useRef(false);
  useEffect(() => {
    const first = data?.organizations[0];
    if (data && !data.active && first && !attemptedAutoSelect.current) {
      attemptedAutoSelect.current = true;
      setActive({ organizationId: first.id });
    }
  }, [data, setActive]);

  return null;
}
