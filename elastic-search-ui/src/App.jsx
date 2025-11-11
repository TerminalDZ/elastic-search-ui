import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";
import SearchBar from "./components/SearchBar";
import Filters from "./components/Filters";
import ProductList from "./components/ProductList";
import Pagination from "./components/Pagination";
import ProductModal from "./components/ProductModal";
import ConfirmDialog from "./components/ConfirmDialog";
import AnalyticsPanel from "./components/AnalyticsPanel";

const ELASTIC_HOST = (process.env.REACT_APP_ELASTIC_HOST ?? "").trim();
const INDEX_NAME = "products";
const ELASTIC_USERNAME = (process.env.REACT_APP_ELASTIC_USERNAME ?? "").trim();
const ELASTIC_PASSWORD = (process.env.REACT_APP_ELASTIC_PASSWORD ?? "").trim();
const AUTH =
  ELASTIC_USERNAME && ELASTIC_PASSWORD
    ? { auth: { username: ELASTIC_USERNAME, password: ELASTIC_PASSWORD } }
    : undefined;

const createInitialFilters = () => ({
  brands: [],
  colors: [],
  minPrice: "",
  maxPrice: "",
  storageMin: "",
  storageMax: "",
});

const emptyProduct = {
  name: "",
  brand: "",
  price: "",
  storage: "",
  color: "",
  release_date: "",
  description: "",
};

