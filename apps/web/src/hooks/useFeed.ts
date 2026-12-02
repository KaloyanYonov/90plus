import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchFeed,
  type FeedScope,
  type Post,
  type UserFeedScope,
} from "../services/posts";

interface FeedState {
  scope: FeedScope | UserFeedScope | number;
  posts: Post[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
}

function emptyFeed(scope: FeedScope | UserFeedScope | number): FeedState {
  return { scope, posts: [], nextCursor: null, isLoading: true, error: "" };
}

export function useFeed(scope: FeedScope | UserFeedScope | number) {
  const [state, setState] = useState(() => emptyFeed(scope));
  const latestRequest = useRef(0);

  const loadPage = useCallback(
    (cursor: string | null) => {
      const request = (latestRequest.current += 1);
      return fetchFeed(scope, cursor)
        .then((page) => {
          if (latestRequest.current !== request) return;
          setState((current) => ({
            scope,
            posts:
              cursor && current.scope === scope
                ? [...current.posts, ...page.posts]
                : page.posts,
            nextCursor: page.nextCursor,
            isLoading: false,
            error: "",
          }));
        })
        .catch(() => {
          if (latestRequest.current !== request) return;
          setState((current) => ({
            ...(current.scope === scope ? current : emptyFeed(scope)),
            isLoading: false,
            error: "Could not load the feed. Please try again.",
          }));
        });
    },
    [scope],
  );

  useEffect(() => {
    void loadPage(null);
  }, [loadPage]);

  const { posts, nextCursor, isLoading, error } =
    state.scope === scope ? state : emptyFeed(scope);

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

  const addPost = useCallback(
    (post: Post) => {
      setState((current) => {
        const base = current.scope === scope ? current : emptyFeed(scope);
        return { ...base, posts: [post, ...base.posts] };
      });
    },
    [scope],
  );

  const updatePost = useCallback(
    (postId: number, update: (post: Post) => Post) => {
      setState((current) => ({
        ...current,
        posts: current.posts.map((post) =>
          post.id === postId ? update(post) : post,
        ),
      }));
    },
    [],
  );

  const removePost = useCallback((postId: number) => {
    setState((current) => ({
      ...current,
      posts: current.posts.filter((post) => post.id !== postId),
    }));
  }, []);

  return {
    posts,
    isLoading,
    error,
    hasMore: nextCursor !== null,
    loadMore,
    retry,
    addPost,
    updatePost,
    removePost,
  };
}
