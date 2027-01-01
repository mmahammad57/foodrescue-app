import './Pagination.css';

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalItems === 0) {
    return null;
  }

  const { page, limit, totalItems, totalPages, hasPreviousPage, hasNextPage } = pagination;
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, totalItems);

  // Build simple array [1, 2, ..., totalPages]
  const pageNumbers = [];
  for (let num = 1; num <= totalPages; num += 1) {
    pageNumbers.push(num);
  }

  return (
    <nav className="pagination" aria-label="Listings pagination">
      <p className="pagination__summary">
        Showing <strong>{startItem}–{endItem}</strong> of <strong>{totalItems}</strong> batches
      </p>

      {totalPages > 1 && (
        <div className="pagination__controls">
          <button
            type="button"
            className="btn btn--secondary pagination__btn"
            disabled={!hasPreviousPage}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>

          <div className="pagination__pages">
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                className={`pagination__page-btn${
                  num === page ? ' pagination__page-btn--active' : ''
                }`}
                aria-current={num === page ? 'page' : undefined}
                onClick={() => onPageChange(num)}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn--secondary pagination__btn"
            disabled={!hasNextPage}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </nav>
  );
}

export default Pagination;
