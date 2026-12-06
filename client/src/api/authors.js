import { apiRequest } from "./request.js";

export async function listAuthors(signal) {
  const { data } = await apiRequest("/api/authors", { signal });
  return Array.isArray(data) ? data : [];
}

export async function createAuthor(authorData) {
  const { data } = await apiRequest("/api/authors", {
    method: "POST",
    body: authorData
  });
  return data;
}

export async function patchAuthor(id, updates) {
  const { data } = await apiRequest(`/api/authors/${id}`, {
    method: "PATCH",
    body: updates
  });
  return data;
}

export async function deleteAuthor(id) {
  await apiRequest(`/api/authors/${id}`, {
    method: "DELETE"
  });
}
