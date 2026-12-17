<template>
  <div class="clautverse-dark-bg relative flex min-h-dvh flex-col text-white">
    <UHeader
        to="/"
        :toggle="false"
        :ui="{
          root: 'static border-0 bg-transparent backdrop-blur-none h-auto pt-6 lg:pt-10',
          container: 'h-auto px-8 lg:px-12',
        }"
    >
      <template #left>
        <BrandLogo img-class="h-6 w-auto lg:h-8" />
      </template>

      <template #right>
        <!-- Desktop only: secondary action moves to the header -->
        <UButton
            to="/explore"
            label="Explore Clautverse"
            variant="brand-outline"
            class="hidden h-11 px-6 text-sm lg:inline-flex"
        />
      </template>
    </UHeader>

    <UMain class="flex min-h-0 flex-1 flex-col justify-end lg:justify-center">
      <slot />
    </UMain>
  </div>
</template>

<style scoped>.clautverse-dark-bg {
  background-color: #0F030E;
  background-image:
    /* Fade to dark: eased (smoothstep) so there's no visible edge; solid #101014 from 64.59% down, same as Figma */
      linear-gradient(to bottom, rgba(16, 16, 20, 0.000) 0.00%, rgba(16, 16, 20, 0.015) 4.61%, rgba(16, 16, 20, 0.055) 9.23%, rgba(16, 16, 20, 0.118) 13.84%, rgba(16, 16, 20, 0.198) 18.45%, rgba(16, 16, 20, 0.292) 23.07%, rgba(16, 16, 20, 0.394) 27.68%, rgba(16, 16, 20, 0.500) 32.29%, rgba(16, 16, 20, 0.606) 36.91%, rgba(16, 16, 20, 0.708) 41.52%, rgba(16, 16, 20, 0.802) 46.13%, rgba(16, 16, 20, 0.882) 50.75%, rgba(16, 16, 20, 0.945) 55.36%, rgba(16, 16, 20, 0.985) 59.97%, rgba(16, 16, 20, 1.000) 64.59%),
      radial-gradient(ellipse 50.68% 60.45% at 73.67% 71.83%, rgba(255, 131, 58, 0.338) 0%, rgba(255, 131, 58, 0.283) 20%, rgba(255, 131, 58, 0.165) 40%, rgba(255, 131, 58, 0.067) 60%, rgba(255, 131, 58, 0.019) 80%, rgba(255, 131, 58, 0.000) 100%),
      radial-gradient(ellipse 57.43% 23.42% at 57.48% 48.46%, rgba(99, 57, 47, 0.865) 0%, rgba(99, 57, 47, 0.722) 20%, rgba(99, 57, 47, 0.421) 40%, rgba(99, 57, 47, 0.171) 60%, rgba(99, 57, 47, 0.049) 80%, rgba(99, 57, 47, 0.000) 100%),
      radial-gradient(ellipse 56.75% 30.02% at 37.55% 69.54%, rgba(255, 134, 100, 0.490) 0%, rgba(255, 134, 100, 0.409) 20%, rgba(255, 134, 100, 0.239) 40%, rgba(255, 134, 100, 0.097) 60%, rgba(255, 134, 100, 0.028) 80%, rgba(255, 134, 100, 0.000) 100%),
      radial-gradient(ellipse 56.97% 38.43% at 36.42% 44.45%, rgba(134, 76, 52, 1.000) 0%, rgba(134, 76, 52, 0.835) 20%, rgba(134, 76, 52, 0.487) 40%, rgba(134, 76, 52, 0.198) 60%, rgba(134, 76, 52, 0.056) 80%, rgba(134, 76, 52, 0.000) 100%),
      radial-gradient(ellipse 56.79% 27.66% at 30.63% 28.78%, rgba(124, 84, 64, 1.000) 0%, rgba(124, 84, 64, 0.835) 20%, rgba(124, 84, 64, 0.487) 40%, rgba(124, 84, 64, 0.198) 60%, rgba(124, 84, 64, 0.056) 80%, rgba(124, 84, 64, 0.000) 100%),
      radial-gradient(ellipse 50.74% 34.15% at 69.33% 26.09%, rgba(128, 99, 139, 0.666) 0%, rgba(128, 99, 139, 0.556) 20%, rgba(128, 99, 139, 0.324) 40%, rgba(128, 99, 139, 0.132) 60%, rgba(128, 99, 139, 0.037) 80%, rgba(128, 99, 139, 0.000) 100%),
      radial-gradient(ellipse 57.58% 25.93% at 56.67% 14.42%, rgba(79, 148, 116, 0.708) 0%, rgba(79, 148, 116, 0.591) 20%, rgba(79, 148, 116, 0.345) 40%, rgba(79, 148, 116, 0.140) 60%, rgba(79, 148, 116, 0.040) 80%, rgba(79, 148, 116, 0.000) 100%);
  background-repeat: no-repeat;
}
</style>
