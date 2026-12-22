<script lang="ts">
import { createError, definePageMeta, useHead, useNuxtApp } from "#imports";

import DrawnPage from "~/components/DrawnPage.vue";
import { usePublishedPage } from "~/composables/drawn";
</script>

<script setup lang="ts">
definePageMeta({
  keepalive: true,
});

const { $t } = useNuxtApp();

/*
 * A page of the site's tree, by its address: the home page at the root,
 * and every page the admin makes under it. What the page is made of is
 * kept in the database, and its blocks are fetched as it is drawn. The
 * pages with a route of their own come before this one.
 */
const { data: page } = await usePublishedPage();

if (!page.value) {
  throw createError({
    statusCode: 404,
    message: $t.page.notFound(),
  });
}

/*
 * The tab reads as the other pages' do: the page, then the church. The
 * home page's title is the site's own, and stands as it is written.
 */
useHead(() => {
  const read = page.value;
  if (!read) return {};
  return {
    title: read.path === "/" ? read.title : `${read.title} – ${$t.site.name()}`,
    meta: read.description
      ? [{ name: "description", content: read.description }]
      : [],
  };
});
</script>

<template>
  <DrawnPage v-if="page" :page="page" />
</template>
