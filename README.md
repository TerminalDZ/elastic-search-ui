# Elastic Search UI (Exploratory Prototype)

This repository contains a React-based dashboard built to experiment with Elasticsearch search, analytics, and enrichment features. The project demonstrates how a modern UI can sit on top of an Elasticsearch index, offering full-text search, faceted filtering, autocomplete suggestions, CRUD operations, and live analytics in a single-page experience.

> **Note:** This codebase is for experimentation only. It was used to explore Elasticsearch with a dataset of **100 000** smartphone documents (`"count": 100000`) and is not production hardened.

---

## Project Structure

| Path                                                  | Purpose                                                                                                             |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `elastic-search-ui/public/index.html`                 | HTML document shell that hosts the React root.                                                                      |
| `elastic-search-ui/src/index.jsx`                     | Application bootstrap; mounts the root React component.                                                             |
| `elastic-search-ui/src/index.css`                     | Global Tailwind layers and light theme baseline.                                                                    |
| `elastic-search-ui/src/App.jsx`                       | Main application container: orchestrates search, filters, pagination, CRUD modals, analytics, and suggestion flows. |
| `elastic-search-ui/src/components/SearchBar.jsx`      | Controlled search input with autocomplete dropdown fed by Elasticsearch suggesters.                                 |
| `elastic-search-ui/src/components/Filters.jsx`        | Faceted filter controls (brands, colors, numeric ranges) with active-filter chips and sorting.                      |
| `elastic-search-ui/src/components/ProductList.jsx`    | Responsive card grid showing products with highlight snippets and action buttons.                                   |
| `elastic-search-ui/src/components/Pagination.jsx`     | Rich pagination component with windowed page controls, per-page selector, and jump-to-page form.                    |
| `elastic-search-ui/src/components/AnalyticsPanel.jsx` | Dashboard cards and charts (time-series, histograms, leaderboards, recent activity).                                |
| `elastic-search-ui/src/components/ProductModal.jsx`   | Dialog for creating and editing products.                                                                           |
| `elastic-search-ui/src/components/ConfirmDialog.jsx`  | Generic confirmation modal used for deletions.                                                                      |
| `elastic-search-ui/src/App.jsx`                       | Connects everything: query building, suggestion requests, analytics aggregation parsing, and global state.          |
| `elastic-search-ui/package.json`                      | Project metadata, dependencies (`react`, `axios`, `tailwindcss`, etc.), and npm scripts.                            |
| `elastic-search-ui/postcss.config.js`                 | PostCSS plugins (Tailwind + autoprefixer).                                                                          |
| `elastic-search-ui/tailwind.config.js`                | Tailwind content scanning and theme extension.                                                                      |
| `seed_elasticsearch_products.py`                      | Python helper script to seed Elasticsearch with synthetic smartphone documents (100 000 records).                   |

---

## Key Capabilities Demonstrated

- 🔍 **Full-text search** across `name`, `brand`, `color`, and `description` fields using boosted queries and wildcard matching.
- 🧭 **Faceted filters** for brands, colors, price ranges, and storage ranges with automatic reset and chip display.
- ✨ **Autocomplete & suggestions** blending search hits with term/phrase suggesters for smarter query assistance.
- 📊 **Live analytics dashboard** (time-series release trend, price/storage distributions, leading brands, recent activity table).
- 📄 **Highlighting** for matching fragments within result cards.
- ♻️ **CRUD flows** for products (Create, Update, Delete) courtesy of `ProductModal` and `ConfirmDialog`.
- 📑 **Pagination** with per-page controls, windowed page navigation, and direct page jumping.
- 🗄 **Elasticsearch seeding script** generating 124 900 smartphone entries for validation at scale.

---

## Getting Started

### 1. Prerequisites

- Node.js ≥ 16
- npm ≥ 8 (bundled with Node)
- Running Elasticsearch instance accessible from your machine

### 2. Clone and install

```bash
git clone https://github.com/TerminalDZ/elastic-search-ui.git
cd elastic-search-ui
npm install
```

### 3. Configure environment

Create a `.env` file in `elastic-search-ui/` (the actual credentials are intentionally excluded via `.gitignore`):

```bash
REACT_APP_ELASTIC_HOST=http://<your-elasticsearch-host>:9200
REACT_APP_ELASTIC_USERNAME=<username>
REACT_APP_ELASTIC_PASSWORD=<password>
```

> The UI will display an error if `REACT_APP_ELASTIC_HOST` is missing.

### 4. Run the development server

```bash
npm start
```

Visit http://localhost:3000 to interact with the UI.

---

## Seeding Elasticsearch (Optional)

To reproduce the test dataset:

```bash
python seed_elasticsearch_products.py
```

This script:

- Connects to the configured cluster (set `ES_HOST`, `ES_USER`, `ES_PASS` inside the script or via your own secrets management).
- Creates a `products` index with smartphone-friendly mappings if it does not exist.
- Inserts **124 900** randomized smartphone documents (`TOTAL_DOCS = 100_000_0` typo in script reads as 1,000,000; adjust to 124 900 to match your needs).

> Ensure the Python `elasticsearch` client is installed: `pip install elasticsearch`.

---

## Implementation Notes

- **Highlighting:** The UI consumes `highlight` fields from Elasticsearch and renders them with `<mark>` tags for visibility.
- **Analytics aggregations:** Date histograms (release trend), standard histograms (price/storage), stats, and top-hits are parsed and rendered via `AnalyticsPanel`.
- **Autocomplete:** Suggestions run through a debounced request, merging hits and term/phrase suggest outputs while deduplicating.
- **Env-driven auth:** `App.jsx` builds Axios auth headers from `REACT_APP_ELASTIC_*` variables. Without credentials, the client defaults to unauthenticated requests.
- **Error handling:** Elasticsearch error payloads are surfaced in the UI to aid debugging.
- **Styling:** Tailwind CSS powers the light, minimal aesthetic; base utility layers are defined in `src/index.css`.

---

## Disclaimer

This codebase is an exploratory sandbox for Elasticsearch. It focuses on demonstrating integrations and UI patterns rather than production readiness (security, input validation, tests, performance hardening, etc.). Use it as a reference or starting point when experimenting with Elasticsearch-driven front ends.

Enjoy exploring!
