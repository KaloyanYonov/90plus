import type { Reactions } from "./reactions";
import type { FeaturedBadge } from "./users";
import { fetchGroupFeed } from "./groups";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const POST_MAX_LENGTH = 500;
export const POST_MAX_TEAM_TAGS = 5;

export type FeedScope = "team" | "global" | "following";

export type ProfileFeedTab = "posts" | "likes";

export type UserFeedScope = `users/${number}/${ProfileFeedTab}`;

export function userFeedScope(
  userId: number,
  tab: ProfileFeedTab,
): UserFeedScope {
  return `users/${userId}/${tab}`;
}

export interface PostTeam {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

export interface AuthorTeam {
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

export interface PostAuthor {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
  favoriteTeam: AuthorTeam | null;
  featuredBadge?: FeaturedBadge | null;
}

export interface Post {
  id: number;
  groupId?: number;
  content: string;
  createdAt: string;
  editedAt: string | null;
  author: PostAuthor;
  teams: PostTeam[];
  images: string[];
  commentCount: number;
  reactions: Reactions;
}

export interface FeedPage {
  posts: Post[];
  nextCursor: string | null;
}

export interface NewPost {
  content: string;
  teamIds: number[];
  images: string[];
}

export type PostEdit = Omit<NewPost, "images">;

async function readError(response: Response, fallback: string) {
  const body = await response.json().catch(() => ({}));
  return new Error(body.error ?? fallback);
}

export async function fetchFeed(
  scope: FeedScope | UserFeedScope | number,
  cursor: string | null,
): Promise<FeedPage> {
  if (typeof scope === "number") return fetchGroupFeed(scope, cursor);
  const path = scope.startsWith("users/") ? scope : `feed/${scope}`;
  const url = new URL(`${API_URL}/${path}`);
  if (cursor) url.searchParams.set("cursor", cursor);

  const response = await fetch(url.toString(), { credentials: "include" });
  if (!response.ok) throw new Error("Could not load the feed");
  return await response.json();
}

export async function fetchPost(
  postId: number,
  groupId?: number,
): Promise<Post | null> {
  const path =
    groupId === undefined
      ? `/posts/${postId}`
      : `/groups/${groupId}/posts/${postId}`;
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load this post");
  return (await response.json()).post;
}

export async function createPost(post: NewPost): Promise<Post> {
  const response = await fetch(`${API_URL}/posts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(post),
  }).catch(() => {
    throw new Error("Could not publish your post. Please try again.");
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not publish your post");
  }
  return (await response.json()).post;
}

export async function updatePost(
  postId: number,
  edit: PostEdit,
): Promise<Post> {
  const response = await fetch(`${API_URL}/posts/${postId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(edit),
  }).catch(() => {
    throw new Error("Could not save your post. Please try again.");
  });
  if (!response.ok) throw await readError(response, "Could not save your post");
  return (await response.json()).post;
}

export async function deletePost(postId: number): Promise<void> {
  const response = await fetch(`${API_URL}/posts/${postId}`, {
    method: "DELETE",
    credentials: "include",
  }).catch(() => {
    throw new Error("Could not delete your post. Please try again.");
  });
  if (!response.ok) {
    throw await readError(response, "Could not delete your post");
  }
}
