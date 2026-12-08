<script lang="ts">
import { Icon, Menu } from "#components";
import { defineMenu, useNuxtApp } from "#imports";
import { useNavigation } from "#layers/bbf/app/composables/navigation";
</script>

<script setup lang="ts">
defineOptions({ name: "AppMobileNav" });

const { $t } = useNuxtApp();
const { links } = useNavigation();

const menu = defineMenu(() => ({
  groups: [
    {
      key: "primary",
      items: links.value.map(({ label, to }) => ({ label, link: { to } })),
    },
  ],
  align: "end" as const,
}));
</script>

<template>
  <div class="site-nav-mobile">
    <Menu v-bind="menu">
      <button type="button" :aria-label="$t.navigation.open()">
        <Icon name="menu" class="icon" />
      </button>
    </Menu>
  </div>
</template>

<style>
@import "../assets/css/components/app-mobile-nav.css";
</style>
