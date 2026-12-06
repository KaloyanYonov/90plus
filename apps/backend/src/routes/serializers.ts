import { BADGES } from "../constants/badges.js";
import type { Author } from "../repositories/authors.js";
import type { Comment } from "../repositories/comments.js";
import type { Post } from "../repositories/posts.js";
import type { ReactionSummary } from "../repositories/reactions.js";
import type { Profile } from "../repositories/users.js";

interface TeamFields {
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

function toTeamResponse(team: TeamFields) {
  return {
    name: team.name,
    shortName: team.short_name,
    tla: team.tla,
    crestUrl: team.crest_url,
  };
}

export function toAuthorResponse(author: Author) {
  const team = author.favorite_team;
  return {
    id: author.id,
    username: author.username,
    firstName: author.first_name,
    lastName: author.last_name,
    profilePictureUrl: author.profile_picture_url,
    favoriteTeam: team && toTeamResponse(team),
  };
}

function toFeaturedBadgeResponse(badgeId: string | null) {
  const badge = BADGES.find((entry) => entry.id === badgeId);
  return badge
    ? { id: badge.id, name: badge.name, icon: badge.icon, image: badge.image }
    : null;
}

export function toProfileResponse(profile: Profile, kalos: number | null) {
  const team = profile.favorite_team;
  return {
    ...toAuthorResponse(profile),
    bio: profile.bio,
    followerCount: profile.followerCount,
    followingCount: profile.followingCount,
    isFollowing: profile.isFollowing,
    kalos,
    featuredBadge: toFeaturedBadgeResponse(profile.featured_badge_id),
    coverPictureUrl: profile.cover_picture_url,
    favoriteTeam: team && { id: team.id, ...toTeamResponse(team) },
  };
}

export function toReactionsResponse(reactions: ReactionSummary) {
  return {
    counts: reactions.counts,
    viewerReaction: reactions.viewerReaction,
  };
}

export function toPostResponse(post: Post) {
  return {
    id: post.id,
    ...(post.group_id !== null ? { groupId: post.group_id } : {}),
    content: post.content,
    createdAt: post.created_at.toISOString(),
    editedAt: post.edited_at?.toISOString() ?? null,
    author: {
      ...toAuthorResponse(post.author),
      featuredBadge: toFeaturedBadgeResponse(post.author.featured_badge_id),
    },
    teams: post.teams.map((team) => ({ id: team.id, ...toTeamResponse(team) })),
    images: post.images,
    commentCount: post.comment_count,
    reactions: toReactionsResponse(post.reactions),
  };
}

export function toCommentResponse(comment: Comment) {
  return {
    id: comment.id,
    postId: comment.post_id,
    parentId: comment.parent_id,
    content: comment.content,
    createdAt: comment.created_at.toISOString(),
    author: toAuthorResponse(comment.author),
    images: comment.images,
    replyCount: comment.reply_count,
    reactions: toReactionsResponse(comment.reactions),
  };
}
