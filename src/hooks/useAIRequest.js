import { useCallback, useEffect, useMemo, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { useUser } from "../context/UserContext";

export function useAIRequest(load, enabled = true) {
  const { user } = useUser();
  const focused = useIsFocused();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const request = useMemo(
    () => enabled && focused && user?.id ? { load, user, attempt } : null,
    [enabled, focused, load, user, attempt],
  );

  useEffect(() => {
    if (!request) return;
    let active = true;

    request.load(request.user).then(
      (data) => {
        if (active) setResult({ request, data });
      },
      (error) => {
        if (active) setResult({ request, error });
      },
    );

    return () => {
      active = false;
    };
  }, [request]);

  const refresh = useCallback(() => setAttempt((previous) => previous + 1), []);
  const current = request && result?.request === request ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: Boolean(request && !current),
    refresh,
  };
}
