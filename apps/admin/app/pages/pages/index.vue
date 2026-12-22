<script lang="ts">
import { Dialog, Explorer, Icon, Views } from "#components";
import type { PageEntry } from "@bbf/schema/types";

import { definePageMeta, navigateTo, ref, useHead, useNuxtApp } from "#imports";

import PageEditor from "~/components/PageEditor.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import { useSitePages } from "~/composables/pages/builder";
import { usePageTreeRequest } from "~/composables/pages/editor";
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
 * The pages of the site, as a tree: the home page and the pages under it
 * at its top, and a folder for each that holds others, opened in place, searched, filtered
 * and sorted as the admin's other lists are. Every visit asks for it.
 */
const explorer = usePagesExplorer();

/*
 * The saved views sit over the tree: its arrangement under a name, the
 * admin's own first and then whoever is signed in's, each a tab.
 */
const views = usePageViews(explorer);

/* A page's row opens its editor. A folder's opens the folder, in place. */
const open = (node: { kind: "folder" } | { kind: "file"; row: PageEntry }) => {
  if (node.kind === "file") navigateTo(`/pages/${node.row.id}`);
};

/*
 * A new page is written in a dialog over the tree. Its form is drawn only
 * while it is open, so each opening starts blank; once saved, the form
 * itself leads on to the page's own page. The page it is made under is
 * picked from the tree of the pages service, read on every visit.
 */
const pages = useSitePages();
const adding = ref(false);

await useViewsRequest(views);
await usePagesRequest(explorer);
await usePageTreeRequest(pages);
</script>

<template>
  <PageHeader
    :title="$t.admin.pages.title()"
    :description="$t.admin.pages.description()"
    :action="$t.admin.pages.new()"
    @action="adding = true"
  />
  <Views :service="views" />
  <section class="site-tree" :aria-label="$t.admin.pages.tree()">
    <Explorer :service="explorer" @select="open" />
  </section>
  <Dialog
    v-model:open="adding"
    :title="$t.admin.pages.new()"
    :description="$t.admin.pages.newDescription()"
  >
    <button
      type="button"
      class="pages-new-close"
      :aria-label="$t.admin.editor.cancel()"
      @click="adding = false"
    >
      <Icon name="x" aria-hidden="true" />
    </button>
    <PageEditor :pages="pages" />
  </Dialog>
</template>

<style src="@bbf/assets/css/search.css"></style>
<style src="@bbf/assets/css/explorer.css"></style>
<style src="@bbf/assets/css/views.css"></style>

<style>
@import "~/assets/css/pages/pages/index.css";
</style>
