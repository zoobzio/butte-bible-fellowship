<script lang="ts">
import { Explorer, Views } from "#components";
import { definePageMeta, useHead, useNuxtApp } from "#imports";

import PageHeader from "~/components/PageHeader.vue";
import {
  usePagesExplorer,
  usePagesRequest,
} from "~/composables/pages/explorer";
import { usePageViews } from "~/composables/pages/views";
import { useViewsRequest } from "~/composables/views";
</script>

<script setup lang="ts">
definePageMeta({
  middleware: "auth",
  auth: { scopes: ["site:read", "pages:read"] },
});

const { $t } = useNuxtApp();

useHead(() => ({ title: $t.admin.pages.title() }));

/*
 * The pages of the site, as a tree: the home page at its top, and each
 * page that holds others opened in place onto them, searched, filtered
 * and sorted as the admin's other lists are. Every visit asks for it.
 */
const explorer = usePagesExplorer();

/*
 * The saved views sit over the tree: its arrangement under a name, the
 * admin's own first and then whoever is signed in's, each a tab.
 */
const views = usePageViews(explorer);

await useViewsRequest(views);
await usePagesRequest(explorer);
</script>

<template>
  <PageHeader
    :title="$t.admin.pages.title()"
    :description="$t.admin.pages.description()"
  />
  <Views :service="views" />
  <section class="site-tree" :aria-label="$t.admin.pages.tree()">
    <Explorer :service="explorer" />
  </section>
</template>

<style>
/* The tree of the pages, clear of the foot of the page. */
.site-tree {
  padding-bottom: var(--space-8);
}
</style>
