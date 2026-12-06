import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import { listBooks, createBook, patchBook, deleteBook, getStats } from "../api/books.js";
import { listAuthors } from "../api/authors.js";
import { AuthorManager } from "../components/AuthorManager.jsx";

const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

function resolveAuthorName(book, authors) {
  if (book.author && typeof book.author === "object" && book.author.name) {
    return book.author.name;
  }
  const authorId = typeof book.author === "string" ? book.author : book.author?.id;
  const match = authors.find((a) => a.id === authorId);
  return match ? match.name : "Unknown Author";
}

export function BooksPage() {
  const { user, logout } = useAuth();

  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [authors, setAuthors] = useState([]);

  const [filters, setFilters] = useState({
    q: "",
    genre: "",
    read: "",
    author: "",
    tag: "",
    sort: "createdAt",
    order: "asc",
    page: 1,
    limit: 10
  });

  const [title, setTitle] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [year, setYear] = useState("");
  const [genre, setGenre] = useState("other");
  const [read, setRead] = useState(false);
  const [rating, setRating] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorDetails, setErrorDetails] = useState([]);

  const loadAuthors = useCallback(async (signal) => {
    try {
      const list = await listAuthors(signal);
      setAuthors(list);
      setAuthorId((prev) => prev || (list[0] ? list[0].id : ""));
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMessage(err.message || "Failed to load authors");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    }
  }, []);

  const loadBooksAndStats = useCallback(
    async (activeFilters, signal) => {
      setLoading(true);
      try {
        const [{ books: nextBooks, total: nextTotal }, nextStats] = await Promise.all([
          listBooks(activeFilters, signal),
          getStats(signal)
        ]);
        setBooks(nextBooks);
        setTotal(nextTotal);
        setStats(nextStats);
      } catch (err) {
        if (err.name === "AbortError") return;
        setErrorMessage(err.message || "Failed to load books");
        setErrorDetails(Array.isArray(err.details) ? err.details : []);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAuthors(controller.signal);
    return () => controller.abort();
  }, [loadAuthors]);

  useEffect(() => {
    const controller = new AbortController();
    loadBooksAndStats(filters, controller.signal);
    return () => controller.abort();
  }, [filters, loadBooksAndStats]);

  async function refreshAll() {
    await Promise.all([loadAuthors(), loadBooksAndStats(filters)]);
  }

  function updateFilter(patch) {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: "page" in patch ? patch.page : 1
    }));
  }

  async function handleCreateBook(event) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    setErrorDetails([]);

    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      author: authorId,
      year: year === "" ? undefined : Number(year),
      genre,
      read,
      rating: read && rating !== "" ? Number(rating) : null,
      tags: parsedTags
    };

    try {
      await createBook(payload);
      setTitle("");
      setYear("");
      setGenre("other");
      setRead(false);
      setRating("");
      setTagsInput("");
      await loadBooksAndStats(filters);
    } catch (err) {
      setErrorMessage(err.message || "Failed to create book");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRead(book) {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage("");
    setErrorDetails([]);

    const nextRead = !book.read;
    const nextRating = nextRead ? book.rating : null;

    try {
      await patchBook(book.id, { read: nextRead, rating: nextRating });
      await loadBooksAndStats(filters);
    } catch (err) {
      setErrorMessage(err.message || "Failed to update book");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBook(bookId) {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage("");
    setErrorDetails([]);

    const shouldStepBack = books.length === 1 && filters.page > 1;
    const nextFilters = shouldStepBack ? { ...filters, page: filters.page - 1 } : filters;

    try {
      await deleteBook(bookId);
      if (shouldStepBack) {
        setFilters(nextFilters);
      } else {
        await loadBooksAndStats(nextFilters);
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to delete book");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / filters.limit));

  return (
    <div className="page-shell">
      <header className="topbar">
        <div>
          <h1>My Reading List</h1>
          <p className="session-info">
            Signed in as <strong>{user?.email}</strong> ({user?.role})
          </p>
        </div>
        <button type="button" onClick={logout}>
          Log out
        </button>
      </header>

      {errorMessage && (
        <div className="error-banner" role="alert">
          <p>{errorMessage}</p>
          {errorDetails.length > 0 && (
            <ul>
              {errorDetails.map((detail, idx) => (
                <li key={`${detail}-${idx}`}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {stats && (
        <section className="panel stats-panel">
          <h2>Statistics</h2>
          <p>
            Total: <strong>{stats.total}</strong> | Read: <strong>{stats.read}</strong> | Unread:{" "}
            <strong>{stats.unread}</strong> | Avg Rating:{" "}
            <strong>{stats.avgRating ?? "N/A"}</strong>
          </p>
        </section>
      )}

      <section className="panel">
        <h2>Add Book</h2>
        <form onSubmit={handleCreateBook} className="book-form">
          <input
            type="text"
            placeholder="Title"
            aria-label="Book title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            required
          />

          <select
            aria-label="Author"
            value={authorId}
            onChange={(e) => setAuthorId(e.target.value)}
            disabled={submitting}
            required
          >
            <option value="">Select author</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Year"
            aria-label="Publication year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            disabled={submitting}
            required
          />

          <select
            aria-label="Genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            disabled={submitting}
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={read}
              onChange={(e) => {
                const checked = e.target.checked;
                setRead(checked);
                if (!checked) setRating("");
              }}
              disabled={submitting}
            />
            Read
          </label>

          {read && (
            <input
              type="number"
              min="1"
              max="5"
              placeholder="Rating (1-5)"
              aria-label="Rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              disabled={submitting}
            />
          )}

          <input
            type="text"
            placeholder="Tags (comma-separated)"
            aria-label="Tags"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            disabled={submitting}
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Adding..." : "Add Book"}
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Filter & Sort</h2>
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Search title"
            aria-label="Search title"
            value={filters.q}
            onChange={(e) => updateFilter({ q: e.target.value })}
          />

          <select
            aria-label="Filter by genre"
            value={filters.genre}
            onChange={(e) => updateFilter({ genre: e.target.value })}
          >
            <option value="">All genres</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by read status"
            value={filters.read}
            onChange={(e) => updateFilter({ read: e.target.value })}
          >
            <option value="">All statuses</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>

          <select
            aria-label="Filter by author"
            value={filters.author}
            onChange={(e) => updateFilter({ author: e.target.value })}
          >
            <option value="">All authors</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Tag"
            aria-label="Filter by tag"
            value={filters.tag}
            onChange={(e) => updateFilter({ tag: e.target.value })}
          />

          <select
            aria-label="Sort field"
            value={filters.sort}
            onChange={(e) => updateFilter({ sort: e.target.value })}
          >
            <option value="createdAt">Created</option>
            <option value="title">Title</option>
            <option value="year">Year</option>
            <option value="rating">Rating</option>
          </select>

          <select
            aria-label="Sort order"
            value={filters.order}
            onChange={(e) => updateFilter({ order: e.target.value })}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </section>

      <section className="panel">
        <h2>Books ({total})</h2>
        {loading ? (
          <p>Loading books...</p>
        ) : books.length === 0 ? (
          <p>No books found.</p>
        ) : (
          <ul className="book-list">
            {books.map((book) => (
              <li key={book.id} className="book-item">
                <div>
                  <strong>{book.title}</strong> — {resolveAuthorName(book, authors)} ({book.year})
                </div>
                <div className="book-meta">
                  <span>Genre: {book.genre}</span>
                  <span>Status: {book.read ? "Read" : "Unread"}</span>
                  {book.rating !== null && book.rating !== undefined && (
                    <span>Rating: {book.rating}/5</span>
                  )}
                  {Array.isArray(book.tags) && book.tags.length > 0 && (
                    <span>Tags: {book.tags.join(", ")}</span>
                  )}
                </div>
                <div className="book-actions">
                  <button
                    type="button"
                    onClick={() => handleToggleRead(book)}
                    disabled={submitting}
                  >
                    Mark as {book.read ? "Unread" : "Read"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBook(book.id)}
                    disabled={submitting}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="pagination">
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() => updateFilter({ page: filters.page - 1 })}
          >
            Previous
          </button>
          <span>
            Page {filters.page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={filters.page >= totalPages || loading}
            onClick={() => updateFilter({ page: filters.page + 1 })}
          >
            Next
          </button>
        </div>
      </section>

      <AuthorManager
        authors={authors}
        currentUser={user}
        onAuthorsChanged={refreshAll}
      />
    </div>
  );
}
