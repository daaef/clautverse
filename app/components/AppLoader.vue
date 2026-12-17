<script setup lang="ts">
/**
 * Full-screen Clautverse loader (Nuxt 4, SSR).
 * - Hero effect: when it hides, the logo flies into the header logo via the
 *   View Transitions API. The header logo opts in with useLoaderDone() (see bottom).
 *   Browsers without View Transitions get a plain fade.
 * - Rendered in the server HTML, so it shows instantly on every refresh.
 * - The SVG is in the HTML from the start, so its animation plays from page load.
 * - Fades out once the app is ready AND the logo animation has finished.
 */
const props = withDefaults(defineProps<{ minDuration?: number }>(), {
  minDuration: 1900, // ms: logo animation is ~1.6s, plus a short beat
})

const SVG = `<svg width="333" height="58" viewBox="0 0 333 58" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Clautverse">
  <title>Clautverse</title>
  <defs>
    <clipPath id="clautverse-loader-reveal">
      <rect x="199" y="0" height="58" width="270">
        <animate attributeName="x" from="199" to="64" begin="0.9s" dur="0.7s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.65 0 0.35 1"/>
      </rect>
    </clipPath>
  </defs>

  <!-- Wordmark: hidden, then slides out from behind the icon -->
  <g clip-path="url(#clautverse-loader-reveal)">
    <g transform="translate(-150 0)">
      <animateTransform attributeName="transform" type="translate" from="-150 0" to="0 0" begin="0.9s" dur="0.7s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.65 0 0.35 1"/>
    <path d="M90.8332 46.3713C79.8244 46.3713 73 39.5966 73 29.1856C73 18.7746 79.8244 12 90.8332 12C101.194 12 107.869 17.1806 107.869 25.6489V26.3961H99.5506V25.6489C99.5506 21.2653 97.0599 19.1731 90.9826 19.1731C83.6601 19.1731 80.9203 21.7634 80.9203 29.1856C80.9203 36.6078 83.6601 39.1981 90.9826 39.1981C97.0599 39.1981 99.5506 37.106 99.5506 32.7224V31.9752H107.869V32.7224C107.869 41.1907 101.244 46.3713 90.8332 46.3713Z" fill="#0F030E"/>
    <path d="M117.085 45.8731H109.613V12.4981H117.085V45.8731Z" fill="#0F030E"/>
    <path d="M127.173 46.3713C121.793 46.3713 118.555 43.8806 118.555 39.6963C118.555 36.0101 121.295 33.7187 126.625 33.1707L137.335 32.0748V31.1284C137.335 27.8905 135.89 26.9938 131.905 26.9938C128.119 26.9938 126.575 27.9901 126.575 30.8295V31.0287H119.053V30.8793C119.053 24.7024 124.234 20.4185 132.453 20.4185C140.772 20.4185 144.707 24.7024 144.707 31.228V45.8731H137.733V40.1446H137.335C136.189 44.03 132.702 46.3713 127.173 46.3713ZM126.077 39.1981C126.077 40.5431 127.123 41.091 129.315 41.091C134.396 41.091 137.136 39.8955 137.335 36.3588L128.667 37.355C126.874 37.5045 126.077 38.0026 126.077 39.1981Z" fill="#0F030E"/>
    <path d="M157.312 46.3713C150.288 46.3713 146.95 42.0375 146.95 36.4584V20.9166H154.422V33.9677C154.422 38.0026 156.116 39.6963 160.848 39.6963C165.73 39.6963 167.473 37.8034 167.473 33.5692V20.9166H174.946V45.8731H167.972V38.2517H167.573C166.926 42.436 163.887 46.3713 157.312 46.3713Z" fill="#0F030E"/>
    <path d="M194.856 45.8731H188.679C182.851 45.8731 179.314 43.1334 179.314 36.8569V31.9752L186.786 27.0935H179.314H175.379V20.9166H179.314V16.0847H186.786V20.9166H194.856V27.0935H186.786V36.0101C186.786 38.5007 187.732 39.1483 190.372 39.1483H194.856V45.8731Z" fill="#0F030E"/>
    <path d="M214.74 45.8731H205.525L194.167 20.9166H202.486L209.958 38.6004H210.456L217.978 20.9166H226.147L214.74 45.8731Z" fill="#0F030E"/>
    <path d="M239.876 46.3713C231.557 46.3713 225.879 42.2866 225.879 33.4198C225.879 25.4496 231.507 20.4185 239.727 20.4185C247.896 20.4185 253.326 24.7024 253.326 32.5231C253.326 33.4198 253.226 34.0673 253.127 34.9142H232.803C233.002 38.7498 234.795 40.3937 239.627 40.3937C244.06 40.3937 245.605 39.2479 245.605 37.106V36.6078H253.077V37.1558C253.077 42.5854 247.796 46.3713 239.876 46.3713ZM239.577 26.2466C235.144 26.2466 233.251 27.741 232.902 30.9789H246.153C245.953 27.6912 243.961 26.2466 239.577 26.2466Z" fill="#0F030E"/>
    <path d="M262.472 45.8731H255V20.9166H261.924V27.5418H262.372C263.07 23.5069 265.71 20.4185 270.741 20.4185C276.32 20.4185 278.612 24.2541 278.612 29.1358V33.2703H271.14V30.68C271.14 27.9403 270.044 26.7448 267.005 26.7448C263.668 26.7448 262.472 28.289 262.472 31.4272V45.8731Z" fill="#0F030E"/>
    <path d="M292.426 46.3713C284.007 46.3713 279.375 43.0836 279.375 37.3052V37.1558H286.847V37.6041C286.847 39.8457 288.241 40.4435 292.476 40.4435C296.461 40.4435 297.407 39.7959 297.407 38.3015C297.407 36.9067 296.66 36.5082 293.721 36.1097L286.697 35.2629C281.716 34.7149 278.926 32.4733 278.926 28.289C278.926 23.9054 282.662 20.4185 291.23 20.4185C299.4 20.4185 304.032 23.5069 304.032 29.5841V29.7336H296.56V29.4347C296.56 27.3923 295.564 26.3463 290.981 26.3463C287.245 26.3463 286.299 26.9938 286.299 28.5879C286.299 29.883 286.996 30.431 290.284 30.8295L295.614 31.477C302.289 32.2243 304.78 34.4659 304.78 38.6004C304.78 43.2828 300.147 46.3713 292.426 46.3713Z" fill="#0F030E"/>
    <path d="M319.55 46.3713C311.232 46.3713 305.553 42.2866 305.553 33.4198C305.553 25.4496 311.182 20.4185 319.401 20.4185C327.57 20.4185 333 24.7024 333 32.5231C333 33.4198 332.9 34.0673 332.801 34.9142H312.477C312.676 38.7498 314.469 40.3937 319.301 40.3937C323.735 40.3937 325.279 39.2479 325.279 37.106V36.6078H332.751V37.1558C332.751 42.5854 327.471 46.3713 319.55 46.3713ZM319.251 26.2466C314.818 26.2466 312.925 27.741 312.576 30.9789H325.827C325.628 27.6912 323.635 26.2466 319.251 26.2466Z" fill="#0F030E"/>
    </g>
  </g>

  <!-- Icon: starts centred, pops in, then slides left -->
  <g transform="translate(135 0)">
    <animateTransform attributeName="transform" type="translate" from="135 0" to="0 0" begin="0.9s" dur="0.7s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.65 0 0.35 1"/>
    <g transform="translate(32 29)">
      <g transform="scale(0.6)" opacity="0">
        <animateTransform attributeName="transform" type="scale" values="0.6;1.08;1" keyTimes="0;0.6;1" begin="0.1s" dur="0.5s" fill="freeze" calcMode="spline" keySplines="0.3 0 0.3 1;0.4 0 0.6 1"/>
        <animate attributeName="opacity" from="0" to="1" begin="0.1s" dur="0.25s" fill="freeze"/>
        <g transform="translate(-32 -29)">
      <path d="M9.24671 8.94995L18.8914 2.78531L22.7691 1.79102L33.607 2.78531L42.1579 7.85622L44.9419 4.67447L48.8197 8.94995L54.9843 18.7935L60.9501 35.8954V45.7389L59.9558 50.2132L53.4929 49.3184L47.3283 51.2075H40.7659H35.4961H28.9338L13.6216 43.6509L4.57351 34.7022L2.88321 23.1684L9.24671 8.94995Z" fill="white"/>
      <path d="M28.6962 18.0422C28.9757 16.4422 27.9053 14.9186 26.3053 14.6391C24.7053 14.3596 23.1817 15.43 22.9022 17.03L22.0552 21.8784C21.7757 23.4783 22.8462 25.002 24.4461 25.2815C26.0461 25.561 27.5697 24.4905 27.8492 22.8905L28.6962 18.0422Z" fill="black"/>
      <path d="M20.7595 16.25C21.039 14.6501 19.9686 13.1264 18.3686 12.8469C16.7686 12.5674 15.245 13.6379 14.9655 15.2379L14.1185 20.0862C13.839 21.6862 14.9095 23.2098 16.5094 23.4893C18.1094 23.7688 19.633 22.6984 19.9125 21.0984L20.7595 16.25Z" fill="black"/>
      <path fill-rule="evenodd" clip-rule="evenodd" d="M19.9881 0.605144C16.1178 1.51387 11.5061 4.43211 7.90085 8.25413C-0.473576 17.1312 -2.2614 27.7725 2.87543 38.1663C7.66709 47.8627 19.3115 54.902 32.049 55.8036C36.1981 56.0977 36.5482 56.0379 37.3444 54.9015L38.1966 53.6844L42.0477 55.3745C44.1654 56.3041 46.3417 57.0646 46.8833 57.0646C47.4249 57.0646 48.8967 56.0549 50.1538 54.8208C52.4284 52.5891 52.4487 52.5819 54.1262 53.4489C56.9567 54.913 58.2928 54.5755 60.7584 51.7742C62.7778 49.4804 63 48.9399 63 46.3268C63 39.5009 60.6102 28.2219 57.5389 20.5516C54.5553 13.1001 49.1447 4.98085 46.3686 3.78952C45.0477 3.22267 44.617 3.28193 43.3505 4.20712L41.8732 5.28596L39.6782 3.74562C35.0315 0.48442 26.3799 -0.89513 19.9881 0.605144ZM20.8474 4.10944C8.1851 7.67026 2.59776 20.8786 8.48801 33.3302C12.3238 41.4385 22.6391 47.8753 33.827 49.1413L37.2105 49.5243L36.3808 47.1724C35.9243 45.879 35.6208 44.7513 35.7059 44.6657C35.7915 44.5806 38.6675 45.7374 42.0977 47.2371C45.5279 48.7369 48.4494 49.8486 48.5899 49.7081C48.7304 49.5671 48.3007 47.8155 47.6351 45.8153C46.9695 43.8151 46.5475 42.0553 46.6978 41.9055C46.8476 41.7551 49.7088 43.0057 53.0556 44.6844C56.4024 46.3624 59.2932 47.7359 59.4798 47.7359C60.0049 47.7359 59.1879 40.3674 58.0009 34.4003C56.2065 25.3761 51.9104 15.2704 47.5034 9.70666C45.9801 7.78276 45.7331 7.65051 45.3742 8.56417C45.1509 9.13268 44.938 10.7092 44.9012 12.0674L44.8337 14.5367L43.9025 13.1649C38.5369 5.26291 29.4447 1.69166 20.8474 4.10944Z" fill="black"/>
        </g>
      </g>
    </g>
  </g>
</svg>`

