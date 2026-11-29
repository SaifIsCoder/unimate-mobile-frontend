import { Platform } from "react-native";

// A physical device needs a reachable backend origin in EXPO_PUBLIC_API_BASE_URL.
const configuredBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const defaultBase =
  Platform.OS === "android" ? "http://10.0.2.2:5000" : "http://localhost:5000";

const API_BASE_URL = (configuredBase || defaultBase)
  .replace(/\/+$/, "")
  .replace(/(?:\/api(?:\/v1)?)+$/, "");
const API_ROOT = `${API_BASE_URL}/api/v1`;

export const API_ENDPOINTS = {
  BASE_URL: API_BASE_URL,
  AUTH: {
    LOGIN: `${API_ROOT}/auth/login`,
    REFRESH: `${API_ROOT}/auth/refresh`,
    LOGOUT: `${API_ROOT}/auth/logout`,
  },
  USERS: {
    ME: `${API_ROOT}/users/me`,
  },
  COURSES: {
    ROOT: `${API_ROOT}/courses`,
  },
  OFFERINGS: {
    ROOT: `${API_ROOT}/offerings`,
  },
  ENROLLMENTS: {
    MY: `${API_ROOT}/enrollments/my`,
    ROOT: `${API_ROOT}/enrollments`,
  },
  SCHEDULES: {
    MY: `${API_ROOT}/schedules`,
    MY_TODAY: `${API_ROOT}/schedules/my/today`,
  },
  ASSIGNMENTS: {
    ROOT: `${API_ROOT}/assignments`,
    MY: `${API_ROOT}/assignments/my`,
    MY_SUBMISSIONS: `${API_ROOT}/assignments/my/submissions`,
    BY_ID: (id) => `${API_ROOT}/assignments/${id}`,
    SUBMIT: (id) => `${API_ROOT}/assignments/${id}/submit`,
  },
  EVENTS: {
    ROOT: `${API_ROOT}/events`,
    UPCOMING: `${API_ROOT}/events/upcoming`,
    BY_ID: (id) => `${API_ROOT}/events/${id}`,
  },
  ANNOUNCEMENTS: {
    ROOT: `${API_ROOT}/announcements`,
    BY_ID: (id) => `${API_ROOT}/announcements/${id}`,
    READ: (id) => `${API_ROOT}/announcements/${id}/read`,
  },
  ATTENDANCE: {
    MY: `${API_ROOT}/attendance/my`,
  },
  GRADES: {
    MY: `${API_ROOT}/grades/my`,
    MY_SUMMARY: `${API_ROOT}/grades/my/summary`,
    MY_ALL_SEMESTERS: `${API_ROOT}/grades/my/all-semesters`,
  },
  COMMUNITY: {
    ROOT: `${API_ROOT}/community/posts`,
    LIKE: (id) => `${API_ROOT}/community/posts/${id}/like`,
    COMMENTS: (id) => `${API_ROOT}/community/posts/${id}/comments`,
  },
  NOTIFICATIONS: {
    MY: `${API_ROOT}/notifications/my`,
    READ: (id) => `${API_ROOT}/notifications/${id}/read`,
  },
  AI: {
    BRIEFING: `${API_ROOT}/ai/briefing`,
    ANNOUNCEMENTS_SUMMARY: `${API_ROOT}/ai/announcements/summary`,
    GRADE_PROJECTION: `${API_ROOT}/ai/grades/projection`,
  },
  UPLOADS: {
    ROOT: `${API_ROOT}/uploads`,
  }
};

export default API_ENDPOINTS;
