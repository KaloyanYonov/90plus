import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import SearchIcon from "../components/icons/SearchIcon";
import TextField from "../components/TextField";
import UserResults from "../components/search/UserResults";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useUserSearch } from "../hooks/useUserSearch";
import { USER_SEARCH_MAX_LENGTH } from "../services/users";

export const SEARCH_DEBOUNCE_MS = 300;

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState(() => searchParams.get("q") ?? "");
  const query = useDebouncedValue(input.trim(), SEARCH_DEBOUNCE_MS);
  const search = useUserSearch(query);

  useEffect(() => {
    if ((searchParams.get("q") ?? "") === query) return;

    const next = new URLSearchParams(searchParams);
    if (query) {
      next.set("q", query);
    } else {
      next.delete("q");
    }
    setSearchParams(next, { replace: true });
  }, [query, searchParams, setSearchParams]);

  return (
    <section aria-label="Search" className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold">Search</h1>

      <div className="mt-4">
        <TextField
          hideLabel
          type="search"
          label="Search people"
          placeholder="Search people by name or username..."
          autoComplete="off"
          maxLength={USER_SEARCH_MAX_LENGTH}
          icon={<SearchIcon className="h-5 w-5" />}
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
      </div>

      <UserResults
        users={search.users}
        query={query}
        isSearching={search.isSearching}
        isLoading={search.isLoading}
        error={search.error}
        hasMore={search.hasMore}
        loadMore={search.loadMore}
        retry={search.retry}
      />
    </section>
  );
}

export default SearchPage;