export default function App() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(createInitialFilters);
  const [sortBy, setSortBy] = useState("relevance");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [facets, setFacets] = useState({
    brands: [],
    colors: [],
    priceStats: null,
    storageStats: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [isMutating, setIsMutating] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const suggestRequestRef = useRef(null);
  const [analytics, setAnalytics] = useState({
    releaseTrend: [],
    priceDistribution: [],
    storageDistribution: [],
    brandLeaders: [],
    metrics: {
      averagePrice: 0,
      minPrice: 0,
      maxPrice: 0,
      averageStorage: 0,
    },
    recentProducts: [],
    lastUpdated: null,
  });

  const escapeEsQueryString = useCallback(
    (value) => value.replace(/([+\-=&|><!(){}\[\]^"~*?:\\/])/g, "\\$1"),
    []
  );

  const sortClause = useMemo(() => {
    switch (sortBy) {
      case "priceAsc":
        return [{ price: { order: "asc" } }, { _score: { order: "desc" } }];
      case "priceDesc":
        return [{ price: { order: "desc" } }, { _score: { order: "desc" } }];
      case "newest":
        return [
          { release_date: { order: "desc", unmapped_type: "date" } },
          { _score: { order: "desc" } },
        ];
      case "storage":
        return [{ storage: { order: "desc" } }, { _score: { order: "desc" } }];
      default:
        return [{ _score: { order: "desc" } }];
    }
  }, [sortBy]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    if (!ELASTIC_HOST) {
      setError(
        "Elasticsearch host is not configured. Please set REACT_APP_ELASTIC_HOST in your environment."
      );
      setLoading(false);
      return;
    }

    const filtersToApply = [
      filters.brands.length
        ? { terms: { "brand.keyword": filters.brands } }
        : null,
      filters.colors.length
        ? { terms: { "color.keyword": filters.colors } }
        : null,
      filters.minPrice
        ? { range: { price: { gte: Number(filters.minPrice) } } }
        : null,
      filters.maxPrice
        ? { range: { price: { lte: Number(filters.maxPrice) } } }
        : null,
      filters.storageMin
        ? { range: { storage: { gte: Number(filters.storageMin) } } }
        : null,
      filters.storageMax
        ? { range: { storage: { lte: Number(filters.storageMax) } } }
        : null,
    ].filter(Boolean);

    const mustQueries = query.trim()
      ? [
          {
            query_string: {
              fields: ["name^4", "brand^3", "color^2", "description"],
              query: query
                .trim()
                .split(/\s+/)
                .map((token) => `*${escapeEsQueryString(token)}*`)
                .join(" AND "),
              analyze_wildcard: true,
              default_operator: "AND",
            },
          },
        ]
      : [{ match_all: {} }];

    const esQuery = {
      from: (page - 1) * perPage,
      size: perPage,
      track_total_hits: true,
      sort: sortClause,
      query: {
        bool: {
          must: mustQueries,
          filter: filtersToApply,
        },
      },
      highlight: {
        pre_tags: ["<mark>"],
        post_tags: ["</mark>"],
        fields: {
          name: { number_of_fragments: 0 },
          description: { fragment_size: 150, number_of_fragments: 1 },
        },
      },
      aggs: {
        brand_facets: { terms: { field: "brand.keyword", size: 20 } },
        color_facets: { terms: { field: "color.keyword", size: 20 } },
        price_stats: { stats: { field: "price" } },
        storage_stats: { stats: { field: "storage" } },
        release_trend: {
          date_histogram: {
            field: "release_date",
            calendar_interval: "month",
            min_doc_count: 0,
          },
        },
        price_distribution: {
          histogram: { field: "price", interval: 100 },
        },
        storage_distribution: {
          histogram: { field: "storage", interval: 64 },
        },
        recent_activity: {
          top_hits: {
            size: 6,
            sort: [
              { release_date: { order: "desc", unmapped_type: "date" } },
              { _score: { order: "desc" } },
            ],
            _source: {
              includes: ["name", "brand", "price", "release_date"],
            },
          },
        },
      },
    };

    try {
      const res = await axios.post(
        `${ELASTIC_HOST}/${INDEX_NAME}/_search`,
        esQuery,
        AUTH
      );

      setProducts(
        res.data.hits.hits.map((hit) => ({
          id: hit._id,
          ...hit._source,
          highlight: hit.highlight ?? {},
        }))
      );
      setTotal(res.data.hits.total?.value ?? 0);
      setFacets({
        brands: res.data.aggregations?.brand_facets?.buckets ?? [],
        colors: res.data.aggregations?.color_facets?.buckets ?? [],
        priceStats: res.data.aggregations?.price_stats ?? null,
        storageStats: res.data.aggregations?.storage_stats ?? null,
      });
      const priceStats = res.data.aggregations?.price_stats;
      const storageStats = res.data.aggregations?.storage_stats;
      const brandBuckets = res.data.aggregations?.brand_facets?.buckets ?? [];
      const releaseTrendBuckets =
        res.data.aggregations?.release_trend?.buckets ?? [];
      const priceDistributionBuckets =
        res.data.aggregations?.price_distribution?.buckets ?? [];
      const storageDistributionBuckets =
        res.data.aggregations?.storage_distribution?.buckets ?? [];
      const recentHits =
        res.data.aggregations?.recent_activity?.hits?.hits ?? [];

      setAnalytics({
        releaseTrend: releaseTrendBuckets,
        priceDistribution: priceDistributionBuckets,
        storageDistribution: storageDistributionBuckets,
        brandLeaders: brandBuckets.slice(0, 6),
        metrics: {
          averagePrice: priceStats?.avg ?? 0,
          minPrice: priceStats?.min ?? 0,
          maxPrice: priceStats?.max ?? 0,
          averageStorage: storageStats?.avg ?? 0,
        },
        recentProducts: recentHits.map((hit) => ({
          id: hit._id,
          name: hit._source?.name ?? "Unknown",
          brand: hit._source?.brand ?? "Unknown",
          price: hit._source?.price ?? null,
          release_date: hit._source?.release_date ?? null,
        })),
        lastUpdated: Date.now(),
      });
    } catch (err) {
      const errorPayload = err?.response?.data?.error;
      console.error("Elasticsearch fetch error:", errorPayload || err);
      setError(
        errorPayload
          ? `${errorPayload.type ?? "error"}: ${
              errorPayload.reason ?? "Request failed"
            }`
          : err?.message || "Something went wrong while fetching products."
      );
    } finally {
      setLoading(false);
    }
  }, [filters, page, perPage, query, sortClause, escapeEsQueryString]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleQueryChange = (value) => {
    setQuery(value);
    setPage(1);
  };

  const handleSuggestionSelect = (value) => {
    setQuery(value);
    setPage(1);
  };

  const handleFiltersChange = (updater) => {
    setFilters((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      return {
        ...createInitialFilters(),
        ...next,
        brands: [...(next.brands ?? [])],
        colors: [...(next.colors ?? [])],
      };
    });
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(createInitialFilters());
    setPage(1);
  };

  const handlePerPageChange = (nextPerPage) => {
    setPerPage(nextPerPage);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingProduct(null);
    setIsModalOpen(false);
  };

  const openDeleteDialog = (product) => {
    setProductToDelete(product);
    setIsDeleteOpen(true);
  };

  const closeDeleteDialog = () => {
    setProductToDelete(null);
    setIsDeleteOpen(false);
  };

  const handleSubmitProduct = async (formValues) => {
    setIsMutating(true);
    const { id, ...rest } = formValues;
    const payload = {
      ...rest,
      price:
        formValues.price !== "" && formValues.price !== null
          ? Number(formValues.price)
          : undefined,
      storage:
        formValues.storage !== "" && formValues.storage !== null
          ? Number(formValues.storage)
          : undefined,
    };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === "" || payload[key] === undefined) {
        delete payload[key];
      }
    });

    try {
      if (editingProduct?.id) {
        await axios.put(
          `${ELASTIC_HOST}/${INDEX_NAME}/_doc/${editingProduct.id}`,
          payload,
          AUTH
        );
      } else {
        await axios.post(`${ELASTIC_HOST}/${INDEX_NAME}/_doc`, payload, AUTH);
      }
      closeModal();
      await fetchProducts();
    } catch (err) {
      console.error("Product mutation error:", err);
      setError(
        err?.response?.data?.error?.reason ||
          err?.message ||
          "Unable to save product."
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete?.id) return;
    setIsMutating(true);
    try {
      await axios.delete(
        `${ELASTIC_HOST}/${INDEX_NAME}/_doc/${productToDelete.id}`,
        AUTH
      );
      closeDeleteDialog();
      await fetchProducts();
    } catch (err) {
      console.error("Delete product error:", err);
      setError(
        err?.response?.data?.error?.reason ||
          err?.message ||
          "Unable to delete product."
      );
    } finally {
      setIsMutating(false);
    }
  };

  const showingRange = useMemo(() => {
    if (total === 0) {
      return { start: 0, end: 0 };
    }
    const start = (page - 1) * perPage + 1;
    const end = Math.min(page * perPage, total);
    return { start, end };
  }, [page, perPage, total]);

  useEffect(() => {
    const trimmed = query.trim();

    if (suggestRequestRef.current) {
      suggestRequestRef.current.cancelled = true;
    }

    if (!trimmed || trimmed.length < 1) {
      setSuggestions([]);
      setSuggestionLoading(false);
      return;
    }

    const current = { cancelled: false };
    suggestRequestRef.current = current;

    if (!ELASTIC_HOST) {
      setSuggestions([]);
      setSuggestionLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSuggestionLoading(true);
      const suggestQuery = {
        size: 5,
        _source: ["name"],
        query: {
          bool: {
            must: [
              {
                query_string: {
                  fields: ["name^4", "brand^3", "color^2", "description"],
                  query: trimmed
                    .split(/\s+/)
                    .map((token) => `*${escapeEsQueryString(token)}*`)
                    .join(" AND "),
                  analyze_wildcard: true,
                  default_operator: "AND",
                },
              },
            ],
          },
        },
        suggest: {
          name_terms: {
            text: trimmed,
            term: {
              field: "name",
              size: 5,
            },
          },
          name_phrase: {
            text: trimmed,
            phrase: {
              field: "name",
              size: 5,
              real_word_error_likelihood: 0.8,
              max_errors: 2,
            },
          },
        },
      };

      try {
        const res = await axios.post(
          `${ELASTIC_HOST}/${INDEX_NAME}/_search`,
          suggestQuery,
          AUTH
        );
        if (!current.cancelled) {
          const suggestionSet = new Map();

          const hits = res.data.hits?.hits ?? [];
          hits
            .map((hit) => hit?._source?.name)
            .filter(Boolean)
            .forEach((name) => {
              const key = name.toLowerCase();
              if (!suggestionSet.has(key)) {
                suggestionSet.set(key, name);
              }
            });

          const termSuggestions =
            res.data.suggest?.name_terms?.[0]?.options ?? [];
          termSuggestions.forEach((option) => {
            const key = option.text.toLowerCase();
            if (!suggestionSet.has(key)) {
              suggestionSet.set(key, option.text);
            }
          });

          const phraseSuggestions =
            res.data.suggest?.name_phrase?.[0]?.options ?? [];
          phraseSuggestions.forEach((option) => {
            const key = option.text.toLowerCase();
            if (!suggestionSet.has(key)) {
              suggestionSet.set(key, option.text);
            }
          });

          setSuggestions(Array.from(suggestionSet.values()).slice(0, 8));
        }
      } catch (suggestErr) {
        if (!current.cancelled) {
          console.error("Suggestion fetch error:", suggestErr);
          setSuggestions([]);
        }
      } finally {
        if (!current.cancelled) {
          setSuggestionLoading(false);
        }
      }
    }, 200);

    return () => {
      current.cancelled = true;
      clearTimeout(timer);
    };
  }, [query, escapeEsQueryString]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 lg:px-6">
        <header className="flex flex-col gap-6 rounded-3xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 lg:text-4xl">
                Product Explorer
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 lg:text-base">
                Search, filter, and manage your smartphone catalog backed by
                Elasticsearch with a streamlined admin experience.
              </p>
            </div>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-300/40 transition hover:scale-[1.02] hover:shadow-emerald-300/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Add Product
            </button>
          </div>
          <SearchBar
            value={query}
            onChange={handleQueryChange}
            suggestions={suggestions}
            onSelectSuggestion={handleSuggestionSelect}
            loading={suggestionLoading}
          />
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="rounded-full bg-slate-100 px-4 py-1.5 font-medium text-slate-700 ring-1 ring-slate-200">
              Total results: {total.toLocaleString()}
            </span>
            <span className="rounded-full bg-slate-100 px-4 py-1.5 ring-1 ring-slate-200">
              Showing {showingRange.start.toLocaleString()} –{" "}
              {showingRange.end.toLocaleString()}
            </span>
            <span className="rounded-full bg-slate-100 px-4 py-1.5 ring-1 ring-slate-200">
              Page {page.toLocaleString()}
            </span>
          </div>
        </header>

        <AnalyticsPanel analytics={analytics} total={total} />

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[320px,1fr]">
          <aside className="space-y-6 rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <Filters
              filters={filters}
              facets={facets}
              sortBy={sortBy}
              onSortChange={(value) => {
                setSortBy(value);
                setPage(1);
              }}
              onChange={handleFiltersChange}
              onReset={resetFilters}
            />
          </aside>

          <main className="space-y-6">
            <div className="min-h-[400px] rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
              <ProductList
                products={products}
                loading={loading}
                onEdit={openEditModal}
                onDelete={openDeleteDialog}
              />
            </div>
            <Pagination
              page={page}
              setPage={setPage}
              total={total}
              perPage={perPage}
              onPerPageChange={handlePerPageChange}
              isLoading={loading || isMutating}
            />
          </main>
        </div>
      </div>
      <ProductModal
        isOpen={isModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmitProduct}
        initialData={editingProduct ?? emptyProduct}
        isSubmitting={isMutating}
      />
      <ConfirmDialog
        isOpen={isDeleteOpen}
        title="Delete product"
        message={`Are you sure you want to delete "${
          productToDelete?.name ?? ""
        }"? This action cannot be undone.`}
        confirmLabel="Delete product"
        onClose={closeDeleteDialog}
        onConfirm={handleDeleteProduct}
        isProcessing={isMutating}
      />
    </div>
  );
}
