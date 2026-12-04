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

export const listCommunityPosts = async (params = { page: 1, limit: 20 }) => {
  const res = await apiRequest(API_ENDPOINTS.COMMUNITY.ROOT + buildQuery(params));
  return Array.isArray(res?.data) ? res.data : [];
};

export const createCommunityPost = (payload) =>
  apiRequest(API_ENDPOINTS.COMMUNITY.ROOT, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getPost = async (id) => {
  const res = await apiRequest(API_ENDPOINTS.COMMUNITY.BY_ID(id));
  return res?.data;
};

export const toggleLike = async (id, currentlyLiked = false) => {
  try {
    return await apiRequest(API_ENDPOINTS.COMMUNITY.LIKE(id), {
      method: currentlyLiked ? "DELETE" : "POST",
    });
  } catch (err) {
    // If we tried to like, but server says already liked, treat as idempotent success
    if (
      !currentlyLiked &&
      err?.status === 400 &&
      (err?.message?.includes("already liked") ||
        err?.payload?.error?.message?.includes("already liked"))
    ) {
      return { success: true, message: "Already liked" };
    }
    // If we tried to unlike, but server says already unliked / not found, treat as idempotent success
    if (
      currentlyLiked &&
      (err?.status === 404 ||
        (err?.status === 400 && err?.message?.includes("not liked")))
    ) {
      return { success: true, message: "Already unliked" };
    }
    throw err;
  }
};

export const getComments = async (id, params = { page: 1, limit: 20 }) => {
  try {
    const res = await apiRequest(API_ENDPOINTS.COMMUNITY.BY_ID(id) + buildQuery(params));
    return Array.isArray(res?.data?.comments) ? res.data.comments : [];
  } catch (err) {
    console.error("Failed to load comments:", err?.message);
    return [];
  }
};

export const createComment = (id, payload) =>
  apiRequest(API_ENDPOINTS.COMMUNITY.COMMENTS(id), {
    method: "POST",
    body: JSON.stringify(payload),
  });
