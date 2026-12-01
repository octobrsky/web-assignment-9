import { request } from "./request.js";

export async function fetchBooks(params = {}, signal) {
  const searchParams = new URLSearchParams();

  if (params.q && params.q.trim() !== "") searchParams.set("q", params.q.trim());
  if (params.genre) searchParams.set("genre", params.genre);
  if (params.read !== undefined && params.read !== "") searchParams.set("read", params.read);
  if (params.author) searchParams.set("author", params.author);
  if (params.tag && params.tag.trim() !== "") searchParams.set("tag", params.tag.trim());
  if (params.sort) searchParams.set("sort", params.sort);
  if (params.order) searchParams.set("order", params.order);
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.page) searchParams.set("page", String(params.page));

  const queryString = searchParams.toString();
  const path = queryString ? `/api/books?${queryString}` : "/api/books";
  const { data, headers } = await request(path, { signal });
  const totalCount = Number(headers.get("X-Total-Count") ?? data.length);

  return { books: data, totalCount };
}

export async function fetchStats(signal) {
  const { data } = await request("/api/stats", { signal });
  return data;
}

export async function createBook(bookData) {
  const { data } = await request("/api/books", { method: "POST", body: bookData });
  return data;
}

export async function updateBookPut(id, bookData) {
  const { data } = await request(`/api/books/${id}`, { method: "PUT", body: bookData });
  return data;
}

export async function patchBook(id, partialData) {
  const { data } = await request(`/api/books/${id}`, { method: "PATCH", body: partialData });
  return data;
}

export async function removeBook(id) {
  await request(`/api/books/${id}`, { method: "DELETE" });
}
