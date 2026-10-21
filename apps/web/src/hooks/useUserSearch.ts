import { useCallback, useEffect, useRef, useState } from "react";
import {
  searchUsers,
  USER_SEARCH_MIN_LENGTH,
  type UserSearchResult,
} from "../services/users";

interface SearchState {
  query: string;
  users: UserSearchResult[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
}

function emptySearch(query: string, isLoading: boolean): SearchState {
  return { query, users: [], nextCursor: null, isLoading, error: "" };
}

export function isSearchable(query: string) {
  return query.trim().length >= USER_SEARCH_MIN_LENGTH;
}

export function useUserSearch(query: string) {
  const searchable = isSearchable(query);
  const [state, setState] = useState(() => emptySearch(query, searchable));
  const latestRequest = useRef(0);

  const loadPage = useCallback(
    (cursor: string | null) => {
      const request = (latestRequest.current += 1);
      return searchUsers(query, cursor)
        .then((page) => {
          if (latestRequest.current !== request) return;
          setState((current) => ({
            query,
            users:
              cursor && current.query === query
                ? [...current.users, ...page.users]
                : page.users,
            nextCursor: page.nextCursor,
            isLoading: false,
            error: "",
          }));
        })
        .catch(() => {
          if (latestRequest.current !== request) return;
          setState((current) => ({
            ...(current.query === query ? current : emptySearch(query, false)),
            isLoading: false,
            error: "Could not search right now. Please try again.",
          }));
        });
    },
    [query],
  );

  useEffect(() => {
    if (!searchable) {
      latestRequest.current += 1;
      return;
    }
    void loadPage(null);
  }, [loadPage, searchable]);


  const { users, nextCursor, isLoading, error } =
    state.query === query ? state : emptySearch(query, searchable);

  const startLoading = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true, error: "" }));
  }, []);

  const loadMore = useCallback(() => {
    if (isLoading || nextCursor === null) return;
    startLoading();
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor, startLoading]);

  const retry = useCallback(() => {
    if (isLoading) return;
    startLoading();
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor, startLoading]);

  return {
    users,
    isLoading,
    error,
    hasMore: nextCursor !== null,
    isSearching: searchable,
    loadMore,
    retry,
  };
}
