import { useCallback } from "react";
import { AI_BRIEF_TITLES, getAIBrief, selectAIBrief } from "../services/aiService";
import { useAIRequest } from "./useAIRequest";

export function useAIBrief(scope, enabled = true) {
  const kind = scope === "announcements" ? "announcements" : "daily";
  const load = useCallback((session) => getAIBrief(kind, session), [kind]);
  const state = useAIRequest(load, enabled);
  return { ...state, data: selectAIBrief(scope, state.data), title: AI_BRIEF_TITLES[scope] };
}

export default useAIBrief;
