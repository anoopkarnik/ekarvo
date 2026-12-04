"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export function useNavigateAfterAuth() {
  const queryClient = useQueryClient();

  return useCallback((path: string) => {
    // Auth changes invalidate both the browser query cache and Next's route cache.
    queryClient.clear();
    window.location.replace(path);
  }, [queryClient]);
}
