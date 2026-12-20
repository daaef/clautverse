<script setup lang="ts">
// The app shell for guests and members. Phone: top bar + bottom tab bar. Desktop (from `lg`): a slim icon rail on
// the left that shows names on hover, one centred column, and a right rail on pages that want it (`rail` meta).
const route = useRoute()
const session = useSession()
const gate = useAccountGate()
const notify = useNotify()
const signingOut = ref(false)
const showRail = computed(() => route.meta.rail !== false)

interface NavItem { label: string, icon: string, activeIcon?: string, to?: string, soon?: string }
const nav: NavItem[] = [
  { label: 'Home', icon: 'i-cv-home', to: '/' },
  { label: 'Missions', icon: 'i-cv-missions-outline', activeIcon: 'i-cv-missions', to: '/missions' },
  { label: 'Discover', icon: 'i-cv-discover', to: '/explore' },
]
// Which rail item the current page belongs to (the More pages count as More, the profile page as Profile).
const onNotifications = computed(() => route.path === '/notifications')
const onProfile = computed(() => route.path === '/settings/profile')
const MORE_PAGES = ['/more', '/settings', '/privacy', '/terms', '/help', '/feedback', '/apply', '/saved']
const onMore = computed(() => !onProfile.value && MORE_PAGES.some(p => route.path === p || route.path.startsWith(`${p}/`)))

const iconFor = (item: NavItem) => (isActive(item) && item.activeIcon) || item.icon
const isActive = (item: NavItem) => item.to === '/'
  ? route.path === '/'
  : !!item.to && (route.path.startsWith(item.to) || (item.to === '/explore' && route.path.startsWith('/communities')))

function onSoon(item: NavItem) {
  gate.run(() => notify.info('Coming soon', item.soon))
}

async function signOut() {
  signingOut.value = true
  try {
    await useAuthClient().signOut()
    session.value = null
    // Full reload on purpose: nothing from the signed-in app stays in memory or in the back/forward cache.
    window.location.assign('/')
  }
  catch (e) {
    notify.error('Could not sign you out', e)
    signingOut.value = false
  }
}

// The More menu (desktop rail, and guests on a phone). Signed in, the phone tab opens the More page instead.
const { account, info } = useMoreLinks()
const moreItems = computed(() => session.value
  ? [
      account.map(l => ({ label: l.label, icon: l.icon, to: l.to })),
      [{ label: 'Saved', icon: 'i-cv-saved', to: '/saved' }, ...info.map(l => ({ label: l.label, icon: l.icon, to: l.to }))],
      [{ label: 'Sign out', icon: 'i-lucide-log-out', onSelect: signOut }],
    ]
  : [
      [
        { label: 'Sign in', icon: 'i-lucide-log-in', to: '/auth/sign-in' },
        { label: 'Create an account', icon: 'i-lucide-user-plus', to: '/auth/sign-up' },
      ],
      info.filter(l => l.to !== '/feedback').map(l => ({ label: l.label, icon: l.icon, to: l.to })),
    ])

// Rail rows: the icon stays put; the name fades in when the rail opens.
const railItem = 'flex h-12 items-center gap-4 rounded-full px-3.5 font-medium whitespace-nowrap'
const railLabel = 'opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100'

// Unread notifications (the dot on the bell). Only asked for when signed in, and only in the browser.
const { data: unreadData } = useFetch<{ count: number }>('/api/notifications/unread-count', { key: 'notifications-unread', lazy: true, server: false, immediate: !!session.value })
// Quietly load Discover while the visitor looks at this page, so opening it is instant (useWarm).
const { warm, warmWhenIdle } = useWarm()
onMounted(() => warmWhenIdle([
  () => warm('/api/discover'),
  () => warm('/api/banners'),
  () => warm('/api/watch-parties', { status: 'upcoming', limit: 12 }),
]))

const unread = computed(() => (session.value ? unreadData.value?.count ?? 0 : 0))

const itemClass = (active: boolean) => active
  ? 'bg-linear-to-r from-brand-purple to-brand-gold text-white'
  : 'text-muted hover:text-highlighted'
</script>

