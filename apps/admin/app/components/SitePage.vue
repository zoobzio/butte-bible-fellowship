<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import type { BodyAddress } from "~/types/content";
import type { Metadata } from "~/types/editor";

import { ref } from "#imports";

import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";
import ContentBody from "~/components/ContentBody.vue";
import SaveBar from "~/components/SaveBar.vue";
import SiteEditor from "~/components/SiteEditor.vue";
import { useDrafts } from "~/composables/drafts";
</script>

<script setup lang="ts" generic="T">
defineOptions({ name: "SitePage" });

/*
 * One of the site's own pages, About Us or the connect page, as the content tab of its page in the admin edits it: the form of
 * its metadata, which the tab builds, the page itself for what is written
 * on it, and where that is written.
 */
const { editor, record, address } = defineProps<{
  editor: Metadata<T>;
  record: Pick<ContentRecord, "body">;
  address: BodyAddress;
}>();

/*
 * The page is saved and reset as a whole, from one bar at the foot of the
 * screen: each panel hands in its own part of it.
 */
const { dirty, open, saving, errors, save, reset } = useDrafts();

/*
 * The page's table of contents, as the site lists it, which the writing
 * tells as it is written: under the metadata, to move about the page by.
 */
const contents = ref<OutlineEntry[]>([]);
</script>

<template>
  <div class="record-page">
    <div class="record-page-side">
      <SiteEditor :editor="editor" />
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
