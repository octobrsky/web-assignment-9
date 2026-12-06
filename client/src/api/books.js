import { apiRequest } from "./request.js";

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value).trim());
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export async function listBooks(filters = {}, signal) {
  const qs = buildQuery(filters);
  const { data, headers } = await apiRequest(`/api/books${qs}`, { signal });
  const totalHeader = headers.get("X-Total-Count");
  const total = totalHeader !== null ? Number(totalHeader) : Array.isArray(data) ? data.length : 0;
  return { books: Array.isArray(data) ? data : [], total };
}

export async function getBook(id, signal) {
  const { data } = await apiRequest(`/api/books/${id}`, { signal });
  return data;
}

export async function createBook(bookData) {
  const { data } = await apiRequest("/api/books", {
    method: "POST",
    body: bookData
  });
  return data;
}

export async function updateBook(id, bookData) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: "PUT",
    body: bookData
  });
  return data;
}

export async function patchBook(id, updates) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: "PATCH",
    body: updates
  });
  return data;
}

export async function deleteBook(id) {
  await apiRequest(`/api/books/${id}`, {
    method: "DELETE"
  });
}

export async function getStats(signal) {
  const { data } = await apiRequest("/api/stats", { signal });
  return data;
}
