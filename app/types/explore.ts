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
  viewerMembership: { status: 'active' | 'left' | 'removed' } | null
}

export interface CommunityDetail extends CommunityCardData {
  description: string | null
  rules: string | null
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
  status: 'scheduled' | 'live' | 'ended' | 'cancelled'
  startsAt: string
  community: { id: string, slug: string, name: string, imageUrl: string | null }
}

export interface DropItem {
  id: string
  type: 'text' | 'voice' | 'image'
  locked: boolean
  body: string | null
  teaser: string | null
  talent: { id: string, name: string, imageUrl: string | null } | null
  publishedAt: string | null
  reactionCounts: { like: number }
  replyCount: number
}

export interface DiscoverSection { key: string, title: string, items: CommunityCardData[] }
