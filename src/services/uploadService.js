import API_ENDPOINTS from "../config/api";
import { getAccessToken } from "./apiClient";

/**
 * Upload an image file using multipart/form-data to POST /api/v1/uploads.
 * @param {string} uri Local file URI from image picker
 * @returns {Promise<string>} Image URL returned by server
 */
export const uploadImage = async (uri) => {
  if (!uri) return null;

  const token = await getAccessToken();
  const formData = new FormData();
  const filename = uri.split("/").pop() || "upload.jpg";
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1].toLowerCase() : "jpg";
  const mimeType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  formData.append("image", {
    uri,
    name: filename,
    type: mimeType,
  });

  const res = await fetch(API_ENDPOINTS.UPLOADS.ROOT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || data?.error || "Image upload failed");
  }

  return data?.data?.imageUrl || null;
};
