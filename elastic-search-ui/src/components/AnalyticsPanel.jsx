import React, { useMemo } from "react";

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const formatMonthLabel = (bucket) => {
  if (!bucket?.key_as_string) return "";
  const date = new Date(bucket.key_as_string);
  if (Number.isNaN(date.getTime())) return bucket.key_as_string;
  return date.toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  });
};

const ReleaseTrendChart = ({ buckets }) => {
  const { path, maxValue } = useMemo(() => {
    if (!buckets.length) {
      return { path: "", maxValue: 0 };
    }
    const max = Math.max(...buckets.map((bucket) => bucket.doc_count), 0);
    if (max === 0) return { path: "", maxValue: 0 };
    const width = buckets.length > 1 ? buckets.length - 1 : 1;
    const points = buckets.map((bucket, index) => {
      const x = (index / width) * 100;
      const y = 100 - (bucket.doc_count / max) * 100;
      return `${index === 0 ? "M" : "L"} ${x},${y}`;
    });
    return { path: points.join(" "), maxValue: max };
  }, [buckets]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Release momentum</span>
        <span>
          Peak: <strong>{maxValue}</strong>
        </span>
      </div>
      <div className="relative h-32 w-full overflow-hidden rounded-xl bg-slate-50">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full stroke-emerald-400"
        >
          <path d={path} fill="none" strokeWidth="2" />
        </svg>
      </div>
      <div className="flex justify-between text-xs text-slate-400">
        {buckets.slice(0, 6).map((bucket) => (
          <span key={bucket.key} className="truncate">
            {formatMonthLabel(bucket)}
          </span>
        ))}
      </div>
    </div>
  );
};

const DistributionBars = ({ title, buckets, valueFormatter }) => {
  const max = Math.max(...buckets.map((bucket) => bucket.doc_count), 0);
  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-slate-600">{title}</div>
      <div className="space-y-2">
        {buckets.map((bucket) => (
          <div key={bucket.key} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs text-slate-500">
              <span>{valueFormatter(bucket)}</span>
              <span>{bucket.doc_count.toLocaleString()}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
                style={{
                  width: max ? `${(bucket.doc_count / max) * 100}%` : "0%",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function AnalyticsPanel({ analytics, total }) {
  const {
    metrics,
    releaseTrend,
    priceDistribution,
    storageDistribution,
    brandLeaders,
    recentProducts,
    lastUpdated,
  } = analytics;

  return (
    <section className="grid gap-5 lg:grid-cols-3">
      <div className="card-backdrop col-span-1 space-y-4 p-6">
        <h3 className="text-lg font-semibold text-slate-900">Key metrics</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Total products</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {total.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Average price</p>
            <p className="mt-2 text-2xl font-semibold text-emerald-600">
              {metrics.averagePrice
                ? currencyFormatter.format(metrics.averagePrice)
                : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Price spread</p>
            <p className="mt-2 text-sm text-slate-600">
              Min{" "}
              <strong>
                {metrics.minPrice
                  ? currencyFormatter.format(metrics.minPrice)
                  : "—"}
              </strong>{" "}
              · Max{" "}
              <strong>
                {metrics.maxPrice
                  ? currencyFormatter.format(metrics.maxPrice)
                  : "—"}
              </strong>
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Average storage</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {metrics.averageStorage
                ? `${numberFormatter.format(metrics.averageStorage)} GB`
                : "—"}
            </p>
          </div>
        </div>
        {lastUpdated && (
          <p className="text-xs text-slate-400">
            Last updated {new Date(lastUpdated).toLocaleTimeString()}
          </p>
        )}
      </div>

      <div className="card-backdrop col-span-1 space-y-4 p-6">
        <ReleaseTrendChart buckets={releaseTrend.slice(-12)} />
        <DistributionBars
          title="Price distribution (USD)"
          buckets={priceDistribution.slice(0, 6)}
          valueFormatter={(bucket) => `$${Math.round(bucket.key)}`}
        />
      </div>

      <div className="card-backdrop col-span-1 space-y-4 p-6">
        <DistributionBars
          title="Storage distribution (GB)"
          buckets={storageDistribution.slice(0, 6)}
          valueFormatter={(bucket) => `${bucket.key} GB`}
        />
        <div className="space-y-2">
          <div className="text-sm font-medium text-slate-600">
            Leading brands
          </div>
          <div className="space-y-2">
            {brandLeaders.map((bucket) => (
              <div
                key={bucket.key}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600"
              >
                <span className="font-semibold text-slate-700">
                  {bucket.key}
                </span>
                <span>{bucket.doc_count.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card-backdrop col-span-full space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Recent product activity
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Brand</th>
                <th className="px-3 py-2 font-semibold">Price</th>
                <th className="px-3 py-2 font-semibold">Released</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentProducts.map((product) => (
                <tr key={product.id}>
                  <td className="px-3 py-2 text-slate-700">
                    {product.name || "Unknown"}
                  </td>
                  <td className="px-3 py-2">{product.brand}</td>
                  <td className="px-3 py-2">
                    {product.price != null
                      ? currencyFormatter.format(product.price)
                      : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {product.release_date
                      ? new Date(product.release_date).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
              {recentProducts.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-6 text-center text-sm text-slate-400"
                  >
                    No recent activity found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
