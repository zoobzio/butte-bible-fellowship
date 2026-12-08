<script lang="ts">
import type { ChurchEvent } from "@bbf/schema/types";

import { Icon, NuxtLink } from "#components";
import { useNuxtApp } from "#imports";
import { useEventCalendar } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "EventCalendar" });

const { events, selected } = defineProps<{
  events: ChurchEvent[];
  selected: string;
}>();

const emit = defineEmits<{ "update:selected": [date: string] }>();

const { $t } = useNuxtApp();

const { period, weekdays, days, move, select, reset } = useEventCalendar(
  () => events,
  () => selected,
  (date) => emit("update:selected", date),
);
</script>

<template>
  <section class="event-calendar" :aria-label="$t.events.calendar()">
    <div class="event-calendar-bar">
      <h2 class="event-calendar-period" aria-live="polite">{{ period }}</h2>
      <div class="event-calendar-controls">
        <button
          type="button"
          class="event-calendar-button"
          :aria-label="$t.events.previousMonth()"
          @click="move(-1)"
        >
          <Icon name="chevron-left" class="icon" />
        </button>
        <button type="button" class="event-calendar-button" @click="reset">
          {{ $t.events.today() }}
        </button>
        <button
          type="button"
          class="event-calendar-button"
          :aria-label="$t.events.nextMonth()"
          @click="move(1)"
        >
          <Icon name="chevron-right" class="icon" />
        </button>
      </div>
    </div>
    <div class="event-calendar-grid">
      <ol class="event-calendar-weekdays" aria-hidden="true">
        <li v-for="weekday in weekdays" :key="weekday">{{ weekday }}</li>
      </ol>
      <ol class="event-calendar-days">
        <li
          v-for="day in days"
          :key="day.date"
          class="event-calendar-day"
          :data-outside="day.outside ? '' : undefined"
          :data-selected="day.selected ? '' : undefined"
        >
          <button
            type="button"
            class="event-calendar-date"
            :aria-label="day.label"
            :aria-pressed="day.selected"
            :aria-current="day.today ? 'date' : undefined"
            @click="select(day.date)"
          >
            <time :datetime="day.date">{{ day.number }}</time>
          </button>
          <ul v-if="day.events.length" class="event-calendar-events">
            <li v-for="(event, index) in day.events" :key="index">
              <NuxtLink :to="event.to" class="event-calendar-event">
                <span v-if="event.time" class="event-calendar-event-time">
                  {{ event.time }}
                </span>
                {{ event.title }}
              </NuxtLink>
            </li>
          </ul>
        </li>
      </ol>
    </div>
  </section>
</template>

<style>
@import "~/assets/css/components/event-calendar.css";
</style>
