import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({ page, totalPages, totalItems, pageSize, onPageChange, itemLabel = "records" }) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="mgmt-pagination">
      <span>
        Showing {start}–{end} of {totalItems} {itemLabel}
      </span>
      <div>
        <button
          type="button"
          className="mgmt-icon-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="mgmt-page-count">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          className="mgmt-icon-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
