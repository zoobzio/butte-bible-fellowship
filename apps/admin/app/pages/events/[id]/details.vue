<script lang="ts">
import type { EventRecord } from "@bbf/schema/types";
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import { definePageMeta, ref } from "#imports";

import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";
import EventBody from "~/components/EventBody.vue";
import EventEditor from "~/components/EventEditor.vue";
import SaveBar from "~/components/SaveBar.vue";
import { useDrafts } from "~/composables/drafts";
</script>

<script setup lang="ts">
definePageMeta({ middleware: "auth", auth: { scopes: ["events:read"] } });

/*
 * The event, fetched by the page around this one, which names it, and is
 * told when its details are saved, to name it afresh.
 */
const { record } = defineProps<{ record: EventRecord }>();

const emit = defineEmits<{ saved: [record: EventRecord] }>();

/*
 * The record is saved and reset as a whole, from one bar at the foot of
 * the screen: each panel hands in its own part of it.
 */
const { dirty, open, saving, errors, save, reset } = useDrafts();

/*
 * The table of contents of what is written about the event, which the
 * writing tells as it is written: under the details, to move about it by.
 */
const contents = ref<OutlineEntry[]>([]);
</script>

<template>
  <div class="record-page">
    <div class="record-page-side">
      <EventEditor :record="record" @saved="emit('saved', $event)" />
      <TableOfContents :entries="contents" />
    </div>
    <EventBody :record="record" @outline="contents = $event" />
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
