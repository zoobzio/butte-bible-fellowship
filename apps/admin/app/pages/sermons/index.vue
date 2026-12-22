<script lang="ts">
import { Views } from "#components";
import { definePageMeta, useHead, useNuxtApp } from "#imports";

import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SermonTimeline from "#layers/bbf/app/components/SermonTimeline.vue";
import { useSermonTasks } from "~/composables/sermons/tasks";
import { useSermonsTimeline } from "~/composables/sermons/timeline";
import { useSermonViews } from "~/composables/sermons/views";
import { useTimelineRequest } from "~/composables/timeline";
import { useViewsRequest } from "~/composables/views";
import { link } from "~/constants/sermons";
</script>

<script setup lang="ts">
definePageMeta({ middleware: "auth", auth: { scopes: ["sermons:read"] } });

const { $t } = useNuxtApp();
const timeline = useSermonsTimeline();

/*
 * The saved views sit over the timeline: its search under a name, the
 * admin's own first and then whoever is signed in's, each a tab.
 */
const views = useSermonViews(timeline);

/*
 * What the page carries out on the sermons: a sync with the church's
 * YouTube channel, from the header.
 */
const { syncing, notice, error, sync } = useSermonTasks(timeline);

useHead(() => ({ title: $t.admin.sermons.title() }));

await useViewsRequest(views);
await useTimelineRequest(timeline);
</script>

<template>
  <PageHeader
    :title="$t.admin.sermons.title()"
    :description="$t.admin.sermons.description()"
    :action="syncing ? $t.admin.sermons.syncing() : $t.admin.sermons.sync()"
    @action="sync"
  />
  <p v-if="error" class="sermons-error" role="alert">{{ error }}</p>
  <p v-else-if="notice" class="sermons-notice" role="status">{{ notice }}</p>
  <Views :service="views" />
  <!-- A sermon's row is the layer's, and its title the way to its page. -->
  <SermonTimeline :service="timeline" :to="link" />
</template>

<style src="@bbf/assets/css/views.css"></style>

<style>
@import "~/assets/css/pages/sermons/index.css";
</style>
