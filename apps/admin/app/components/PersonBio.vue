<script lang="ts">
import type { PersonRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import { Editor } from "#components";
import { computed, useId, useNuxtApp, useTemplateRef } from "#imports";
import { useDraft } from "~/composables/drafts";
import { useEditorOutline } from "~/composables/outline";
import { usePersonBio } from "~/composables/people/bio";
</script>

<script setup lang="ts">
defineOptions({ name: "PersonBio" });

const { record } = defineProps<{ record: PersonRecord }>();

/*
 * The bio's table of contents, as it is written now: told once its
 * headings can be linked to, and again whenever it changes, for the page
 * around this to list beside the writing.
 */
const emit = defineEmits<{ outline: [entries: OutlineEntry[]] }>();

const { $t } = useNuxtApp();

const { editor, view, editing, outline, dirty, saving, error, save, cancel } =
  usePersonBio(record);

/*
 * The page saves the record as a whole, from its bar: the bio hands
 * itself in, with something to put back for as long as it is being edited.
 */
const open = computed(() => editing.value || dirty.value);
useDraft({ dirty, open, saving, error, save, reset: cancel });

const title = useId();

/* The bio is named by its heading, and invites a click while it is blank. */
const pt = computed(() => ({
  content: {
    "aria-labelledby": title,
    "data-placeholder": $t.admin.person.bioEmpty(),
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
    <h2 :id="title" class="record-body-title">{{ $t.admin.person.bio() }}</h2>
    <Editor :key="view" :service="editor" :pt="pt" />
  </section>
</template>

<style src="~/assets/css/patterns/record-body.css"></style>
