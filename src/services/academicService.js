import API_ENDPOINTS from "../config/api";
import { apiRequest } from "./apiClient";

const buildQuery = (params) => {
  if (!params) return "";
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, String(value));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : "";
};

// ── Courses ───────────────────────────────────────────────────────────────────
export const listCourses = async (params = { page: 1, limit: 20 }) => {
  const res = await apiRequest(API_ENDPOINTS.COURSES.ROOT + buildQuery(params));
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

// ── Offerings ─────────────────────────────────────────────────────────────────
export const listOfferings = async (params = { page: 1, limit: 20 }) => {
  const res = await apiRequest(API_ENDPOINTS.OFFERINGS.ROOT + buildQuery(params));
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

// ── Enrollments ───────────────────────────────────────────────────────────────
export const listMyEnrollments = async (params = { page: 1, limit: 20 }) => {
  const res = await apiRequest(API_ENDPOINTS.ENROLLMENTS.MY + buildQuery(params));
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

export const listAllEnrollments = async (params = { page: 1, limit: 20 }) => {
  const res = await apiRequest(API_ENDPOINTS.ENROLLMENTS.ROOT + buildQuery(params));
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

// ── Schedules ─────────────────────────────────────────────────────────────────
export const getMySchedule = async (params = {}) => {
  const endpoint = API_ENDPOINTS.SCHEDULES.MY;
  const res = await apiRequest(endpoint + buildQuery(params));
  return res?.data ?? [];
};

export const getWeeklySchedule = async () => {
  const endpoint = API_ENDPOINTS.SCHEDULES.MY;
  const res = await apiRequest(endpoint);
  const data = res?.data;

  // If backend already grouped by days: { days: { Monday: [...] } }
  if (data?.days) {
    return data;
  }

  // If backend returned flat array of schedules:
  if (Array.isArray(data)) {
    const days = data.reduce((acc, sch) => {
      const day = sch.day_of_week;
      if (day) {
        if (!acc[day]) acc[day] = [];
        acc[day].push(sch);
      }
      return acc;
    }, {});
    return { days, list: data };
  }

  return { days: {}, list: [] };
};

export const getTodaySchedule = async () => {
  const res = await apiRequest(API_ENDPOINTS.SCHEDULES.MY_TODAY);
  return Array.isArray(res?.data) ? res.data : [];
};
