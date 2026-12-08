<script lang="ts">
import { Icon, NuxtLink } from "#components";
import { useNuxtApp, useTemplateRef } from "#imports";

import AppMobileNav from "#layers/bbf/app/components/AppMobileNav.vue";
import ColorMode from "#layers/bbf/app/components/ColorMode.vue";
import LanguagePicker from "#layers/bbf/app/components/LanguagePicker.vue";
import ThemePicker from "#layers/bbf/app/components/ThemePicker.vue";
import ThemeSettings from "#layers/bbf/app/components/ThemeSettings.vue";
import {
  useHeaderHeight,
  useNavigation,
} from "#layers/bbf/app/composables/navigation";
</script>

<script setup lang="ts">
defineOptions({ name: "AppHeader" });

/* What an app adds at the right end of the bar: the admin's account menu. */
defineSlots<{ default?: () => unknown }>();

const { $t } = useNuxtApp();
const { home, tagline, links } = useNavigation();

// Do not name this ref `header`. A production build resolves that name to a config.
useHeaderHeight(useTemplateRef<HTMLElement>("root"));
</script>

<template>
  <header ref="root" class="site-header">
    <NuxtLink :to="home" class="site-brand">
      <Icon name="logo" class="site-brand-logo" aria-hidden="true" />
      <span class="site-brand-text">
        <span class="site-brand-name">{{ $t.site.name() }}</span>
        <span class="site-brand-tag">{{ tagline }}</span>
      </span>
    </NuxtLink>

    <nav class="site-nav" :aria-label="$t.navigation.label()">
      <NuxtLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="site-nav-link"
        :data-active="link.active ? '' : undefined"
      >
        {{ link.label }}
      </NuxtLink>
    </nav>

    <div class="site-actions">
      <div
        class="site-controls"
        role="group"
        :aria-label="$t.appearance.label()"
      >
        <ColorMode />
        <ThemePicker />
        <ThemeSettings />
        <LanguagePicker />
      </div>
      <slot />
      <AppMobileNav />
    </div>
  </header>
</template>

<style>
@import "../assets/css/components/app-header.css";
</style>
