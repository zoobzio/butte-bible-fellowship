<script lang="ts">
import { createError, definePageMeta, useHead, useNuxtApp } from "#imports";

import DrawnPage from "~/components/DrawnPage.vue";
import { useDrawnPage } from "~/composables/drawn";
</script>

<script setup lang="ts">
definePageMeta({
  keepalive: true,
});

const { $t } = useNuxtApp();

/*
 * A page of the site's tree, by its address: the home page at the root,
 * and every page the admin makes under it. What the page is made of is
 * kept in the database, and comes with what each of its blocks draws.
 * The pages with a route of their own come before this one.
 */
const { data: page } = await useDrawnPage();

if (!page.value) {
  throw createError({
    statusCode: 404,
    message: $t.page.notFound(),
  });
}

useHead(() => ({
  title: page.value?.title,
  meta: page.value?.description
    ? [{ name: "description", content: page.value.description }]
    : [],
}));
</script>

<template>
  <DrawnPage v-if="page" :page="page" />
</template>
