import React, { useMemo } from "react";

const sortOptions = [
  { value: "relevance", label: "Best match" },
  { value: "newest", label: "Newest first" },
  { value: "priceAsc", label: "Price: Low to High" },
  { value: "priceDesc", label: "Price: High to Low" },
  { value: "storage", label: "Largest storage" },
];

export default function Filters({
  filters,
  facets,
  sortBy,
  onSortChange,
  onChange,
  onReset,
}) {
  const priceStats = facets.priceStats;
  const storageStats = facets.storageStats;

  const activeFilters = useMemo(() => {
    const items = [];
    filters.brands.forEach((item) =>
      items.push({ type: "brands", value: item })
    );
    filters.colors.forEach((item) =>
      items.push({ type: "colors", value: item })
    );
    if (filters.minPrice || filters.maxPrice) {
      items.push({
        type: "price",
        value: `${filters.minPrice || "any"} – ${filters.maxPrice || "any"}`,
      });
    }
    if (filters.storageMin || filters.storageMax) {
      items.push({
        type: "storage",
        value: `${filters.storageMin || "any"} – ${
          filters.storageMax || "any"
        }`,
      });
    }

    return items;
  }, [filters]);

  const toggleMultiSelect = (key, value) => {
    onChange((prev) => {
      const set = new Set(prev[key]);
      if (set.has(value)) {
        set.delete(value);
      } else {
        set.add(value);
      }
      return { ...prev, [key]: Array.from(set) };
    });
  };

  const handleNumericChange = (key, value) => {
    onChange((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const removeFilter = (item) => {
    switch (item.type) {
      case "brands":
      case "colors":
        onChange((prev) => ({
          ...prev,
          [item.type]: prev[item.type].filter((value) => value !== item.value),
        }));
        break;
      case "price":
        onChange((prev) => ({
          ...prev,
          minPrice: "",
          maxPrice: "",
        }));
        break;
      case "storage":
        onChange((prev) => ({
          ...prev,
          storageMin: "",
          storageMax: "",
        }));
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Sort by
        </span>
        <select
          value={sortBy}
          onChange={(event) => onSortChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm hover:border-emerald-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Brands
          </span>
          {facets.brands.length > 0 && (
            <span className="text-[11px] text-slate-400">
              {facets.brands.length} options
            </span>
          )}
        </div>
        <div className="grid gap-2">
          {facets.brands.length === 0 && (
            <p className="text-xs text-slate-400">No brand data available.</p>
          )}
          {facets.brands.map((bucket) => {
            const isActive = filters.brands.includes(bucket.key);
            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => toggleMultiSelect("brands", bucket.key)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 ${
                  isActive
                    ? "border-emerald-400/70 bg-emerald-50 text-emerald-600"
                    : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                }`}
              >
                <span className="font-medium">{bucket.key}</span>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                  {bucket.doc_count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Colors
        </span>
        <div className="flex flex-wrap gap-2">
          {facets.colors.length === 0 && (
            <p className="text-xs text-slate-400">No color data available.</p>
          )}
          {facets.colors.map((bucket) => {
            const isActive = filters.colors.includes(bucket.key);
            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => toggleMultiSelect("colors", bucket.key)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 ${
                  isActive
                    ? "border-emerald-400/70 bg-emerald-50 text-emerald-600"
                    : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                }`}
              >
                {bucket.key}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Price (USD)
        </span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-slate-400">Min</label>
            <input
              type="number"
              value={filters.minPrice}
              onChange={(event) =>
                handleNumericChange("minPrice", event.target.value)
              }
              placeholder={
                Number.isFinite(priceStats?.min)
                  ? Math.floor(priceStats.min).toLocaleString()
                  : ""
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Max</label>
            <input
              type="number"
              value={filters.maxPrice}
              onChange={(event) =>
                handleNumericChange("maxPrice", event.target.value)
              }
              placeholder={
                Number.isFinite(priceStats?.max)
                  ? Math.ceil(priceStats.max).toLocaleString()
                  : ""
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Storage (GB)
        </span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-slate-400">Min</label>
            <input
              type="number"
              value={filters.storageMin}
              onChange={(event) =>
                handleNumericChange("storageMin", event.target.value)
              }
              placeholder={
                Number.isFinite(storageStats?.min)
                  ? Math.floor(storageStats.min).toString()
                  : ""
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Max</label>
            <input
              type="number"
              value={filters.storageMax}
              onChange={(event) =>
                handleNumericChange("storageMax", event.target.value)
              }
              placeholder={
                Number.isFinite(storageStats?.max)
                  ? Math.ceil(storageStats.max).toString()
                  : ""
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
        </div>
      </section>

      {activeFilters.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active filters
            </span>
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-semibold text-emerald-600 transition hover:text-emerald-500"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeFilters.map((item) => (
              <span
                key={`${item.type}-${item.value}`}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-600 ring-1 ring-emerald-200"
              >
                {item.value}
                <button
                  type="button"
                  onClick={() => removeFilter(item)}
                  className="text-emerald-400 transition hover:text-emerald-600"
                  aria-label="Remove filter"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {activeFilters.length === 0 && (
        <button
          type="button"
          onClick={onReset}
          className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-emerald-400 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
        >
          Reset filters
        </button>
      )}
    </div>
  );
}
