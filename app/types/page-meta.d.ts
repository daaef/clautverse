declare module '#app' {
  interface PageMeta {
    /** Auth shell: where the back button goes (default `/`). */
    backTo?: string
    /** Auth shell: label of the desktop back link (default "Back to home"). */
    backLabel?: string
    /** Steps that need the pending email: where to go when it is missing (default `/auth/sign-up`). */
    pendingEmailRedirect?: string
  }
}

export {}
