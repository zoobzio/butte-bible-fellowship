<script lang="ts">
import type { ChurchEvent } from "@bbf/schema/types";

import { NuxtLink } from "#components";
import { useNuxtApp } from "#imports";
import { useEventListing } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventList" });

const { events } = defineProps<{ events: ChurchEvent[] }>();

const { $t } = useNuxtApp();
const listed = useEventListing(() => events);
</script>

<template>
  <div class="event-list">
    <ol v-if="listed.length">
      <li v-for="(event, index) in listed" :key="index">
        <h3>
          <NuxtLink :to="event.to">{{ event.title }}</NuxtLink>
        </h3>
        <p v-if="event.time" class="event-list-time">{{ event.time }}</p>
      </li>
    </ol>
    <p v-else class="event-list-none">{{ $t.events.none() }}</p>
  </div>
</template>

<style>
@import "~/assets/css/components/event-list.css";
</style>
