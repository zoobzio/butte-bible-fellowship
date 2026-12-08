<script lang="ts">
import { useAppConfig, useNuxtApp } from "#imports";

import EventSchedule from "~/components/EventSchedule.vue";
import { useEvents, useEventsHeldOn } from "~/composables/events";
</script>

<script setup lang="ts">
defineOptions({ name: "AppInvitation" });

const { invitation } = useAppConfig();
const { $t } = useNuxtApp();

const events = await useEvents();
const sunday = useEventsHeldOn(events, "sunday");
</script>

<template>
  <aside class="site-invitation">
    <div class="site-invitation-body">
      <p class="site-invitation-words">
        <strong>{{ $t.invitation.title() }}</strong>
        {{ invitation.address }}
      </p>
      <div class="site-invitation-schedule">
        <EventSchedule :events="sunday" />
      </div>
    </div>
  </aside>
</template>

<style>
@import "~/assets/css/components/app-invitation.css";
</style>
