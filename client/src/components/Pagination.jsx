export function Pagination({ page, limit, totalCount, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="btn-secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ← Previous
      </button>

      <span className="page-info">
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total)
      </span>

      <button
        type="button"
        className="btn-secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next →
      </button>
    </nav>
  );
}
