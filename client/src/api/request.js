const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

let currentToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  currentToken = typeof token === "string" && token.length > 0 ? token : null;
}

export function getAuthToken() {
  return currentToken;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  const hadToken = Boolean(currentToken);

  if (currentToken) {
    headers.Authorization = `Bearer ${currentToken}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal
  });

  if (response.status === 401 && hadToken && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (response.status === 204) {
    return { data: null, headers: response.headers, status: 204 };
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { error: text } : null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload.error === "string"
        ? payload.error
        : `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = Array.isArray(payload?.details) ? payload.details : [];
    throw err;
  }

  return { data: payload, headers: response.headers, status: response.status };
}
