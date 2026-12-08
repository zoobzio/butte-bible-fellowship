<script lang="ts">
import type { PersonRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import { definePageMeta, ref } from "#imports";

import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";
import SaveBar from "~/components/SaveBar.vue";
import PersonBio from "~/components/PersonBio.vue";
import PersonEditor from "~/components/PersonEditor.vue";
import { useDrafts } from "~/composables/drafts";
</script>

<script setup lang="ts">
definePageMeta({ middleware: "auth", auth: { scopes: ["people:read"] } });

/*
 * The person, fetched by the page around this one, which names them, and
 * is told when their details are saved, to name them afresh.
 */
const { record } = defineProps<{ record: PersonRecord }>();

const emit = defineEmits<{ saved: [record: PersonRecord] }>();

/*
 * The record is saved and reset as a whole, from one bar at the foot of
 * the screen: each panel hands in its own part of it.
 */
const { dirty, open, saving, errors, save, reset } = useDrafts();

/*
 * The bio's table of contents, which the bio tells as it is written:
 * under the person's details, to move about it by.
 */
const contents = ref<OutlineEntry[]>([]);
</script>

<template>
  <div class="record-page">
    <div class="record-page-side">
      <PersonEditor :record="record" @saved="emit('saved', $event)" />
      <TableOfContents :entries="contents" />
    </div>
    <PersonBio :record="record" @outline="contents = $event" />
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
