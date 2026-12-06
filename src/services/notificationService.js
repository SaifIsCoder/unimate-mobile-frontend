import { Platform } from "react-native";
import API_ENDPOINTS from "../config/api";
import { apiRequest, getAccessToken } from "./apiClient";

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

export const getMyNotifications = async (params = { page: 1, limit: 50 }) => {
  const token = await getAccessToken();
  if (!token) return [];

  try {
    const res = await apiRequest(API_ENDPOINTS.NOTIFICATIONS.MY + buildQuery(params));
    return Array.isArray(res?.data) ? res.data : [];
  } catch (error) {
    if (error?.status === 401 || error?.status === 403) return [];
    throw error;
  }
};

export const markNotificationRead = (id) =>
  apiRequest(API_ENDPOINTS.NOTIFICATIONS.READ(id), { method: "PATCH" });

export const markAllNotificationsRead = () =>
  apiRequest(API_ENDPOINTS.NOTIFICATIONS.READ_ALL, { method: "PATCH" });

export const registerPushToken = async () => {
  if (Platform.OS === "web" || !Notifications?.getDevicePushTokenAsync) {
    return null;
  }

  try {
    const token = await getAccessToken();
    if (!token) return null;

    const hasPermission = await requestPermissions();
    if (!hasPermission) return null;

    if (Platform.OS === "android" && Notifications.setNotificationChannelAsync) {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance?.MAX || 4,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    const deviceToken = await Notifications.getDevicePushTokenAsync();
    const pushToken = deviceToken?.data;
    if (!pushToken || typeof pushToken !== "string") return null;

    await apiRequest(API_ENDPOINTS.NOTIFICATIONS.TOKEN, {
      method: "POST",
      body: JSON.stringify({ token: pushToken }),
    });
    return pushToken;
  } catch (error) {
    console.warn(
      "[notificationService] Failed to register FCM push token:",
      error?.message
    );
    return null;
  }
};

// Gracefully handle expo-notifications in Expo Go or runtimes where native modules
// (like ExpoTopicSubscriptionModule) are not available
let Notifications = null;
try {
  // eslint-disable-next-line global-require
  Notifications = require("expo-notifications");
  if (Notifications?.setNotificationHandler) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  }
} catch (error) {
  // Common when running in Expo Go where native topic subscription or remote notification modules are not bundled
  console.warn(
    "[notificationService] expo-notifications native module unavailable in this environment (e.g. Expo Go). Push/local device notifications are disabled:",
    error?.message
  );
}

/**
 * Request notification permissions
 */
export const requestPermissions = async () => {
  if (!Notifications?.getPermissionsAsync) return false;
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.info("Notification permissions not granted");
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error requesting notification permissions:", error);
    return false;
  }
};

/**
 * Schedule a notification
 */
export const scheduleNotification = async (title, body, data = {}) => {
  if (!Notifications?.scheduleNotificationAsync) return null;
  try {
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      console.info("Notification permissions not granted");
      return null;
    }

    // For Android, we need to create a channel
    if (Platform.OS === "android" && Notifications.setNotificationChannelAsync) {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance?.MAX || 4,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null, // null means show immediately
    });

    return notificationId;
  } catch (error) {
    console.error("Error scheduling notification:", error);
    return null;
  }
};

/**
 * Schedule a notification after a delay (in seconds)
 */
export const scheduleDelayedNotification = async (title, body, seconds, data = {}) => {
  if (!Notifications?.scheduleNotificationAsync) return null;
  try {
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      console.info("Notification permissions not granted");
      return null;
    }

    if (Platform.OS === "android" && Notifications.setNotificationChannelAsync) {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance?.MAX || 4,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: {
        seconds,
      },
    });

    return notificationId;
  } catch (error) {
    console.error("Error scheduling delayed notification:", error);
    return null;
  }
};

/**
 * Cancel a scheduled notification
 */
export const cancelNotification = async (notificationId) => {
  if (!Notifications?.cancelScheduledNotificationAsync) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error("Error canceling notification:", error);
  }
};

/**
 * Cancel all scheduled notifications
 */
export const cancelAllNotifications = async () => {
  if (!Notifications?.cancelAllScheduledNotificationsAsync) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error("Error canceling all notifications:", error);
  }
};

/**
 * Get all scheduled notifications
 */
export const getAllScheduledNotifications = async () => {
  if (!Notifications?.getAllScheduledNotificationsAsync) return [];
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error("Error getting scheduled notifications:", error);
    return [];
  }
};
