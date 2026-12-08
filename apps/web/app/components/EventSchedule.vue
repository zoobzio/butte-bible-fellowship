<script lang="ts">
import type { ChurchEvent } from "@bbf/schema/types";

import { NuxtLink } from "#components";
import { useNuxtApp } from "#imports";
import { useEventListing } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventSchedule" });

const { events } = defineProps<{ events: ChurchEvent[] }>();

const { $t } = useNuxtApp();
const listed = useEventListing(() => events);
</script>

<template>
  <ol v-if="listed.length" class="event-schedule">
    <li v-for="(event, index) in listed" :key="index">
      <NuxtLink :to="event.to">{{ event.title }}</NuxtLink>
      <span v-if="event.time" class="event-schedule-time">
        {{ event.time }}
      </span>
    </li>
  </ol>
  <p v-else class="event-schedule-none">{{ $t.events.none() }}</p>
</template>

<style>
@import "~/assets/css/components/event-schedule.css";
</style>
