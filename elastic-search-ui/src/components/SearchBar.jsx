import React, { useMemo, useRef, useState } from "react";

function SearchBar({
  value,
  onChange,
  suggestions = [],
  onSelectSuggestion,
  loading = false,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);

  const handleChange = (event) => {
    onChange(event.target.value);
    setIsFocused(true);
  };

  const handleClear = () => {
    onChange("");
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      setIsFocused(true);
    });
  };

  const handleSelect = (suggestion) => {
    if (onSelectSuggestion) {
      onSelectSuggestion(suggestion);
    } else {
      onChange(suggestion);
    }
    setIsFocused(false);
  };

  const showDropdown = useMemo(() => {
    const hasContent = value.trim().length > 0;
    return hasContent && (loading || suggestions.length > 0 || isFocused);
  }, [isFocused, loading, suggestions.length, value]);

  return (
    <div className="relative w-full">
      <div className="flex w-full items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 shadow-sm transition focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-200">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5 flex-shrink-0 text-slate-400"
        >
          <path
            fill="currentColor"
            d="m21.53 20.47-5.07-5.07a7.5 7.5 0 1 0-1.06 1.06l5.07 5.07a.75.75 0 0 0 1.06-1.06ZM5.75 10.5a4.75 4.75 0 1 1 9.5 0 4.75 4.75 0 0 1-9.5 0Z"
          />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Search by brand, model, color, or storage..."
          className="w-full bg-transparent text-base text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleClear}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
          >
            Clear
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {loading && (
            <div className="flex items-center gap-3 px-4 py-3 text-sm text-slate-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Searching for matches…
            </div>
          )}
          {!loading && suggestions.length === 0 && (
            <div className="px-4 py-3 text-sm text-slate-400">
              No quick suggestions yet. Keep typing to refine.
            </div>
          )}
          {!loading &&
            suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(suggestion)}
                className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none"
              >
                <span className="line-clamp-1">{suggestion}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-4 w-4 text-emerald-400"
                >
                  <path
                    fill="currentColor"
                    d="m9.75 17.5-4.5-4.5 1.06-1.06 3.44 3.44 8.44-8.44 1.06 1.06-9.5 9.5Z"
                  />
                </svg>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
