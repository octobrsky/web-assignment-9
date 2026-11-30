import { request } from "./request.js";

export async function fetchAuthors(signal) {
  const { data } = await request("/api/authors", { signal });
  return data;
}

export async function createAuthor(authorData) {
  const { data } = await request("/api/authors", { method: "POST", body: authorData });
  return data;
}

export async function removeAuthor(id) {
  await request(`/api/authors/${id}`, { method: "DELETE" });
}
