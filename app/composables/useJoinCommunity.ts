import type { CommunityCardData } from '~/types/explore'

/** Join a community from any screen. Guests are stopped by the gate; everyone else picks a lane first. */
export function useJoinCommunity() {
  const gate = useAccountGate()

  const isMember = (c: Pick<CommunityCardData, 'viewerMembership'>) => c.viewerMembership?.status === 'active'

  /** Opens the "What kind of fan?" step. The join itself (POST /api/communities/:id/join) happens there, with the lane. */
  function join(community: Pick<CommunityCardData, 'slug'>) {
    gate.run(() => navigateTo(`/communities/${community.slug}/join`))
  }

  return { join, isMember }
}
