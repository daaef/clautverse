import type { CommunityCardData } from '~/types/explore'

/** Join a community from any screen. Guests are stopped by the gate. */
export function useJoinCommunity() {
  const gate = useAccountGate()
  const notify = useNotify()

  const isMember = (c: Pick<CommunityCardData, 'viewerMembership'>) => c.viewerMembership?.status === 'active'

  function join(_community: Pick<CommunityCardData, 'id'>) {
    // POST /api/communities/:id/join needs a lane. The lane picker is not designed yet, so signed-in
    // users are told instead of failing; this is the single place to wire it up.
    gate.run(() => notify.info('Joining opens soon', 'Choosing your lane is the next piece we are building.'))
  }

  return { join, isMember }
}
