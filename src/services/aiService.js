// ─── AI SERVICE ───────────────────────────────────────────────────────────────
// Live AI Service connected to UniMate AI backend endpoints (/api/v1/ai/*).
// Screens fetch through `useAIBrief`, Header copilot fetches through `getAICopilotInsight`.

import API_ENDPOINTS from "../config/api";
import { apiRequest } from "./apiClient";

const briefCache = new Map();
const insightCache = new Map();
let briefingPayloadCache = null;

const SCOPE_LABELS = {
  home: "AI INSIGHT · TODAY",
  schedule: "AI INSIGHT · SCHEDULE",
  tasks: "AI INSIGHT · TASKS",
  grades: "AI INSIGHT · GRADES",
  announcements: "AI INSIGHT · UPDATES",
};

const TOPIC_CONFIG = {
  general: {
    title: "Today's Academic Status",
    icon: "psychology",
    prompt:
      "Provide an overall academic status and cognitive overview for today based on my schedule and courses.",
  },
  workload: {
    title: "Cognitive Load Forecast",
    icon: "bar-chart",
    prompt:
      "Forecast my cognitive load and study workload based on my classes and urgent tasks.",
  },
  gpa: {
    title: "GPA & Academic Analysis",
    icon: "trending-up",
    prompt:
      "Analyze my current GPA trajectory and academic standing under university regulations.",
  },
  attendance: {
    title: "Attendance & Class Safety",
    icon: "timer",
    prompt:
      "Analyze my attendance percentages and class safety against the 75% exam eligibility threshold.",
  },
};

function buildBriefTags(scope, summary, sections = {}) {
  const lower = summary.toLowerCase();

  if (scope === "schedule") {
    return lower.includes("no classes")
      ? ["Schedule", "Free Day"]
      : ["Schedule", "Today's Classes"];
  }

  if (scope === "tasks") {
    if (lower.includes("overdue")) return ["Tasks", "Overdue Alert"];
    if (lower.includes("no outstanding")) return ["Tasks", "All Clear"];
    return ["Tasks", "Deadlines"];
  }

  if (scope === "grades") {
    const tags = [];
    if (sections.grades) tags.push("CGPA");
    if (sections.attendance) {
      tags.push(
        sections.attendance.toLowerCase().includes("below")
          ? "Attendance Risk"
          : "Attendance"
      );
    }
    return tags.length ? tags : ["Grades", "Standing"];
  }

  const tags = [];
  if (
    lower.includes("class") ||
    lower.includes("lecture") ||
    lower.includes("timetable")
  ) {
    tags.push("Lectures");
  }
  if (
    lower.includes("assignment") ||
    lower.includes("deadline") ||
    lower.includes("overdue")
  ) {
    tags.push("Deadlines");
  }
  if (lower.includes("attendance")) {
    tags.push("Attendance Risk");
  }
  return tags.length ? tags : ["Academic Coach", "Daily Focus"];
}

function extractScopedBrief(scope, data) {
  const sections = data?.sections || {};
  let summary = "";

  if (scope === "schedule") {
    summary =
      sections.schedule || data?.briefContent || "No classes are scheduled today.";
  } else if (scope === "tasks") {
    summary = sections.tasks || data?.briefContent || "No outstanding assignments.";
  } else if (scope === "grades") {
    const parts = [sections.grades, sections.attendance].filter(Boolean);
    summary = parts.length
      ? parts.join(" ")
      : data?.briefContent || "No graded courses or attendance records available yet.";
  } else {
    summary =
      data?.briefContent ||
      data?.summary ||
      (typeof data === "string"
        ? data
        : "Keep consistent progress in your academic journey!");
  }

  return {
    label: SCOPE_LABELS[scope] || SCOPE_LABELS.home,
    summary,
    tags: buildBriefTags(scope, summary, sections),
  };
}

/**
 * Daily brief for a screen or topic.
 * Scope: 'home' | 'schedule' | 'tasks' | 'grades' | 'announcements'
 * @param {string} scope
 * @param {{ force?: boolean }} [options]
 * @returns {Promise<{ label?: string, summary: string, tags?: string[] }>}
 */
export async function getAIBrief(scope = "home", { force = false } = {}) {
  if (!force && briefCache.has(scope)) return briefCache.get(scope);

  try {
    if (scope === "announcements") {
      const res = await apiRequest(API_ENDPOINTS.AI.ANNOUNCEMENTS_SUMMARY);
      const summary =
        res?.data?.summary ||
        res?.data?.briefContent ||
        "No urgent announcements broadcasted in the last 48 hours.";
      const brief = {
        label: SCOPE_LABELS.announcements,
        summary,
        tags: ["Announcements", "Updates"],
      };
      briefCache.set(scope, brief);
      return brief;
    }

    if (force || !briefingPayloadCache) {
      const res = await apiRequest(API_ENDPOINTS.AI.BRIEFING);
      briefingPayloadCache = res?.data || {};
    }

    const brief = extractScopedBrief(scope, briefingPayloadCache);
    briefCache.set(scope, brief);
    return brief;
  } catch (err) {
    if (force) {
      briefingPayloadCache = null;
    }
    console.error(`[aiService] Failed to fetch AI brief for ${scope}:`, err?.message);
    throw err;
  }
}

/**
 * Copilot insight behind the header sparkle button.
 * @param {'general'|'workload'|'gpa'|'attendance'} topic
 * @returns {Promise<{ title: string, content: string, icon: string, chips?: string[] }>}
 */
export async function getAICopilotInsight(topic = "general") {
  if (insightCache.has(topic)) return insightCache.get(topic);

  const cfg = TOPIC_CONFIG[topic] || TOPIC_CONFIG.general;

  try {
    const res = await apiRequest(API_ENDPOINTS.AI.COPILOT, {
      method: "POST",
      body: JSON.stringify({ query: cfg.prompt }),
    });

    const content =
      res?.data?.reply ||
      res?.data?.content ||
      (typeof res?.data === "string"
        ? res.data
        : "Hello! Your academic data is synchronizing smoothly.");

    const insight = {
      title: cfg.title,
      content,
      icon: cfg.icon,
      chips: res?.data?.suggestedChips || [],
    };

    insightCache.set(topic, insight);
    return insight;
  } catch (err) {
    console.error(
      `[aiService] Failed to fetch AI copilot insight for ${topic}:`,
      err?.message
    );
    throw err;
  }
}

/**
 * Grade projection via Lumina AI engine
 * @param {{ targetCgpa: number, studyIntensity?: string }} payload
 */
export async function getGradeProjection({ targetCgpa, studyIntensity = "balanced" }) {
  const res = await apiRequest(API_ENDPOINTS.AI.PROJECTION, {
    method: "POST",
    body: JSON.stringify({ targetCgpa, studyIntensity }),
  });
  return res?.data;
}

/**
 * Drops cached responses — call after data the AI reasons over changes.
 */
export function clearAICache() {
  briefCache.clear();
  insightCache.clear();
  briefingPayloadCache = null;
}
