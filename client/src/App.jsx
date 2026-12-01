import { useState, useEffect, useCallback } from "react";
import {
  fetchBooks,
  fetchStats,
  createBook,
  updateBookPut,
  patchBook,
  removeBook
} from "./api/books.js";
import { fetchAuthors, createAuthor, removeAuthor } from "./api/authors.js";
import { StatsPanel } from "./components/StatsPanel.jsx";
import { AuthorManager } from "./components/AuthorManager.jsx";
import { FilterBar } from "./components/FilterBar.jsx";
import { BookForm } from "./components/BookForm.jsx";
import { BookList } from "./components/BookList.jsx";
import { Pagination } from "./components/Pagination.jsx";

export default function App() {
  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);

  const [filters, setFilters] = useState({
    q: "",
    genre: "",
    read: "",
    author: "",
    tag: "",
    sort: "createdAt",
    order: "asc",
    limit: 5,
    page: 1
  });

  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [authorBusy, setAuthorBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editingBook, setEditingBook] = useState(null);

  const loadAll = useCallback(
    async (signal) => {
      setLoading(true);
      setErrorInfo(null);
      try {
        const [booksRes, statsData, authorsData] = await Promise.all([
          fetchBooks(filters, signal),
          fetchStats(signal),
          fetchAuthors(signal)
        ]);
        setBooks(booksRes.books);
        setTotalCount(booksRes.totalCount);
        setStats(statsData);
        setAuthors(authorsData);
      } catch (err) {
        if (err.name === "AbortError") return;
        setErrorInfo({ message: err.message, details: err.details || [] });
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  async function handleCreateAuthor(payload) {
    setAuthorBusy(true);
    setErrorInfo(null);
    try {
      await createAuthor(payload);
      await loadAll();
      return true;
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
      return false;
    } finally {
      setAuthorBusy(false);
    }
  }

  async function handleDeleteAuthor(authorId) {
    setAuthorBusy(true);
    setErrorInfo(null);
    try {
      await removeAuthor(authorId);
      if (filters.author === authorId) {
        setFilters((prev) => ({ ...prev, author: "", page: 1 }));
      } else {
        await loadAll();
      }
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
    } finally {
      setAuthorBusy(false);
    }
  }

  async function handleFormSubmit(payload, editId) {
    setSubmitting(true);
    setErrorInfo(null);
    try {
      if (editId !== null) {
        await updateBookPut(editId, payload);
        setEditingBook(null);
      } else {
        await createBook(payload);
      }
      await loadAll();
      return true;
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRead(book) {
    setBusyId(book.id);
    setErrorInfo(null);
    try {
      const nextRead = !book.read;
      const patchPayload = nextRead ? { read: true } : { read: false, rating: null };
      await patchBook(book.id, patchPayload);
      await loadAll();
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRate(book, newRating) {
    setBusyId(book.id);
    setErrorInfo(null);
    try {
      await patchBook(book.id, { rating: newRating });
      await loadAll();
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteBook(id) {
    setBusyId(id);
    setErrorInfo(null);
    try {
      await removeBook(id);
      if (editingBook && editingBook.id === id) {
        setEditingBook(null);
      }
      if (books.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await loadAll();
      }
    } catch (err) {
      setErrorInfo({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Reading List</h1>
        <p>MongoDB + Mongoose &amp; React Full-Stack Application</p>
      </header>

      {errorInfo && (
        <div className="error-banner" role="alert">
          <strong>Error:</strong> {errorInfo.message}
          {errorInfo.details.length > 0 && (
            <ul className="error-details">
              {errorInfo.details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <StatsPanel stats={stats} />
      <AuthorManager
        authors={authors}
        onCreateAuthor={handleCreateAuthor}
        onDeleteAuthor={handleDeleteAuthor}
        busy={authorBusy}
      />
      <FilterBar filters={filters} authors={authors} onChange={setFilters} />
      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => setEditingBook(null)}
        submitting={submitting}
      />
      <BookList
        books={books}
        loading={loading}
        onToggleRead={handleToggleRead}
        onRate={handleRate}
        onEdit={setEditingBook}
        onDelete={handleDeleteBook}
        busyId={busyId}
      />
      <Pagination
        page={filters.page}
        limit={filters.limit}
        totalCount={totalCount}
        onPageChange={(newPage) => setFilters((prev) => ({ ...prev, page: newPage }))}
      />
    </div>
  );
}
