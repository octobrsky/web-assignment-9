import { useState } from "react";

export function AuthorManager({ authors, onCreateAuthor, onDeleteAuthor, busy }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = { name };
    if (born !== "") {
      payload.born = Number(born);
    }
    const ok = await onCreateAuthor(payload);
    if (ok) {
      setName("");
      setBorn("");
    }
  }

  return (
    <section className="card author-manager" aria-label="Manage Authors">
      <h2>Authors</h2>
      <form className="author-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="New author name..."
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="number"
          placeholder="Birth year (optional)"
          min={1000}
          max={new Date().getFullYear()}
          value={born}
          onChange={(e) => setBorn(e.target.value)}
        />
        <button type="submit" disabled={busy}>
          {busy ? "Saving..." : "Add Author"}
        </button>
      </form>

      {authors.length > 0 && (
        <ul className="author-list">
          {authors.map((author) => (
            <li key={author.id} className="author-chip">
              <span>
                <strong>{author.name}</strong>
                {author.born ? ` (${author.born})` : ""}
              </span>
              <button
                type="button"
                className="btn-danger btn-xs"
                disabled={busy}
                onClick={() => onDeleteAuthor(author.id)}
                title={`Delete ${author.name}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
