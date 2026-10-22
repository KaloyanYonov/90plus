import type { FeedPage, NewPost, Post } from "./posts";
import type { UserSearchResult } from "./users";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface Group {
  id: number;
  name: string;
  description: string;
  creatorId: number;
  memberCount: number;
  isMember: boolean;
  isCreator: boolean;
}

export type GroupMember = UserSearchResult;

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    ...(body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error ?? "Could not complete this group request");
  return data;
}

export async function fetchGroups(): Promise<Group[]> {
  return (await request<{ groups: Group[] }>("/groups")).groups;
}

export async function fetchGroup(id: number): Promise<Group> {
  return (await request<{ group: Group }>(`/groups/${id}`)).group;
}

export async function createGroup(
  name: string,
  description: string,
): Promise<Group> {
  return (
    await request<{ group: Group }>("/groups", "POST", { name, description })
  ).group;
}

export async function updateGroup(
  id: number,
  name: string,
  description: string,
): Promise<Group> {
  return (
    await request<{ group: Group }>(`/groups/${id}`, "PUT", {
      name,
      description,
    })
  ).group;
}

export async function deleteGroup(id: number): Promise<void> {
  await request(`/groups/${id}`, "DELETE");
}

export async function joinGroup(id: number): Promise<Group> {
  return (await request<{ group: Group }>(`/groups/${id}/join`, "POST")).group;
}

export async function leaveGroup(id: number): Promise<Group> {
  return (await request<{ group: Group }>(`/groups/${id}/membership`, "DELETE"))
    .group;
}

export async function fetchMembers(id: number): Promise<GroupMember[]> {
  return (await request<{ members: GroupMember[] }>(`/groups/${id}/members`))
    .members;
}

export async function addGroupMember(
  id: number,
  userId: number,
): Promise<GroupMember[]> {
  return (
    await request<{ members: GroupMember[] }>(`/groups/${id}/members`, "POST", {
      userId,
    })
  ).members;
}

export async function removeGroupMember(
  id: number,
  userId: number,
): Promise<GroupMember[]> {
  return (
    await request<{ members: GroupMember[] }>(
      `/groups/${id}/members/${userId}`,
      "DELETE",
    )
  ).members;
}

export function fetchGroupFeed(
  id: number,
  cursor: string | null,
): Promise<FeedPage> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return request(`/groups/${id}/posts${query}`);
}

export async function createGroupPost(
  id: number,
  post: NewPost,
): Promise<Post> {
  return (await request<{ post: Post }>(`/groups/${id}/posts`, "POST", post))
    .post;
}
