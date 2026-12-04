// ─── AI SERVICE ───────────────────────────────────────────────────────────────
// Live AI Service connected to UniMate AI backend endpoints (/api/v1/ai/*).
// Screens fetch through `useAIBrief`, Header copilot fetches through `getAICopilotInsight`.

import API_ENDPOINTS from "../config/api";
import { apiRequest } from "./apiClient";

const briefCache = new Map();
const insightCache = new Map();

const TOPIC_CONFIG = {
  general: {
    title: "Today's Academic Status",
    icon: "psychology",
    prompt: "Provide an overall academic status and cognitive overview for today based on my schedule and courses.",
  },
  workload: {
    title: "Cognitive Load Forecast",
    icon: "bar-chart",
    prompt: "Forecast my cognitive load and study workload based on my classes and urgent tasks.",
  },
  gpa: {
    title: "GPA & Academic Analysis",
    icon: "trending-up",
    prompt: "Analyze my current GPA trajectory and academic standing under university regulations.",
  },
  attendance: {
    title: "Attendance & Class Safety",
    icon: "timer",
    prompt: "Analyze my attendance percentages and class safety against the 75% exam eligibility threshold.",
  },
};

/**
 * Daily brief for a screen or topic.
 * Scope: 'home' | 'schedule' | 'tasks' | 'grades' | 'announcements'
 * @param {string} scope
 * @returns {Promise<{ summary: string, tags?: string[] }>}
 */
export async function getAIBrief(scope = "home") {
  if (briefCache.has(scope)) return briefCache.get(scope);

  try {
    if (scope === "announcements") {
      const res = await apiRequest(API_ENDPOINTS.AI.ANNOUNCEMENTS_SUMMARY);
      const summary =
        res?.data?.summary ||
        res?.data?.briefContent ||
        "No urgent announcements broadcasted in the last 48 hours.";
      const brief = { summary, tags: ["Announcements", "Updates"] };
      briefCache.set(scope, brief);
      return brief;
    }

    const res = await apiRequest(API_ENDPOINTS.AI.BRIEFING);
    const summary =
      res?.data?.briefContent ||
      res?.data?.summary ||
      (typeof res?.data === "string" ? res.data : "Keep consistent progress in your academic journey!");

    // Generate contextual tags from content
    const tags = [];
    if (summary.toLowerCase().includes("class") || summary.toLowerCase().includes("lecture")) {
      tags.push("Lectures");
    }
    if (summary.toLowerCase().includes("assignment") || summary.toLowerCase().includes("deadline")) {
      tags.push("Deadlines");
    }
    if (summary.toLowerCase().includes("attendance")) {
      tags.push("Attendance Risk");
    }
    if (tags.length === 0) {
      tags.push("Academic Coach", "Daily Focus");
    }

    const brief = { summary, tags };
    briefCache.set(scope, brief);
    return brief;
  } catch (err) {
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
      (typeof res?.data === "string" ? res.data : "Hello! Your academic data is synchronizing smoothly.");

    const insight = {
      title: cfg.title,
      content,
      icon: cfg.icon,
      chips: res?.data?.suggestedChips || [],
    };

    insightCache.set(topic, insight);
    return insight;
  } catch (err) {
    console.error(`[aiService] Failed to fetch AI copilot insight for ${topic}:`, err?.message);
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
}
