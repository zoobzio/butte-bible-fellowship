<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import type { BodyAddress } from "~/types/content";

import { Editor } from "#components";
import { computed, useId, useNuxtApp, useTemplateRef } from "#imports";
import { useDraft } from "~/composables/drafts";
import { useEditorOutline } from "~/composables/outline";
import { useContentBody } from "~/composables/content/body";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentBody" });

/*
 * The page whose body this is, a page written in the admin or one of the
 * site's own, and where its body is written, on its own.
 */
const { record, address } = defineProps<{
  record: Pick<ContentRecord, "body">;
  address: BodyAddress;
}>();

/*
 * The page's table of contents, as it is written now: told once its
 * headings can be linked to, and again whenever it changes, for the page
 * around this to list beside the writing.
 */
const emit = defineEmits<{ outline: [entries: OutlineEntry[]] }>();

const { $t } = useNuxtApp();

const { editor, view, editing, outline, dirty, saving, error, save, cancel } =
  useContentBody(record, address);

/*
 * The page saves the record as a whole, from its bar: the body hands
 * itself in, with something to put back for as long as it is being edited.
 */
const open = computed(() => editing.value || dirty.value);
useDraft({ dirty, open, saving, error, save, reset: cancel });

const title = useId();

/* The writing is named by its heading, and invites a click while it is blank. */
const pt = computed(() => ({
  content: {
    "aria-labelledby": title,
    "data-placeholder": $t.admin.page.bodyEmpty(),
  },
}));

/* The outline is told once the headings under here can be linked to. */
useEditorOutline(
  useTemplateRef<HTMLElement>("root"),
  { editor, view, editing, outline },
  (entries) => emit("outline", entries),
);
</script>

<template>
  <section ref="root" class="record-body" :data-editing="editing || undefined">
    <h2 :id="title" class="record-body-title">{{ $t.admin.page.body() }}</h2>
    <Editor :key="view" :service="editor" :pt="pt" />
  </section>
</template>

<style src="~/assets/css/patterns/record-body.css"></style>
