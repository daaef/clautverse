import type { ApiMe } from '~/types/me'

/**
 * The signed-in account (`null` = signed out). Written only by the session guard before each page
 * renders, so a page, its layout and the server-rendered HTML always agree: never fetch it elsewhere.
 */
export function useSession() {
  return useState<ApiMe | null>('session', () => null)
}
