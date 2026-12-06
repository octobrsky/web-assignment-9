import { useState } from "react";
import { createAuthor, deleteAuthor, patchAuthor } from "../api/authors.js";

export function AuthorManager({ authors, currentUser, onAuthorsChanged }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editBorn, setEditBorn] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorDetails, setErrorDetails] = useState([]);

  const isAdmin = currentUser?.role === "admin";

  function clearErrors() {
    setErrorMessage("");
    setErrorDetails([]);
  }

  async function handleCreate(event) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    clearErrors();

    const payload = { name: name.trim() };
    if (born.trim() !== "") {
      payload.born = Number(born);
    }

    try {
      await createAuthor(payload);
      setName("");
      setBorn("");
      if (onAuthorsChanged) {
        await onAuthorsChanged();
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to add author");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(author) {
    clearErrors();
    setEditingId(author.id);
    setEditName(author.name || "");
    setEditBorn(author.born !== null && author.born !== undefined ? String(author.born) : "");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditBorn("");
    clearErrors();
  }

  async function handleSaveEdit(event, authorId) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    clearErrors();

    const payload = {
      name: editName.trim(),
      born: editBorn.trim() === "" ? null : Number(editBorn)
    };

    try {
      await patchAuthor(authorId, payload);
      setEditingId(null);
      setEditName("");
      setEditBorn("");
      if (onAuthorsChanged) {
        await onAuthorsChanged();
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to update author");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(authorId) {
    if (submitting) return;

    setSubmitting(true);
    clearErrors();

    try {
      await deleteAuthor(authorId);
      if (editingId === authorId) {
        cancelEdit();
      }
      if (onAuthorsChanged) {
        await onAuthorsChanged();
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to delete author");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel author-manager">
      <h2>Authors</h2>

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

      <form onSubmit={handleCreate} className="inline-form">
        <input
          type="text"
          placeholder="Author name"
          aria-label="Author name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={submitting}
          required
        />
        <input
          type="number"
          placeholder="Birth year (optional)"
          aria-label="Birth year"
          value={born}
          onChange={(e) => setBorn(e.target.value)}
          disabled={submitting}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : "Add Author"}
        </button>
      </form>

      <ul className="author-list">
        {authors.map((author) => (
          <li key={author.id} className="author-item">
            {isAdmin && editingId === author.id ? (
              <form onSubmit={(e) => handleSaveEdit(e, author.id)} className="inline-edit-form">
                <input
                  type="text"
                  aria-label="Edit author name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  disabled={submitting}
                  required
                />
                <input
                  type="number"
                  aria-label="Edit birth year"
                  value={editBorn}
                  onChange={(e) => setEditBorn(e.target.value)}
                  disabled={submitting}
                />
                <button type="submit" disabled={submitting}>
                  Save
                </button>
                <button type="button" onClick={cancelEdit} disabled={submitting}>
                  Cancel
                </button>
              </form>
            ) : (
              <div className="author-row">
                <span>
                  <strong>{author.name}</strong>
                  {author.born !== null && author.born !== undefined ? ` (${author.born})` : ""}
                </span>
                {isAdmin && (
                  <span className="author-actions">
                    <button
                      type="button"
                      onClick={() => startEdit(author)}
                      disabled={submitting}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(author.id)}
                      disabled={submitting}
                    >
                      Delete
                    </button>
                  </span>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
