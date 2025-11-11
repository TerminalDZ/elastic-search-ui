import React from "react";

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
});

const formatCurrency = (value) =>
  value || value === 0 ? priceFormatter.format(value) : "—";

const formatStorage = (value) =>
  value || value === 0 ? `${value} GB` : "Not specified";

const formatDate = (value) => {
  if (!value) return "Not available";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const firstHighlight = (highlightField) =>
  Array.isArray(highlightField) && highlightField.length > 0
    ? highlightField[0]
    : null;

const SkeletonCard = () => (
  <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-inner shadow-slate-100">
    <div className="h-5 w-40 rounded-full bg-slate-200" />
    <div className="mt-4 h-4 w-24 rounded-full bg-slate-200/80" />
    <div className="mt-6 space-y-3">
      <div className="h-3 w-full rounded-full bg-slate-200/80" />
      <div className="h-3 w-11/12 rounded-full bg-slate-200/70" />
      <div className="h-3 w-10/12 rounded-full bg-slate-200/60" />
    </div>
    <div className="mt-6 flex gap-3">
      <div className="h-9 w-24 rounded-full bg-slate-200" />
      <div className="h-9 w-16 rounded-full bg-slate-200/80" />
    </div>
  </div>
);

export default function ProductList({ products, loading, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, idx) => (
          <SkeletonCard key={`skeleton-${idx}`} />
        ))}
      </div>
    );
  }

  if (!loading && products.length === 0) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-4 text-center text-slate-500">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-7 w-7 text-slate-400"
          >
            <path
              fill="currentColor"
              d="M12 2a7 7 0 0 0-5.6 11.2L5 17.6a1 1 0 0 0 1.4 1.2L10 16.5l.4.2a7 7 0 1 0 1.6-14Z"
              opacity=".35"
            />
            <path
              fill="currentColor"
              d="M9.8 10.6a1 1 0 0 1 1.4 0L12 11.3l.8-.7a1 1 0 0 1 1.4 1.4l-.7.8.7.8a1 1 0 1 1-1.4 1.4l-.8-.7-.8.7a1 1 0 0 1-1.4-1.4l.7-.8-.7-.8a1 1 0 0 1 0-1.4Z"
            />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-700">
            No results found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search or relaxing the filters to discover more
            products.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => {
        const highlightedName = firstHighlight(product.highlight?.name);
        const highlightedDescription = firstHighlight(
          product.highlight?.description
        );
        return (
          <article
            key={product.id ?? product.name}
            className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-lg transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-emerald-100/70"
          >
            <header className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wide text-emerald-600/80">
                    {product.brand || "Unknown brand"}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {highlightedName ? (
                      <span
                        dangerouslySetInnerHTML={{ __html: highlightedName }}
                      />
                    ) : (
                      product.name ?? "Unnamed product"
                    )}
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600 ring-1 ring-emerald-200">
                  {formatCurrency(product.price)}
                </span>
              </div>
              <p className="text-[13px] text-slate-500">
                Release date: {formatDate(product.release_date)}
              </p>
            </header>

            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                Color: {product.color || "Not specified"}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                Storage: {formatStorage(product.storage)}
              </span>
              {(product.description || highlightedDescription) && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  More details
                </span>
              )}
            </div>

            {(highlightedDescription || product.description) && (
              <p className="mt-5 max-h-24 overflow-hidden text-sm leading-relaxed text-slate-600">
                {highlightedDescription ? (
                  <span
                    dangerouslySetInnerHTML={{ __html: highlightedDescription }}
                  />
                ) : (
                  product.description
                )}
              </p>
            )}

            <div className="mt-auto pt-6">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onEdit(product)}
                  className="flex-1 rounded-xl border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(product)}
                  className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-200"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
