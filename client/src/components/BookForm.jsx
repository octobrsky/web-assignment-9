import { useState, useEffect } from "react";

const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

export function BookForm({ authors, editingBook, onSubmit, onCancelEdit, submitting }) {
  const defaultAuthorId = authors.length > 0 ? authors[0].id : "";

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState(defaultAuthorId);
  const [year, setYear] = useState(new Date().getFullYear());
  const [genre, setGenre] = useState("fiction");
  const [read, setRead] = useState(false);
  const [rating, setRating] = useState("");
  const [tagsText, setTagsText] = useState("");

  useEffect(() => {
    if (editingBook) {
      setTitle(editingBook.title);
      setAuthor(editingBook.author?.id || defaultAuthorId);
      setYear(editingBook.year);
      setGenre(editingBook.genre);
      setRead(editingBook.read);
      setRating(editingBook.rating === null ? "" : String(editingBook.rating));
      setTagsText(Array.isArray(editingBook.tags) ? editingBook.tags.join(", ") : "");
    } else {
      setTitle("");
      setAuthor(defaultAuthorId);
      setYear(new Date().getFullYear());
      setGenre("fiction");
      setRead(false);
      setRating("");
      setTagsText("");
    }
  }, [editingBook, defaultAuthorId]);

  function handleReadChange(checked) {
    setRead(checked);
    if (!checked) setRating("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    const payload = {
      title,
      author,
      year: Number(year),
      genre,
      read,
      rating: read && rating !== "" ? Number(rating) : null,
      tags: parsedTags
    };

    const ok = await onSubmit(payload, editingBook ? editingBook.id : null);
    if (ok && !editingBook) {
      setTitle("");
      setYear(new Date().getFullYear());
      setGenre("fiction");
      setRead(false);
      setRating("");
      setTagsText("");
    }
  }

  return (
    <form className="card book-form" onSubmit={handleSubmit}>
      <h2>{editingBook ? "Edit Book" : "Add a New Book"}</h2>

      <div className="form-grid">
        <label>
          Title
          <input
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label>
          Author
          <select
            required
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          >
            {authors.length === 0 && <option value="">No authors available</option>}
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Year
          <input
            type="number"
            required
            min={1000}
            max={new Date().getFullYear()}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </label>

        <label>
          Genre
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tags (comma-separated, max 5)
          <input
            type="text"
            placeholder="sci-fi, classic"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={read}
            onChange={(e) => handleReadChange(e.target.checked)}
          />
          Already Read
        </label>

        <label>
          Rating (1–5)
          <select
            disabled={!read}
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          >
            <option value="">No rating</option>
            <option value="1">1 ★</option>
            <option value="2">2 ★★</option>
            <option value="3">3 ★★★</option>
            <option value="4">4 ★★★★</option>
            <option value="5">5 ★★★★★</option>
          </select>
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" disabled={submitting || authors.length === 0}>
          {submitting ? "Saving..." : editingBook ? "Save Changes (PUT)" : "Add Book (POST)"}
        </button>
        {editingBook && (
          <button type="button" className="btn-secondary" onClick={onCancelEdit} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
