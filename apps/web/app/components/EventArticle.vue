<script lang="ts">
import type { PageItem } from "~/types/page";

import type { ChurchEvent } from "@bbf/schema/types";

import { useNuxtApp } from "#imports";

import EventDetails from "~/components/EventDetails.vue";
import MarkdownBody from "~/components/MarkdownBody.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import { useEventArticle } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventArticle" });

const { event, page } = defineProps<{
  event: ChurchEvent;
  page?: PageItem | null;
}>();

const { $t } = useNuxtApp();
const { description, image } = useEventArticle(
  () => event,
  () => page,
);
</script>

<template>
  <div class="event">
    <PageHeader
      :title="event.title"
      :description="description"
      :back="$t.page.back()"
    />
    <div class="event-body">
      <div class="event-media">
        <img :src="image" alt="" />
      </div>
      <article v-if="page" class="prose">
        <MarkdownBody :page="page" />
      </article>
    </div>
    <aside class="event-aside">
      <EventDetails :event="event" />
    </aside>
  </div>
</template>

<style>
@import "~/assets/css/components/event-article.css";
</style>
