import type { PostAuthor } from "./posts";
import type { Reactions } from "./reactions";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const COMMENT_MAX_LENGTH = 500;

export interface Comment {
  id: number;
  postId: number;
  parentId: number | null;
  content: string;
  createdAt: string;
  author: PostAuthor;
  images: string[];
  replyCount: number;
  reactions: Reactions;
}

export interface CommentPage {
  comments: Comment[];
  nextCursor: string | null;
}

function pageUrl(path: string, cursor: string | null) {
  const url = new URL(`${API_URL}${path}`);
  if (cursor) url.searchParams.set("cursor", cursor);
  return url.toString();
}

export async function fetchComments(
  postId: number,
  cursor: string | null,
): Promise<CommentPage> {
  const response = await fetch(pageUrl(`/posts/${postId}/comments`, cursor), {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Could not load the comments");
  return await response.json();
}

export async function fetchReplies(
  commentId: number,
  cursor: string | null,
): Promise<CommentPage> {
  const response = await fetch(
    pageUrl(`/comments/${commentId}/replies`, cursor),
    { credentials: "include" },
  );
  if (!response.ok) throw new Error("Could not load the replies");
  return await response.json();
}

export async function createComment(
  postId: number,
  content: string,
  parentId: number | null,
  images: string[],
): Promise<Comment> {
  const response = await fetch(`${API_URL}/posts/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ content, parentId, images }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not publish your comment");
  }
  return (await response.json()).comment;
}

export async function deleteComment(commentId: number): Promise<number> {
  const response = await fetch(`${API_URL}/comments/${commentId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not delete the comment");
  }
  return (await response.json()).removed;
}