const visible = ref(true)
const fading = ref(false)
// Shared flag: the header logo only takes the shared view-transition-name once the
// loader is gone (two visible elements with the same name would cancel the transition).
const loaderDone = useState('clautverse-loader-done', () => false)

// If JavaScript is off, never trap the user behind the loader.
useHead({
  noscript: [{ innerHTML: '<style>.clautverse-loader{display:none!important}</style>' }],
})

onMounted(async () => {
  document.documentElement.style.overflow = 'hidden'
  await Promise.all([
    new Promise<void>((resolve) => onNuxtReady(() => resolve())),
    new Promise<void>((resolve) => setTimeout(resolve, props.minDuration)),
  ])

  const finish = () => {
    visible.value = false
    loaderDone.value = true
    document.documentElement.style.overflow = ''
  }

  // A hidden document (background tab) can't run a view transition: the browser skips it
  // and rejects its promises with InvalidStateError, so take the plain path instead.
  const canTransition = typeof document.startViewTransition === 'function'
  if (canTransition && document.visibilityState === 'visible') {
    // Hero: browser morphs the loader logo into the header logo.
    const transition = document.startViewTransition(async () => {
      finish()
      await nextTick()
    })
    // The tab can still be hidden mid-transition; a skipped transition is harmless.
    transition.ready.catch(() => {})
    transition.finished.catch(() => {})
  } else if (canTransition) {
    finish()
  } else {
    // Fallback: fade out, then remove.
    fading.value = true
    setTimeout(finish, 400)
  }
})
</script>

