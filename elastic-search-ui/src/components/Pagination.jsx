import React, { useEffect, useMemo, useState } from "react";

const perPageOptions = [10, 20, 40, 80];

export default function Pagination({
  page,
  setPage,
  total,
  perPage,
  onPerPageChange,
  isLoading,
}) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const [gotoValue, setGotoValue] = useState(page.toString());

  useEffect(() => {
    setGotoValue(page.toString());
  }, [page]);

  const pageWindow = useMemo(() => {
    const windowSize = 5;
    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, start + windowSize - 1);

    if (end - start < windowSize - 1) {
      start = Math.max(1, end - windowSize + 1);
    }

    const range = [];
    for (let i = start; i <= end; i += 1) {
      range.push(i);
    }
    return range;
  }, [page, totalPages]);

  const handleNavigate = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    setPage(nextPage);
  };

  const handleGotoSubmit = (event) => {
    event.preventDefault();
    const nextPage = Number.parseInt(gotoValue, 10);
    if (Number.isFinite(nextPage)) {
      handleNavigate(nextPage);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-lg ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
        <div className="flex items-center gap-2">
          <span>Items per page</span>
          <select
            value={perPage}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            disabled={isLoading}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {perPageOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs text-slate-400">
          Total pages: {totalPages.toLocaleString()}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate(1)}
            disabled={page === 1 || isLoading}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            First
          </button>
          <button
            type="button"
            onClick={() => handleNavigate(page - 1)}
            disabled={page === 1 || isLoading}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
        </div>

        <nav
          className="flex items-center gap-1"
          aria-label="Pagination navigation"
        >
          {pageWindow[0] > 1 && (
            <button
              type="button"
              onClick={() => handleNavigate(pageWindow[0] - 1)}
              className="rounded-xl border border-transparent px-3 py-2 text-sm text-slate-400 transition hover:border-slate-200 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            >
              ...
            </button>
          )}
          {pageWindow.map((pageNumber) => {
            const isActive = pageNumber === page;
            return (
              <button
                key={pageNumber}
                type="button"
                onClick={() => handleNavigate(pageNumber)}
                disabled={isActive || isLoading}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-default ${
                  isActive
                    ? "border-emerald-400/70 bg-emerald-50 text-emerald-600 shadow-inner shadow-emerald-100"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-600"
                }`}
              >
                {pageNumber}
              </button>
            );
          })}
          {pageWindow[pageWindow.length - 1] < totalPages && (
            <button
              type="button"
              onClick={() =>
                handleNavigate(pageWindow[pageWindow.length - 1] + 1)
              }
              className="rounded-xl border border-transparent px-3 py-2 text-sm text-slate-400 transition hover:border-slate-200 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            >
              ...
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate(page + 1)}
            disabled={page === totalPages || isLoading}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
          <button
            type="button"
            onClick={() => handleNavigate(totalPages)}
            disabled={page === totalPages || isLoading}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Last
          </button>
        </div>
      </div>

      <form
        onSubmit={handleGotoSubmit}
        className="flex items-center gap-3 text-sm text-slate-500"
      >
        <span>Jump to page</span>
        <input
          type="number"
          min={1}
          max={totalPages}
          value={gotoValue}
          onChange={(event) => setGotoValue(event.target.value)}
          className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Go
        </button>
      </form>
    </div>
  );
}
