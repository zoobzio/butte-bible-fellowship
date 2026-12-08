<script lang="ts">
import type { ChurchEvent } from "@bbf/schema/types";

import { useNuxtApp } from "#imports";

import EventCalendar from "~/components/EventCalendar.vue";
import EventList from "~/components/EventList.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import { useSelectedDay } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventsBrowser" });

const { events = [] } = defineProps<{ events?: ChurchEvent[] }>();

const { $t } = useNuxtApp();
const { selected, held, date } = useSelectedDay(() => events);
</script>

<template>
  <div class="events">
    <PageHeader
      :title="$t.events.title()"
      :description="$t.events.description()"
    />
    <EventCalendar v-model:selected="selected" :events="events" />
    <aside class="events-day" aria-live="polite">
      <h2>
        <span>{{ $t.events.selected() }}</span>
        <time :datetime="selected">{{ date }}</time>
      </h2>
      <EventList :events="held" />
    </aside>
  </div>
</template>

<style>
@import "~/assets/css/components/events-browser.css";
</style>
