const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const DEFAULT_FILTERS = {
  q: "",
  genre: "",
  read: "",
  author: "",
  tag: "",
  sort: "createdAt",
  order: "asc"
};

export function FilterBar({ filters, authors, onChange }) {
  function handleField(field, value) {
    onChange({
      ...filters,
      [field]: value,
      page: 1
    });
  }

  const hasActiveFilters =
    filters.q !== "" ||
    filters.genre !== "" ||
    filters.read !== "" ||
    filters.author !== "" ||
    filters.tag !== "" ||
    filters.sort !== "createdAt" ||
    filters.order !== "asc";

  return (
    <section className="card filter-bar" aria-label="Search and Filter">
      <div className="filter-grid">
        <input
          type="search"
          placeholder="Search book title..."
          value={filters.q}
          onChange={(e) => handleField("q", e.target.value)}
        />

        <select
          value={filters.author}
          onChange={(e) => handleField("author", e.target.value)}
          aria-label="Filter by author"
        >
          <option value="">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          value={filters.genre}
          onChange={(e) => handleField("genre", e.target.value)}
          aria-label="Filter by genre"
        >
          <option value="">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          value={filters.read}
          onChange={(e) => handleField("read", e.target.value)}
          aria-label="Filter by read status"
        >
          <option value="">All Statuses</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>

        <input
          type="text"
          placeholder="Filter by tag..."
          value={filters.tag}
          onChange={(e) => handleField("tag", e.target.value)}
        />

        <select
          value={filters.sort}
          onChange={(e) => handleField("sort", e.target.value)}
          aria-label="Sort by field"
        >
          <option value="createdAt">Sort: Created Date</option>
          <option value="title">Title</option>
          <option value="year">Year</option>
          <option value="rating">Rating</option>
        </select>

        <select
          value={filters.order}
          onChange={(e) => handleField("order", e.target.value)}
          aria-label="Sort direction"
        >
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onChange({ ...DEFAULT_FILTERS, limit: filters.limit, page: 1 })}
          >
            Reset Filters
          </button>
        )}
      </div>
    </section>
  );
}
