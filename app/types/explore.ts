/** Shapes of the public (guest-readable) API responses the Explore and community screens read. */
export interface Page<T> { items: T[], nextCursor: string | null }

export interface CommunityCardData {
  id: string
  slug: string
  name: string
  imageUrl: string | null
  coverUrl: string | null
  verified: boolean
  subtitle: string | null
  memberCount: number
  viewerMembership: { id: string, status: 'active' | 'left' | 'removed', alertsEnabled: boolean, lane: string | null, originalPosition: number | null } | null
}

export interface CommunityDetail extends CommunityCardData {
  description: string | null
  rules: string | null
  /** How many Originals-only posts are live (the number on the Originals tab). */
  originalsPosts: number
}

export interface MissionItem {
  id: string
  communityId: string
  creator: { id: string, username: string | null, displayName: string | null, avatarUrl: string | null } | null
  title: string
  description: string
  xpReward: number
  /** self: the fan says it is done. post / reply: the app sees the fan do it and completes it by itself. */
  kind: 'self' | 'post' | 'reply'
  targetDropId: string | null
  deadline: string | null
  status: 'pending' | 'approved' | 'rejected' | 'closed' | 'expired'
  completionPolicy: { review: 'auto' | 'owner', proof: 'none' | 'link' | 'text' }
  targetCount: number | null
  completedCount: number
  viewerCompletion: { status: 'submitted' | 'approved' | 'rejected' } | null
}

export interface Banner {
  id: string
  title: string
  subtitle: string | null
  imageUrl: string
  communityId: string | null
  communitySlug: string | null
}

export interface WatchPartyItem {
  id: string
  title: string
  status: 'scheduled' | 'live' | 'ended' | 'cancelled' | 'pending_review' | 'rejected'
  startsAt: string
  community: { id: string, slug: string, name: string, imageUrl: string | null, coverUrl?: string | null }
  link?: string | null
  rsvpCount?: number
}

export interface DropItem {
  id: string
  type: 'text' | 'voice' | 'image'
  locked: boolean
  body: string | null
  teaser: string | null
  status: string
  talent: { id: string, name: string, imageUrl: string | null } | null
  /** Who wrote it. `byStar` is true for the community's Star (or an admin), false for a fan. */
  author: { id: string, username: string | null, displayName: string | null, avatarUrl: string | null } | null
  byStar: boolean
  viewerReaction?: 'like' | null
  viewerBookmarked?: boolean
  /** Set on feed posts: where the post came from. */
  community?: { id: string, slug: string, name: string, imageUrl: string | null }
  publishedAt: string | null
  reactionCounts: { like: number }
  replyCount: number
}

export interface DiscoverSection { key: string, title: string, items: CommunityCardData[] }

/** A newly arrived Star with a community ("New talents" in Discover). */
export interface NewTalent { id: string, slug: string, name: string, knownFor: string | null, imageUrl: string | null, communityId: string | null, communitySlug: string | null }
