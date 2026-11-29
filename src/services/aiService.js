import API_ENDPOINTS from "../config/api";
import { apiRequest } from "./apiClient";

const AI_TIMEOUT_MS = 12000;
const pendingBySession = new WeakMap();

export const AI_BRIEF_TITLES = {
  home: "Daily briefing",
  schedule: "Today's schedule",
  tasks: "Assignment summary",
  grades: "Grade summary",
  attendance: "Attendance summary",
  announcements: "Announcement summary",
};

async function requestAI(url, options) {
  const controller = new AbortController();
  let timer;
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("The summary request timed out."));
      }, AI_TIMEOUT_MS);
    });
    const response = await Promise.race([
      apiRequest(url, { ...options, signal: controller.signal }),
      deadline,
    ]);
    if (response?.success !== true || !response.data || typeof response.data !== "object") {
      throw new Error("The server returned an invalid summary response.");
    }
    return response.data;
  } finally {
    clearTimeout(timer);
  }
}

// Nearby screen requests can share an in-flight read for the same session.
// Settled results are discarded so refocus and retry can see current records.
function requestBrief(url, session) {
  let pending = pendingBySession.get(session);
  if (!pending) {
    pending = new Map();
    pendingBySession.set(session, pending);
  }

  if (!pending.has(url)) {
    pending.set(url, requestAI(url).finally(() => pending.delete(url)));
  }
  return pending.get(url);
}

export function getAIBrief(kind, session) {
  const { BRIEFING, ANNOUNCEMENTS_SUMMARY } = API_ENDPOINTS.AI;
  return requestBrief(kind === "announcements" ? ANNOUNCEMENTS_SUMMARY : BRIEFING, session);
}

export function selectAIBrief(scope, data) {
  if (!data) return null;

  const isAnnouncement = scope === "announcements";
  const isOverview = scope === "home" || isAnnouncement;
  const overviewField = isAnnouncement ? "summary" : "briefContent";
  const content = isOverview ? data[overviewField] : data.sections?.[scope];
  const summary = data.hasData !== false && typeof content === "string" ? content.trim() : "";
  const source = isOverview ? data.source : "rules";
  return {
    summary: summary || null,
    source: summary && (source === "rules" || source === "gemini") ? source : null,
  };
}

export const getGradeProjection = (targetCgpa, studyIntensity) =>
  requestAI(API_ENDPOINTS.AI.GRADE_PROJECTION, {
    method: "POST",
    body: JSON.stringify({ targetCgpa, studyIntensity }),
  });
