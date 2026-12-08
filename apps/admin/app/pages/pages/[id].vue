<script lang="ts">
import { NuxtPage } from "#components";
import {
  computed,
  createError,
  definePageMeta,
  useHead,
  useNuxtApp,
  useRoute,
} from "#imports";

import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import {
  usePagePublishing,
  usePageRequest,
  useSitePages,
} from "~/composables/pages/builder";
import { BACK } from "~/composables/site/routes";
</script>

<script setup lang="ts">
definePageMeta({
  middleware: "auth",
  auth: { scopes: ["pages:read", "pages:write"] },
});

const { $t } = useNuxtApp();

/*
 * A page of the site's tree in the admin, by its id: its header and its
 * tabs, over the tab being read. Every visit reads the page again, and
 * the tabs under it work on the one that is open.
 */
const pages = useSitePages();
const id = String(useRoute().params.id);
const { data: found } = await usePageRequest(pages, id);

if (!found.value) {
  throw createError({
    statusCode: 404,
    message: $t.admin.pages.notFound(),
  });
}

const { page, published, busy, error, toggle } = usePagePublishing(pages);

useHead(() => ({ title: page.value?.title }));

/* The way back to the pages, and the page's own pages, each a tab. */
const back = computed(() => ({
  label: $t.admin.pages.title(),
  to: BACK,
  icon: "chevron-left" as const,
}));
const tabs = computed(() => [
  { label: $t.admin.pages.page(), to: `${BACK}/${id}/page` },
]);
</script>

<template>
  <template v-if="page">
    <PageHeader
      :title="page.title"
      :description="page.path"
      :back="back"
      :tabs="tabs"
    >
      <template #actions>
        <span class="page-status" :data-status="page.status">
          {{ published ? $t.admin.pages.published() : $t.admin.pages.draft() }}
        </span>
        <button
          type="button"
          class="page-header-action page-publish"
          :disabled="busy"
          @click="toggle()"
        >
          {{
            published ? $t.admin.pages.unpublish() : $t.admin.pages.publish()
          }}
        </button>
      </template>
    </PageHeader>
    <p v-if="error" class="page-error" role="alert">{{ error }}</p>
    <NuxtPage />
  </template>
</template>

<style>
@import "~/assets/css/pages/pages/[id].css";
</style>
