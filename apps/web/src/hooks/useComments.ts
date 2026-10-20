import { useCallback, useEffect, useRef, useState } from "react";
import {
  createComment,
  deleteComment,
  fetchComments,
  fetchReplies,
  type Comment,
} from "../services/comments";
import { uploadAttachments } from "../services/images";

export interface Thread {
  replies: Comment[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
}

interface CommentsState {
  postId: number | null;
  comments: Comment[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
  threads: Record<number, Thread>;
}

function emptyComments(postId: number | null): CommentsState {
  return {
    postId,
    comments: [],
    nextCursor: null,
    isLoading: postId !== null,
    error: "",
    threads: {},
  };
}

const LOAD_FAILED = "Could not load the comments. Please try again.";
const REPLIES_FAILED = "Could not load the replies. Please try again.";
const DELETE_FAILED = "Could not delete the comment. Please try again.";

function bumpReplyCount(state: CommentsState, id: number, delta: number) {
  const update = (comment: Comment) =>
    comment.id === id
      ? { ...comment, replyCount: Math.max(comment.replyCount + delta, 0) }
      : comment;

  const threads: Record<number, Thread> = {};
  for (const [key, thread] of Object.entries(state.threads)) {
    threads[Number(key)] = { ...thread, replies: thread.replies.map(update) };
  }

  return { ...state, comments: state.comments.map(update), threads };
}

function dropThreads(state: CommentsState, id: number) {
  const thread = state.threads[id];
  if (!thread) return state;

  const threads = { ...state.threads };
  delete threads[id];
  for (const reply of thread.replies) delete threads[reply.id];
  return { ...state, threads };
}

export function useComments(postId: number | null) {
  const [state, setState] = useState(() => emptyComments(postId));
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const latestRequest = useRef(0);
  const latestReply = useRef<Record<number, number>>({});

  const loadPage = useCallback(
    (cursor: string | null) => {
      if (postId === null) return Promise.resolve();
      const request = (latestRequest.current += 1);
      return fetchComments(postId, cursor)
        .then((page) => {
          if (latestRequest.current !== request) return;
          setState((current) => {
            const base =
              current.postId === postId ? current : emptyComments(postId);
            return {
              ...base,
              comments: cursor
                ? [...base.comments, ...page.comments]
                : page.comments,
              nextCursor: page.nextCursor,
              isLoading: false,
              error: "",
            };
          });
        })
        .catch(() => {
          if (latestRequest.current !== request) return;
          setState((current) => ({
            ...(current.postId === postId ? current : emptyComments(postId)),
            isLoading: false,
            error: LOAD_FAILED,
          }));
        });
    },
    [postId],
  );

  useEffect(() => {
    void loadPage(null);
  }, [loadPage]);

  const current = state.postId === postId ? state : emptyComments(postId);
  const { comments, nextCursor, isLoading, error, threads } = current;

  const startLoading = useCallback(() => {
    setState((prev) => ({ ...prev, isLoading: true, error: "" }));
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

  const loadReplies = useCallback((comment: Comment, cursor: string | null) => {
    const id = comment.id;
    const request = (latestReply.current[id] ?? 0) + 1;
    latestReply.current[id] = request;

    setState((prev) => ({
      ...prev,
      threads: {
        ...prev.threads,
        [id]: {
          replies: prev.threads[id]?.replies ?? [],
          nextCursor: prev.threads[id]?.nextCursor ?? null,
          isLoading: true,
          error: "",
        },
      },
    }));

    return fetchReplies(id, cursor)
      .then((page) => {
        if (latestReply.current[id] !== request) return;
        setState((prev) => {
          const thread = prev.threads[id];
          if (!thread) return prev;
          return {
            ...prev,
            threads: {
              ...prev.threads,
              [id]: {
                replies: cursor
                  ? [...thread.replies, ...page.comments]
                  : page.comments,
                nextCursor: page.nextCursor,
                isLoading: false,
                error: "",
              },
            },
          };
        });
      })
      .catch(() => {
        if (latestReply.current[id] !== request) return;
        setState((prev) => {
          const thread = prev.threads[id];
          if (!thread) return prev;
          return {
            ...prev,
            threads: {
              ...prev.threads,
              [id]: { ...thread, isLoading: false, error: REPLIES_FAILED },
            },
          };
        });
      });
  }, []);

  const toggleThread = useCallback(
    (comment: Comment) => {
      if (!threads[comment.id]) {
        void loadReplies(comment, null);
        return;
      }
      latestReply.current[comment.id] =
        (latestReply.current[comment.id] ?? 0) + 1;
      setState((prev) => {
        const next = { ...prev.threads };
        delete next[comment.id];
        return { ...prev, threads: next };
      });
    },
    [loadReplies, threads],
  );

  const loadMoreReplies = useCallback(
    (comment: Comment) => {
      const thread = threads[comment.id];
      if (!thread || thread.isLoading || thread.nextCursor === null) return;
      void loadReplies(comment, thread.nextCursor);
    },
    [loadReplies, threads],
  );

  const publish = useCallback(
    (content: string, parentId: number | null, files: File[]) =>
      uploadAttachments(files)
        .then((images) => createComment(postId ?? 0, content, parentId, images))
        .then((comment) => {
          setState((prev) => {
            const parent = comment.parentId;
            if (parent === null) {
              return { ...prev, comments: [comment, ...prev.comments] };
            }
            const next = bumpReplyCount(prev, parent, 1);
            const thread = next.threads[parent];
            if (!thread) return next;
            return {
              ...next,
              threads: {
                ...next.threads,
                [parent]: { ...thread, replies: [...thread.replies, comment] },
              },
            };
          });
          return comment;
        }),
    [postId],
  );

  const remove = useCallback((comment: Comment) => {
    setDeletingId(comment.id);
    return deleteComment(comment.id)
      .then((removed) => {
        setState((prev) => {
          const pruned = dropThreads(prev, comment.id);
          const parent = comment.parentId;
          if (parent === null) {
            return {
              ...pruned,
              comments: pruned.comments.filter(
                (entry) => entry.id !== comment.id,
              ),
            };
          }
          const next = bumpReplyCount(pruned, parent, -1);
          const thread = next.threads[parent];
          if (!thread) return next;
          return {
            ...next,
            threads: {
              ...next.threads,
              [parent]: {
                ...thread,
                replies: thread.replies.filter(
                  (entry) => entry.id !== comment.id,
                ),
              },
            },
          };
        });
        setDeletingId(null);
        return removed;
      })
      .catch(() => {
        setDeletingId(null);
        throw new Error(DELETE_FAILED);
      });
  }, []);

  const updateComment = useCallback(
    (commentId: number, update: (comment: Comment) => Comment) => {
      setState((prev) => {
        const apply = (comment: Comment) =>
          comment.id === commentId ? update(comment) : comment;

        const threads: Record<number, Thread> = {};
        for (const [key, thread] of Object.entries(prev.threads)) {
          threads[Number(key)] = {
            ...thread,
            replies: thread.replies.map(apply),
          };
        }

        return { ...prev, comments: prev.comments.map(apply), threads };
      });
    },
    [],
  );

  return {
    comments,
    threads,
    isLoading,
    error,
    hasMore: nextCursor !== null,
    deletingId,
    loadMore,
    retry,
    toggleThread,
    loadMoreReplies,
    publish,
    remove,
    updateComment,
  };
}
