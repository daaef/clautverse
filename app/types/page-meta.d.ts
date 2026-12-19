declare module '#app' {
  interface PageMeta {
    /** Auth shell: where the back button goes (default `/`). */
    backTo?: string
    /** App layout: show the right-hand rail (suggested communities) on wide screens. Default true. */
    rail?: boolean
    /** Auth shell: label of the desktop back link (default "Back to home"). */
    backLabel?: string
    /** Steps that need the pending email: where to go when it is missing (default `/auth/sign-up`). */
    pendingEmailRedirect?: string
  }
}

export {}
