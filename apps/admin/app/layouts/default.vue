<script lang="ts">
import { Body } from "#components";
import { useHead, useLocale } from "#imports";

import AppHeader from "#layers/bbf/app/components/AppHeader.vue";
import AccountMenu from "~/components/AccountMenu.vue";
</script>

<script setup lang="ts">
defineOptions({ name: "Default" });

const { locale } = useLocale();
useHead(() => ({ htmlAttrs: { lang: locale.value } }));
</script>

<template>
  <Body>
    <AppHeader>
      <AccountMenu />
    </AppHeader>
    <main :key="locale" class="admin-main">
      <slot />
    </main>
  </Body>
</template>

<style>
@import "~/assets/css/layouts/default.css";
</style>
