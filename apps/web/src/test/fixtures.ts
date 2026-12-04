import { vi } from "vitest";
import type { Comment } from "../services/comments";
import type { Notification, NotificationPage } from "../services/notifications";
import type { Post, PostAuthor } from "../services/posts";
import type { Reactions } from "../services/reactions";
import type { League, Team } from "../services/teams";
import type {
  CurrentUser,
  ProfileTeam,
  UserProfile,
  UserSearchResult,
} from "../services/users";

export const premierLeague: League = {
  id: 1,
  name: "Premier League",
  code: "PL",
  country: "England",
  crestUrl: null,
};

export const laLiga: League = {
  id: 2,
  name: "La Liga",
  code: "PD",
  country: "Spain",
  crestUrl: null,
};

export const leagues = [premierLeague, laLiga];

export const arsenal: Team = {
  id: 10,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: "https://example.com/arsenal.png",
  leagues: [{ id: 1, name: "Premier League", code: "PL", season: 2026 }],
};

export const realMadrid: Team = {
  id: 13,
  name: "Real Madrid CF",
  shortName: "Real Madrid",
  tla: "RMA",
  crestUrl: null,
  leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
};

export const teams = [arsenal, realMadrid];

export function profileTeam(team: Team): ProfileTeam {
  const { id, name, shortName, tla, crestUrl } = team;
  return { id, name, shortName, tla, crestUrl };
}

export const viewer: CurrentUser = {
  id: 7,
  email: "viewer@example.com",
  username: "kalo",
  onboardingCompleted: true,
};

export const profile: UserProfile = {
  id: viewer.id,
  username: viewer.username,
  firstName: "Alex",
  lastName: "Smith",
  bio: "Gooner since 2004.",
  profilePictureUrl: "https://example.com/alex.png",
  coverPictureUrl: null,
  favoriteTeam: profileTeam(arsenal),
  followerCount: 0,
  followingCount: 0,
  isFollowing: false,
  kalos: 12,
  featuredBadge: null,
};

export const postAuthor: PostAuthor = {
  id: profile.id,
  username: profile.username,
  firstName: profile.firstName,
  lastName: profile.lastName,
  profilePictureUrl: null,
  favoriteTeam: null,
};

export function noReactions(): Reactions {
  return { counts: { like: 0, dislike: 0 }, viewerReaction: null };
}

export function buildPost(post: Partial<Post> & { id: number }): Post {
  return {
    content: `Post ${post.id}`,
    createdAt: "2026-10-14T10:00:00.000Z",
    editedAt: null,
    author: postAuthor,
    teams: [],
    images: [],
    commentCount: 0,
    reactions: noReactions(),
    ...post,
  };
}

export function buildComment(
  comment: Partial<Comment> & { id: number; postId: number },
): Comment {
  return {
    parentId: null,
    content: `Comment ${comment.id}`,
    createdAt: "2026-10-14T11:00:00.000Z",
    author: postAuthor,
    images: [],
    replyCount: 0,
    reactions: noReactions(),
    ...comment,
  };
}

export const reactorAuthor: PostAuthor = {
  id: 21,
  username: "jamie",
  firstName: "Jamie",
  lastName: "Vardy",
  profilePictureUrl: null,
  favoriteTeam: null,
};

export function buildNotification(
  notification: Partial<Notification> & { id: number },
): Notification {
  return {
    type: "post_reaction",
    reaction: "like",
    actor: reactorAuthor,
    postId: 5,
    groupId: null,
    commentId: null,
    preview: "What a comeback",
    isRead: false,
    createdAt: "2026-12-04T10:00:00.000Z",
    ...notification,
  };
}

export function unreadCountRoute(count: number): FetchRoute {
  return (url) =>
    url.pathname.endsWith("/notifications/unread-count")
      ? okJson({ unreadCount: count })
      : null;
}

export function notificationsRoute(
  pages: Record<string, Notification[] | NotificationPage> = {},
): FetchRoute {
  return (url, init) => {
    if (!url.pathname.endsWith("/notifications")) return null;
    if ((init?.method ?? "GET") !== "GET") return null;
    const page = pages[url.searchParams.get("cursor") ?? "first"] ?? [];
    return okJson(
      Array.isArray(page) ? { notifications: page, nextCursor: null } : page,
    );
  };
}

let objectUrls = 0;

export function stubObjectUrls() {
  URL.createObjectURL = () => `blob:preview-${(objectUrls += 1)}`;
  URL.revokeObjectURL = () => {};
}

export function imageFile(name = "pitch.png") {
  return new File(["binary"], name, { type: "image/png" });
}

export function okJson(body: unknown) {
  return Promise.resolve({ ok: true, status: 200, json: async () => body });
}

export function errJson(status: number, body: unknown = {}) {
  return Promise.resolve({ ok: false, status, json: async () => body });
}

