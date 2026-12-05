import API_ENDPOINTS from "../config/api";
import { apiRequest } from "./apiClient";

/**
 * Fetch current student profile details from GET /api/v1/students/me
 */
export const getMyStudentProfile = async () => {
  const endpoint =
    API_ENDPOINTS.STUDENTS?.ME || `${API_ENDPOINTS.BASE_URL}/api/v1/students/me`;
  const res = await apiRequest(endpoint);
  return res?.data || null;
};

/**
 * Fetch student self user profile from GET /api/v1/users/me
 */
export const getMyUserProfile = async () => {
  const res = await apiRequest(API_ENDPOINTS.USERS.ME);
  return res?.data || null;
};

/**
 * Fetch enrolled courses, instructor info, assessment weights from GET /api/v1/enrollments/my
 */
export const getMyCourseEnrollments = async (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, String(value));
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : "";
  const res = await apiRequest(API_ENDPOINTS.ENROLLMENTS.MY + queryString);
  return Array.isArray(res?.data) ? res.data : [];
};
