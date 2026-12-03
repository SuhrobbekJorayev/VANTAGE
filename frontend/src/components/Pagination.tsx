interface PaginationProps {
  page: number
  total: number
  pageSize: number
  onPage: (page: number) => void
}

export function Pagination({ page, total, pageSize, onPage }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pageCount)

  return (
    <nav className="pager" aria-label="Sahifalar">
      <span className="muted small">
        Jami {total} ta · {current}-sahifa / {pageCount}
      </span>
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onPage(current - 1)}
          disabled={current <= 1}
        >
          Oldingi
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onPage(current + 1)}
          disabled={current >= pageCount}
        >
          Keyingi
        </button>
      </div>
    </nav>
  )
}