export type FetchRoute = (
  url: URL,
  init?: RequestInit,
) => ReturnType<typeof okJson> | null;

export function route(
  path: string,
  respond: () => ReturnType<typeof okJson>,
): FetchRoute {
  return (url) => (url.pathname.endsWith(path) ? respond() : null);
}

export const catalogRoute: FetchRoute = (url) => {
  if (url.pathname.endsWith("/leagues")) return okJson({ leagues });
  if (url.pathname.endsWith("/teams")) return okJson({ teams });
  return null;
};

interface FeedPageBody {
  posts: Post[];
  nextCursor: string | null;
}

export function feedRoute(
  pages: Record<string, Post[] | FeedPageBody> = {},
): FetchRoute {
  return (url) => {
    const scope = /\/feed\/(team|global|following)$/.exec(url.pathname)?.[1];
    if (!scope) return null;
    const cursor = url.searchParams.get("cursor");
    const page = pages[cursor ? `${scope}:${cursor}` : scope] ?? [];
    return okJson(
      Array.isArray(page) ? { posts: page, nextCursor: null } : page,
    );
  };
}

export function userFeedRoute(
  pages: Record<string, Post[] | FeedPageBody> = {},
): FetchRoute {
  return (url) => {
    const scope = /\/users\/(\d+\/(?:posts|likes))$/.exec(url.pathname)?.[1];
    if (!scope) return null;
    const cursor = url.searchParams.get("cursor");
    const page = pages[cursor ? `${scope}:${cursor}` : scope] ?? [];
    return okJson(
      Array.isArray(page) ? { posts: page, nextCursor: null } : page,
    );
  };
}

export const viewerRoute: FetchRoute = (url) => {
  if (url.pathname.endsWith("/me")) return okJson({ user: viewer });
  return null;
};

export const viewerProfileRoute: FetchRoute = (url) =>
  url.pathname.endsWith(`/users/${viewer.id}`)
    ? okJson({ user: profile })
    : null;

export const sessionRoutes: FetchRoute[] = [viewerRoute, viewerProfileRoute];

export function buildUserResult(
  user: Partial<UserSearchResult> & { id: number },
): UserSearchResult {
  return {
    username: `user${user.id}`,
    firstName: null,
    lastName: null,
    profilePictureUrl: null,
    favoriteTeam: null,
    ...user,
  };
}

interface UserSearchPageBody {
  users: UserSearchResult[];
  nextCursor: string | null;
}

export function userSearchRoute(
  pages: Record<string, UserSearchResult[] | UserSearchPageBody> = {},
): FetchRoute {
  return (url) => {
    if (!url.pathname.endsWith("/users")) return null;
    const query = url.searchParams.get("q") ?? "";
    const cursor = url.searchParams.get("cursor");
    const page = pages[cursor ? `${query}:${cursor}` : query] ?? [];
    return okJson(
      Array.isArray(page) ? { users: page, nextCursor: null } : page,
    );
  };
}

interface CommentPageBody {
  comments: Comment[];
  nextCursor: string | null;
}

function toCommentPage(page: Comment[] | CommentPageBody) {
  return Array.isArray(page) ? { comments: page, nextCursor: null } : page;
}

export function postRoute(post: Post): FetchRoute {
  return (url, init) => {
    if ((init?.method ?? "GET") !== "GET") return null;
    return /\/posts\/\d+$/.test(url.pathname) ? okJson({ post }) : null;
  };
}

export function commentsRoute(
  pages: Record<string, Comment[] | CommentPageBody> = {},
): FetchRoute {
  return (url, init) => {
    const postId = /\/posts\/(\d+)\/comments$/.exec(url.pathname)?.[1];
    if (!postId || (init?.method ?? "GET") !== "GET") return null;
    const cursor = url.searchParams.get("cursor");
    const page = pages[cursor ? `${postId}:${cursor}` : postId] ?? [];
    return okJson(toCommentPage(page));
  };
}

export function repliesRoute(
  pages: Record<string, Comment[] | CommentPageBody> = {},
): FetchRoute {
  return (url) => {
    const commentId = /\/comments\/(\d+)\/replies$/.exec(url.pathname)?.[1];
    if (!commentId) return null;
    const cursor = url.searchParams.get("cursor");
    const page = pages[cursor ? `${commentId}:${cursor}` : commentId] ?? [];
    return okJson(toCommentPage(page));
  };
}

export function toUrl(input: RequestInfo | URL) {
  if (input instanceof URL) return input;
  const href = typeof input === "string" ? input : input.url;
  return new URL(href, window.location.origin);
}

export function stubFetch(...routes: FetchRoute[]) {
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = toUrl(input);
    for (const route of routes) {
      const response = route(url, init);
      if (response) return response;
    }
    throw new Error(`Unexpected request: ${url.href}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