<template>
  <div
      v-if="visible"
      class="clautverse-loader"
      :class="{ 'is-fading': fading }"
      role="status"
      aria-live="polite"
      aria-label="Loading Clautverse"
  >
    <!-- Blurred colour background (from the splash screen design) -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="absolute left-[18%] top-[12%] size-[362px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#BF8CBD] blur-[112px]" />
      <div class="absolute left-[8%] top-[26%] size-[256px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#BF8CBD] blur-[167px]" />
      <div class="absolute left-[12%] top-[70%] size-[418px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFE04F] blur-[129px]" />
      <div class="absolute left-[89%] top-[88%] size-[418px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#37C3C1] blur-[129px]" />
      <div class="absolute left-[90%] top-[9%] size-[291px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFB075] blur-[102px]" />
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -- SVG is the constant defined above, never user input (injected so the animation restarts on every load) -->
    <div class="clautverse-loader__logo relative" v-html="SVG" />
  </div>
</template>

<style scoped>
.clautverse-loader {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #D9D9D9;
  transition: opacity 0.4s ease;
}
.clautverse-loader.is-fading {
  opacity: 0;
}
.clautverse-loader__logo {
  width: min(240px, 60vw);
  view-transition-name: clautverse-logo;
}
.clautverse-loader__logo :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}
</style>

<style>
/* Hero timing (global: view-transition pseudo-elements live on the document root) */
::view-transition-group(clautverse-logo) {
  animation-duration: 0.7s;
  animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
}
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 0.5s;
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
</style>