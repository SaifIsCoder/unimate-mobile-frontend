// API Configuration
// Production Backend: https://unimate-backend-ii19.onrender.com
// For local development on physical Android device:
// Set EXPO_PUBLIC_API_BASE_URL in client/mobile/.env to http://YOUR_PC_IP:5000

import { Platform } from "react-native";
import Constants from "expo-constants";

const PRODUCTION_API_URL = "https://unimate-backend-ii19.onrender.com";

// Dynamically extract the host IP that Expo Go is currently connected to (for dev mode)
const getDevHostIp = () => {
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || "";
  const ip = hostUri.split(":")[0];
  return ip || "192.168.100.4";
};

const devIp = getDevHostIp();

// In standalone/release builds (!__DEV__), default to PRODUCTION_API_URL if env var is missing.
// In local dev (__DEV__), allow falling back to local machine IP.
const rawBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__
    ? Platform.OS === "android"
      ? `http://${devIp}:5000`
      : "http://localhost:5000"
    : PRODUCTION_API_URL);

// Normalize: strip trailing /api/v1, /api, or slashes to prevent duplicated paths
let normalizedUrl = (rawBaseUrl || PRODUCTION_API_URL)
  .replace(/\/api(\/v1)?\/?$/, "")
  .replace(/\/+$/, "");

// On Android, "localhost" or "127.0.0.1" refers to the Android device itself.
// In dev mode, replace with the PC's Wi-Fi IP if Metro had old cached env vars.
// In production builds, ensure it points to the remote production backend.
if (
  Platform.OS === "android" &&
  (normalizedUrl.includes("localhost") || normalizedUrl.includes("127.0.0.1"))
) {
  if (__DEV__) {
    normalizedUrl = normalizedUrl
      .replace("https://", "http://")
      .replace("localhost", devIp)
      .replace("127.0.0.1", devIp);
  } else {
    normalizedUrl = PRODUCTION_API_URL;
  }
}

// Safety guard: ensure release builds never attempt to use local private IPs or HTTP
if (
  !__DEV__ &&
  (!normalizedUrl.startsWith("https://") ||
    normalizedUrl.includes("192.168.") ||
    normalizedUrl.includes("10.0.") ||
    normalizedUrl.includes("localhost"))
) {
  normalizedUrl = PRODUCTION_API_URL;
}

const API_BASE_URL = normalizedUrl;

const API_VERSION = "v1";

export const API_ENDPOINTS = {
  BASE_URL: API_BASE_URL,
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/${API_VERSION}/auth/login`,
    REFRESH: `${API_BASE_URL}/api/${API_VERSION}/auth/refresh`,
    LOGOUT: `${API_BASE_URL}/api/${API_VERSION}/auth/logout`,
    SET_PASSWORD: `${API_BASE_URL}/api/${API_VERSION}/auth/set-password`,
  },
  USERS: {
    ME: `${API_BASE_URL}/api/${API_VERSION}/users/me`,
  },
  STUDENTS: {
    ME: `${API_BASE_URL}/api/${API_VERSION}/students/me`,
  },
  COURSES: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/courses`,
  },
  OFFERINGS: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/offerings`,
  },
  ENROLLMENTS: {
    MY: `${API_BASE_URL}/api/${API_VERSION}/enrollments/my`,
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/enrollments`,
  },
  SCHEDULES: {
    MY: `${API_BASE_URL}/api/${API_VERSION}/schedules`,
    ME: `${API_BASE_URL}/api/${API_VERSION}/schedules`,
    MY_TODAY: `${API_BASE_URL}/api/${API_VERSION}/schedules/my/today`,
  },
  ASSIGNMENTS: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/assignments`,
    MY: `${API_BASE_URL}/api/${API_VERSION}/assignments/my`,
    MY_SUBMISSIONS: `${API_BASE_URL}/api/${API_VERSION}/assignments/my/submissions`,
    BY_ID: (id) => `${API_BASE_URL}/api/${API_VERSION}/assignments/${id}`,
    SUBMIT: (id) => `${API_BASE_URL}/api/${API_VERSION}/assignments/${id}/submit`,
  },
  EVENTS: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/events`,
    UPCOMING: `${API_BASE_URL}/api/${API_VERSION}/events/upcoming`,
    BY_ID: (id) => `${API_BASE_URL}/api/${API_VERSION}/events/${id}`,
  },
  ANNOUNCEMENTS: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/announcements`,
    BY_ID: (id) => `${API_BASE_URL}/api/${API_VERSION}/announcements/${id}`,
    READ: (id) => `${API_BASE_URL}/api/${API_VERSION}/announcements/${id}/read`,
  },
  ATTENDANCE: {
    MY: `${API_BASE_URL}/api/${API_VERSION}/attendance/my`,
    MY_HISTORY: (offeringId) =>
      `${API_BASE_URL}/api/${API_VERSION}/attendance/my/history/${offeringId}`,
  },
  GRADES: {
    MY: `${API_BASE_URL}/api/${API_VERSION}/grades/my`,
    MY_SUMMARY: `${API_BASE_URL}/api/${API_VERSION}/grades/my/summary`,
    MY_ALL_SEMESTERS: `${API_BASE_URL}/api/${API_VERSION}/grades/my/all-semesters`,
    ALL_SEMESTERS: `${API_BASE_URL}/api/${API_VERSION}/grades/all-semesters`,
  },
  COMMUNITY: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/community/posts`,
    BY_ID: (id) => `${API_BASE_URL}/api/${API_VERSION}/community/posts/${id}`,
    LIKE: (id) => `${API_BASE_URL}/api/${API_VERSION}/community/posts/${id}/like`,
    COMMENTS: (id) => `${API_BASE_URL}/api/${API_VERSION}/community/posts/${id}/comments`,
  },
  NOTIFICATIONS: {
    MY: `${API_BASE_URL}/api/${API_VERSION}/notifications/my`,
    READ: (id) => `${API_BASE_URL}/api/${API_VERSION}/notifications/${id}/read`,
    READ_ALL: `${API_BASE_URL}/api/${API_VERSION}/notifications/read-all`,
    TOKEN: `${API_BASE_URL}/api/${API_VERSION}/notifications/token`,
  },
  AI: {
    BRIEFING: `${API_BASE_URL}/api/${API_VERSION}/ai/briefing`,
    COPILOT: `${API_BASE_URL}/api/${API_VERSION}/ai/copilot`,
    PROJECTION: `${API_BASE_URL}/api/${API_VERSION}/ai/grades/projection`,
    TASKS_PRIORITIZE: `${API_BASE_URL}/api/${API_VERSION}/ai/tasks/prioritize`,
    ATTENDANCE_GUARDIAN: `${API_BASE_URL}/api/${API_VERSION}/ai/attendance-guardian`,
    GPA_GOAL: `${API_BASE_URL}/api/${API_VERSION}/ai/gpa-goal`,
    SMART_SCHEDULE: `${API_BASE_URL}/api/${API_VERSION}/ai/smart-schedule`,
    SKILL_TRENDS: `${API_BASE_URL}/api/${API_VERSION}/ai/skill-trends`,
    ANNOUNCEMENTS_SUMMARY: `${API_BASE_URL}/api/${API_VERSION}/ai/announcements/summary`,
    BRIEF: (topic) =>
      `${API_BASE_URL}/api/${API_VERSION}/ai/brief?topic=${encodeURIComponent(topic)}`,
  },
  UPLOADS: {
    ROOT: `${API_BASE_URL}/api/${API_VERSION}/uploads`,
  },
};

export default API_ENDPOINTS;
