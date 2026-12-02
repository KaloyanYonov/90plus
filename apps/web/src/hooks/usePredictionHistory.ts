import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchPredictionHistory,
  type Prediction,
} from "../services/predictions";

interface HistoryState {
  predictions: Prediction[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
}

export function usePredictionHistory() {
  const [state, setState] = useState<HistoryState>({
    predictions: [],
    nextCursor: null,
    isLoading: true,
    error: "",
  });
  const latestRequest = useRef(0);

  const loadPage = useCallback((cursor: string | null) => {
    const request = (latestRequest.current += 1);
    return fetchPredictionHistory(cursor)
      .then((page) => {
        if (latestRequest.current !== request) return;
        setState((current) => ({
          predictions: cursor
            ? [...current.predictions, ...page.predictions]
            : page.predictions,
          nextCursor: page.nextCursor,
          isLoading: false,
          error: "",
        }));
      })
      .catch(() => {
        if (latestRequest.current !== request) return;
        setState((current) => ({
          ...current,
          isLoading: false,
          error: "Could not load your finished predictions. Please try again.",
        }));
      });
  }, []);

  useEffect(() => {
    void loadPage(null);
  }, [loadPage]);

  const { nextCursor, isLoading } = state;

  const loadMore = useCallback(() => {
    if (isLoading || nextCursor === null) return;
    setState((current) => ({ ...current, isLoading: true, error: "" }));
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor]);

  const retry = useCallback(() => {
    if (isLoading) return;
    setState((current) => ({ ...current, isLoading: true, error: "" }));
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor]);

  return {
    predictions: state.predictions,
    isLoading,
    error: state.error,
    hasMore: nextCursor !== null,
    loadMore,
    retry,
  };
}
