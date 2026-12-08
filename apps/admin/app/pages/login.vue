<script lang="ts">
import { Body, Icon } from "#components";
import {
  definePageMeta,
  useHead,
  useLocale,
  useNuxtApp,
  useRoute,
} from "#imports";
</script>

<script setup lang="ts">
definePageMeta({ layout: false });

const { $t } = useNuxtApp();
const { locale } = useLocale();
useHead(() => ({
  title: $t.admin.login.title(),
  htmlAttrs: { lang: locale.value },
}));

const route = useRoute();
const redirect =
  typeof route.query.redirect === "string" ? route.query.redirect : "/";
const href = `/api/auth/login?${new URLSearchParams({ redirect })}`;
</script>

<template>
  <Body>
    <main class="admin-login">
      <Icon name="logo" class="admin-login-logo" aria-hidden="true" />
      <h1 class="admin-login-title">{{ $t.site.name() }}</h1>
      <p class="admin-login-tag">{{ $t.admin.site.tag() }}</p>
      <a :href="href" class="admin-login-action">{{
        $t.admin.login.google()
      }}</a>
    </main>
  </Body>
</template>

<style>
@import "~/assets/css/pages/login.css";
</style>
