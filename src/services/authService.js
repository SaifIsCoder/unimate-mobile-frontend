import AsyncStorage from "@react-native-async-storage/async-storage";
import API_ENDPOINTS from "../config/api";
import {
  ApiError,
  apiRequest,
  setTokens,
  clearTokens,
  setUserProfile,
  getUserProfile,
  getAccessToken,
  getRefreshToken,
} from "./apiClient";
import { EMAIL_REGEX, STRONG_PASSWORD_REGEX, normalizeEmail } from "../utils/validation";
import { clearAICache } from "./aiService";

const LOGIN_ATTEMPT_KEY = "login_attempt_meta";

const normalizeTenantCode = (tenantCode) =>
  String(tenantCode || "")
    .trim()
    .toUpperCase();

const assertEmail = (email) => {
  if (!EMAIL_REGEX.test(email)) {
    throw new Error("Please enter a valid email address.");
  }
};

const assertPasswordStrength = (password) => {
  if (!password || password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  if (!STRONG_PASSWORD_REGEX.test(password)) {
    throw new Error(
      "Password must include uppercase, lowercase, number, and special character."
    );
  }
};

const assertTenantCode = (tenantCode) => {
  if (!tenantCode) {
    throw new Error("University code is required.");
  }
};

const resetLoginAttempts = async () => {
  try {
    await AsyncStorage.removeItem(LOGIN_ATTEMPT_KEY);
  } catch (error) {
    console.error("Error clearing login attempt metadata:", error);
  }
};

/**
 * Authenticate user against UniMate API
 */
/**
 * Authenticate user against UniMate API
 */
export const loginUser = async (email, password, tenantCode) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedTenantCode = normalizeTenantCode(tenantCode);

  if (!normalizedEmail || !password || !normalizedTenantCode) {
    throw new Error("Email, password, and university code are required.");
  }

  assertEmail(normalizedEmail);
  assertTenantCode(normalizedTenantCode);

  const payload = {
    email: normalizedEmail,
    password,
  };

  const response = await fetch(API_ENDPOINTS.AUTH.LOGIN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    throw new ApiError(
      errorPayload?.message ||
        errorPayload?.error?.message ||
        errorPayload?.error ||
        "Invalid credentials.",
      response.status,
      errorPayload
    );
  }

  const { data } = await response.json();
  const { user, accessToken, refreshToken } = data;

  await setTokens({ accessToken, refreshToken });
  await setUserProfile(user);
  await resetLoginAttempts();

  return user;
};

/**
 * Fetch current user profile
 */
export const getCurrentUser = async () => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Failed to load user profile: no active session.");
  }

  try {
    const response = await apiRequest(API_ENDPOINTS.USERS.ME);
    const user = response.data;
    await setUserProfile(user);
    return user;
  } catch (error) {
    throw new Error("Failed to load user profile from server.");
  }
};

/**
 * Set new user password
 */
export const setUserPassword = async (newPassword) => {
  assertPasswordStrength(newPassword);
  return apiRequest(API_ENDPOINTS.AUTH.SET_PASSWORD, {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  });
};

/**
 * Logout
 */
export const logoutUser = async () => {
  try {
    const refreshToken = await getRefreshToken();
    await apiRequest(API_ENDPOINTS.AUTH.LOGOUT, {
      method: "POST",
      ...(refreshToken ? { body: JSON.stringify({ refreshToken }) } : {}),
    }).catch(() => {});
  } finally {
    clearAICache();
    await clearTokens();
  }
};

/**
 * Load cached user profile
 */
export const loadCachedUser = async () => {
  return getUserProfile();
};
