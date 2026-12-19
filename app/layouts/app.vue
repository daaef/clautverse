<script setup lang="ts">
// The app shell for guests and members. Phone: top bar + bottom tab bar. Desktop (from `lg`): icon rail on
// the left (with labels from `xl`), one centred column, and a right rail on pages that want it (`rail` meta).
const route = useRoute()
const session = useSession()
const gate = useAccountGate()
const notify = useNotify()
const signingOut = ref(false)
const showRail = computed(() => route.meta.rail !== false)

interface NavItem { label: string, icon: string, activeIcon?: string, to?: string, soon?: string }
const nav: NavItem[] = [
  { label: 'Home', icon: 'i-cv-home', to: '/' },
  { label: 'Missions', icon: 'i-cv-missions-outline', activeIcon: 'i-cv-missions', soon: 'Missions are being built.' },
  { label: 'Discover', icon: 'i-cv-discover', to: '/explore' },
]
const iconFor = (item: NavItem) => (isActive(item) && item.activeIcon) || item.icon
const isActive = (item: NavItem) => item.to === '/'
  ? route.path === '/'
  : !!item.to && (route.path.startsWith(item.to) || route.path.startsWith('/communities'))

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

const moreItems = computed(() => session.value
  ? [[{ label: 'Sign out', icon: 'i-lucide-log-out', onSelect: signOut }]]
  : [[
      { label: 'Sign in', icon: 'i-lucide-log-in', to: '/auth/sign-in' },
      { label: 'Create an account', icon: 'i-lucide-user-plus', to: '/auth/sign-up' },
    ]])

const itemClass = (active: boolean) => active
  ? 'bg-linear-to-r from-brand-purple to-brand-gold text-white'
  : 'text-muted hover:text-highlighted'
</script>

<template>
  <div class="min-h-dvh bg-default text-default lg:pl-20 xl:pl-64">
    <!-- Phone: top bar -->
    <header class="sticky top-0 z-30 flex items-center justify-between bg-default/90 px-4 py-3 backdrop-blur lg:hidden">
      <BrandLogo img-class="h-6 w-auto" />
      <!-- Notifications and profile sit together in one rounded outline, as in the design. -->
      <div class="flex items-center gap-1 rounded-full p-1 ring ring-default">
        <UButton
            color="neutral"
            variant="ghost"
            class="relative size-10 justify-center rounded-full p-0"
            aria-label="Notifications"
            @click="gate.run(() => notify.info('Coming soon', 'Notifications are being built.'))"
        >
          <UIcon name="i-cv-notification" class="size-5" />
          <span class="absolute top-2 right-2 size-2.5 rounded-full bg-brand-purple" aria-hidden="true" />
        </UButton>
        <UButton
            color="neutral"
            variant="ghost"
            class="size-10 justify-center rounded-full p-0"
            aria-label="Profile"
            @click="gate.run(() => notify.info('Coming soon', 'Profiles are being built.'))"
        >
          <UAvatar icon="i-cv-user" size="sm" />
        </UButton>
      </div>
    </header>

    <!-- Desktop: left rail -->
    <aside class="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col gap-2 border-r border-default bg-default px-3 py-6 lg:flex xl:w-64 xl:px-5">
      <NuxtLink to="/" aria-label="Clautverse home" class="mb-6 flex h-10 items-center px-2 xl:hidden">
        <img src="/favicon.png" alt="" class="size-8 rounded-lg">
      </NuxtLink>
      <BrandLogo class="mb-6 hidden px-2 xl:block" img-class="h-7 w-auto" />

      <template v-for="item in nav" :key="item.label">
        <NuxtLink
            v-if="item.to"
            :to="item.to"
            class="flex h-12 items-center gap-4 rounded-full px-3.5 font-medium"
            :class="itemClass(isActive(item))"
            :aria-current="isActive(item) ? 'page' : undefined"
        >
          <UIcon :name="iconFor(item)" class="size-6 shrink-0" />
          <span class="hidden xl:inline">{{ item.label }}</span>
          <span class="sr-only xl:hidden">{{ item.label }}</span>
        </NuxtLink>
        <button
            v-else
            type="button"
            class="flex h-12 items-center gap-4 rounded-full px-3.5 font-medium"
            :class="itemClass(false)"
            @click="onSoon(item)"
        >
          <UIcon :name="iconFor(item)" class="size-6 shrink-0" />
          <span class="hidden xl:inline">{{ item.label }}</span>
          <span class="sr-only xl:hidden">{{ item.label }}</span>
        </button>
      </template>

      <div class="mt-auto">
        <UDropdownMenu :items="moreItems" :content="{ side: 'top', align: 'start' }">
          <button type="button" class="flex h-12 w-full items-center gap-4 rounded-full px-3.5 font-medium text-muted hover:text-highlighted">
            <UIcon name="i-cv-more" class="size-6 shrink-0" />
            <span class="hidden xl:inline">More</span>
            <span class="sr-only xl:hidden">More</span>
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
        <li>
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
