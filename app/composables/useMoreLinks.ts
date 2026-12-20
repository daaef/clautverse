/** The rows of the More page, and of the More menu on desktop: one list so the two never drift apart. */
export interface MoreLink { label: string, icon: string, to: string }

export function useMoreLinks() {
  const account: MoreLink[] = [
    { label: 'Manage Profile', icon: 'i-cv-profile', to: '/settings/profile' },
    { label: 'Login and Security', icon: 'i-lucide-lock', to: '/settings/security' },
    { label: 'Notification settings', icon: 'i-cv-notification', to: '/settings/notifications' },
  ]
  const info: MoreLink[] = [
    { label: 'Privacy Policy', icon: 'i-lucide-shield-check', to: '/privacy' },
    { label: 'Terms of Service', icon: 'i-lucide-file-text', to: '/terms' },
    { label: 'Help & Support', icon: 'i-lucide-circle-help', to: '/help' },
    { label: 'Send Feedback', icon: 'i-lucide-thumbs-up', to: '/feedback' },
  ]
  return { account, info }
}
