<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import type { BodyAddress } from "~/types/content";

import { computed, ref, useHead, useNuxtApp, useRoute } from "#imports";

import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";
import ContentBody from "~/components/ContentBody.vue";
import ContentEditor from "~/components/ContentEditor.vue";
import ContentMenu from "~/components/ContentMenu.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SaveBar from "~/components/SaveBar.vue";
import { useDrafts } from "~/composables/drafts";
import { browse } from "~/constants/content";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentDocument" });

/*
 * A document of the content, edited: the document as the page around this
 * read it at its address, and the path of the folder it is filed in. Its
 * own path is that folder's, and its slug.
 */
const { record: read, folder } = defineProps<{
  record: ContentRecord;
  folder: string[];
}>();

const { $t } = useNuxtApp();
const route = useRoute();

/* The document as it was last saved, which names the page afresh. */
const record = ref(read);

useHead(() => ({ title: record.value.title }));

/*
 * The way back to the folder the document is filed in, named as the trail
 * names it, and the document's own pages, each a tab: the one, at its own
 * address.
 */
const back = computed(() => ({
  label: folder.at(-1) ?? $t.admin.content.title(),
  to: browse(folder),
  icon: "chevron-left" as const,
}));
const tabs = computed(() => [
  { label: $t.admin.content.page(), to: route.path },
]);

/*
 * Where what is written on the document is written, on its own: at the
 * path it was read at. A slug changed moves the document, and this page
 * with it, to another.
 */
const address: BodyAddress = { content: [...folder, read.slug] };

/*
 * The record is saved and reset as a whole, from one bar at the foot of
 * the screen: each panel hands in its own part of it.
 */
const { dirty, open, saving, errors, save, reset } = useDrafts();

/*
 * The page's table of contents, as the site lists it, which the writing
 * tells as it is written: under the metadata, to move about the page by.
 */
const contents = ref<OutlineEntry[]>([]);
</script>

<template>
  <PageHeader
    :title="record.title"
    :description="record.description"
    :back="back"
    :tabs="tabs"
  >
    <template #actions>
      <ContentMenu :record="record" :folder="folder" />
    </template>
  </PageHeader>
  <div class="record-page">
    <div class="record-page-side">
      <ContentEditor
        :record="record"
        :folder="folder"
        @saved="record = $event"
      />
      <TableOfContents :entries="contents" />
    </div>
    <ContentBody
      :record="record"
      :address="address"
      @outline="contents = $event"
    />
    <SaveBar
      :dirty="dirty"
      :open="open"
      :saving="saving"
      :errors="errors"
      @save="save"
      @reset="reset"
    />
  </div>
</template>

<style src="~/assets/css/patterns/record-page.css"></style>