<template>
  <div class="min-h-dvh bg-default text-default lg:pl-20">
    <!-- Phone: top bar -->
    <header class="sticky top-0 z-30 flex items-center justify-between bg-default/90 px-4 py-3 backdrop-blur lg:hidden">
      <BrandLogo img-class="h-6 w-auto" />
      <!-- Notifications and profile sit together in one rounded outline, as in the design. -->
      <div class="flex items-center gap-2 rounded-full p-1.5 ring ring-default">
        <UButton
            color="neutral"
            variant="ghost"
            class="relative size-10 justify-center rounded-full p-0"
            :class="onNotifications ? 'bg-accented' : ''"
            aria-label="Notifications"
            @click="gate.run(() => navigateTo('/notifications'))"
        >
          <UIcon name="i-cv-notification" class="size-6" />
          <span v-if="unread" class="absolute top-0.5 right-0.5 size-3.5 rounded-full bg-brand-purple" aria-hidden="true" />
        </UButton>
        <UButton
            color="neutral"
            variant="ghost"
            class="size-10 justify-center rounded-full p-0"
            :class="onProfile ? 'bg-accented' : ''"
            aria-label="Profile"
            @click="gate.run(() => navigateTo('/settings/profile'))"
        >
          <UIcon name="i-cv-profile" class="size-9 text-white" />
        </UButton>
      </div>
    </header>

    <!-- Desktop: a slim icon rail, as on Instagram. Hovering (or tabbing into) it opens it over the page to show the names. -->
    <aside
        class="group/rail fixed inset-y-0 left-0 z-40 hidden w-20 flex-col gap-2 overflow-hidden bg-default px-3 py-6 transition-[width] duration-200 hover:w-64 focus-within:w-64 motion-reduce:transition-none lg:flex"
        aria-label="Main"
    >
      <div class="mb-6 flex h-10 items-center px-2">
        <!-- The logo mark while the rail is slim; the full logo once it opens. -->
        <NuxtLink to="/" aria-label="Clautverse home" class="group-hover/rail:hidden group-focus-within/rail:hidden">
          <img src="/brand/logo-only.svg" alt="" width="31" height="28" class="h-7 w-auto">
        </NuxtLink>
        <BrandLogo class="hidden group-hover/rail:block group-focus-within/rail:block" img-class="h-7 w-auto" />
      </div>

      <template v-for="item in nav" :key="item.label">
        <NuxtLink
            v-if="item.to"
            :to="item.to"
            :class="[railItem, itemClass(isActive(item))]"
            :aria-current="isActive(item) ? 'page' : undefined"
        >
          <UIcon :name="iconFor(item)" class="size-6 shrink-0" />
          <span :class="railLabel">{{ item.label }}</span>
        </NuxtLink>
        <button v-else type="button" :class="[railItem, itemClass(false)]" @click="onSoon(item)">
          <UIcon :name="iconFor(item)" class="size-6 shrink-0" />
          <span :class="railLabel">{{ item.label }}</span>
        </button>
      </template>

      <button type="button" :class="[railItem, itemClass(onNotifications)]" :aria-current="onNotifications ? 'page' : undefined" @click="gate.run(() => navigateTo('/notifications'))">
        <span class="relative shrink-0">
          <UIcon name="i-cv-notification" class="size-6" />
          <span v-if="unread" class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-brand-purple" aria-hidden="true" />
        </span>
        <span :class="railLabel">Notifications<span v-if="unread" class="sr-only"> ({{ unread }} unread)</span></span>
      </button>
      <button type="button" :class="[railItem, itemClass(onProfile)]" :aria-current="onProfile ? 'page' : undefined" @click="gate.run(() => navigateTo('/settings/profile'))">
        <UIcon name="i-cv-profile" class="size-6 shrink-0" />
        <span :class="railLabel">Profile</span>
      </button>

      <div class="mt-auto">
        <UDropdownMenu :items="moreItems" :content="{ side: 'top', align: 'start' }">
          <button type="button" :class="[railItem, 'w-full', itemClass(onMore)]" :aria-current="onMore ? 'page' : undefined">
            <UIcon name="i-cv-more" class="size-6 shrink-0" />
            <span :class="railLabel">More</span>
          </button>
        </UDropdownMenu>
      </div>
    </aside>

    <div class="mx-auto flex w-full max-w-5xl justify-center gap-10 px-4 lg:pt-6">
      <main class="w-full min-w-0 max-w-2xl pb-28 lg:pb-10">
        <slot />
      </main>
      <aside v-if="showRail" class="hidden w-80 shrink-0 xl:block">
        <AppRail />
      </aside>
    </div>

    <!-- Phone: bottom tab bar -->
    <nav
        aria-label="Main"
        class="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul class="mx-auto flex max-w-md items-center justify-between rounded-full bg-elevated p-1.5 ring ring-default">
        <li v-for="item in nav" :key="item.label">
          <NuxtLink
              v-if="item.to"
              :to="item.to"
              class="flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              :class="itemClass(isActive(item))"
              :aria-current="isActive(item) ? 'page' : undefined"
          >
            <UIcon :name="iconFor(item)" class="size-5" />
            <span v-if="isActive(item)">{{ item.label }}</span>
            <span v-else class="sr-only">{{ item.label }}</span>
          </NuxtLink>
          <button
              v-else
              type="button"
              class="flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              :class="itemClass(false)"
              @click="onSoon(item)"
          >
            <UIcon :name="iconFor(item)" class="size-5" />
            <span class="sr-only">{{ item.label }}</span>
          </button>
        </li>
        <li v-if="session">
          <NuxtLink to="/more" class="flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium" :class="itemClass(onMore)">
            <UIcon name="i-cv-more" class="size-5" />
            <span :class="onMore ? '' : 'sr-only'">More</span>
          </NuxtLink>
        </li>
        <li v-else>
          <UDropdownMenu :items="moreItems" :content="{ side: 'top', align: 'end' }">
            <button type="button" class="flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium" :class="itemClass(false)">
              <UIcon name="i-cv-more" class="size-5" />
              <span class="sr-only">More</span>
            </button>
          </UDropdownMenu>
        </li>
      </ul>
    </nav>

    <UnlockModal />
  </div>
</template>
