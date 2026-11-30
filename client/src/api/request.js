const BASE_URL = import.meta.env.VITE_API_URL;

export async function request(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  const options = { method, headers, signal };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${path}`, options);

  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data && data.error ? data.error : `Request failed with status ${response.status}`;
    const error = new Error(message);
    if (data && Array.isArray(data.details)) {
      error.details = data.details;
    }
    throw error;
  }

  return { data, headers: response.headers };
}
