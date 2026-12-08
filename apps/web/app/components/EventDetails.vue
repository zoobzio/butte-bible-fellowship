<script lang="ts">
import type { ChurchEvent } from "@bbf/schema/types";

import { useNuxtApp } from "#imports";
import { useEventDetails } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventDetails" });

const { event } = defineProps<{ event: ChurchEvent }>();

const { $t } = useNuxtApp();
const { when, where, questions } = useEventDetails(() => event);
</script>

<template>
  <dl class="event-details">
    <div v-if="when.length" class="event-details-when">
      <dt>{{ $t.events.when() }}</dt>
      <dd v-for="line in when" :key="line">{{ line }}</dd>
    </div>
    <div class="event-details-where">
      <dt>{{ $t.events.where() }}</dt>
      <dd>{{ where }}</dd>
    </div>
    <div class="event-details-questions">
      <dt>{{ $t.events.questions() }}</dt>
      <dd v-for="link in questions" :key="link.href">
        <a :href="link.href">{{ link.text }}</a>
      </dd>
    </div>
  </dl>
</template>

<style>
@import "~/assets/css/components/event-details.css";
</style>
