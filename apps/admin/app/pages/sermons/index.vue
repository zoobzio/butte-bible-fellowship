<script lang="ts">
import { Icon, NuxtLink, Timeline, Views } from "#components";
import { definePageMeta, useHead, useNuxtApp } from "#imports";

import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import { useSermonDay } from "~/composables/sermons/day";
import { useSermonTasks } from "~/composables/sermons/tasks";
import { useSermonsTimeline } from "~/composables/sermons/timeline";
import { useSermonViews } from "~/composables/sermons/views";
import { useTimelineRequest } from "~/composables/timeline";
import { useViewsRequest } from "~/composables/views";
import { link, thumbnail, watch } from "~/constants/sermons";
</script>

<script setup lang="ts">
definePageMeta({ middleware: "auth", auth: { scopes: ["sermons:read"] } });

const { $t } = useNuxtApp();
const preached = useSermonDay();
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
  <Timeline :service="timeline">
    <!--
      A sermon's row, drawn here whole so that its title is the way to its
      page: its picture, its title over who preached it and when, and at
      its end whether it is on the site and its recording.
    -->
    <template #record="{ item }">
      <article class="f-article f-data-timeline-record" :data-key="item.key">
        <!--
          The picture is a frame of the recording, which names nothing the
          title beside it does not. A sermon with none keeps the frame's
          place, so the titles stay in line.
        -->
        <span class="sermons-thumbnail">
          <img
            v-if="thumbnail(item.record)"
            :src="thumbnail(item.record)"
            alt=""
            width="320"
            height="180"
            loading="lazy"
            decoding="async"
          />
          <Icon v-else name="play" aria-hidden="true" />
        </span>
        <NuxtLink
          :to="link(item.record)"
          class="f-anchor f-data-timeline-record-label"
        >
          {{ item.record.title }}
        </NuxtLink>
        <!-- A sermon is of a day and no time of it: the day it was preached. -->
        <p class="f-p f-data-timeline-record-time sermons-meta">
          <span v-if="item.record.speaker" class="sermons-speaker">
            {{ item.record.speaker }}
          </span>
          <time class="f-time" :datetime="item.record.date">
            {{ preached(item.record.date) }}
          </time>
        </p>
        <div class="sermons-actions">
          <span class="sermons-status" :data-status="item.record.status">
            {{ $t.admin.sermons[item.record.status]() }}
          </span>
          <a
            v-if="item.record.video"
            :href="watch(item.record.video)"
            class="f-anchor sermons-watch"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="$t.admin.sermons.watch({ title: item.record.title })"
          >
            <Icon name="play" aria-hidden="true" />
          </a>
        </div>
      </article>
    </template>
  </Timeline>
</template>

<style src="@bbf/assets/css/search.css"></style>
<style src="@bbf/assets/css/timeline.css"></style>
<style src="@bbf/assets/css/views.css"></style>

<style>
@import "~/assets/css/pages/sermons/index.css";
</style>
