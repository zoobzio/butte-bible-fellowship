<script lang="ts">
import type { Sermon } from "@bbf/schema/types";

import { Icon, NuxtLink, Timeline } from "#components";
import type { UseTimeline } from "#imports";

import { useLocale, useNuxtApp } from "#imports";
import { thumbnail, toPreached, watch } from "#layers/bbf/shared/utils/sermons";

/** What a sermon's row draws of it, whichever list holds it. */
type Listed = Pick<Sermon, "title" | "speaker" | "image" | "video" | "date">;
</script>

<script setup lang="ts" generic="T extends object">
defineOptions({ name: "SermonTimeline" });

/*
 * The sermons as a timeline: Foundation's, which whoever draws this hands
 * its service, with a sermon's row drawn here. `to` is where a sermon's
 * title leads, for an app that has a page of each.
 */
const { service, to = undefined } = defineProps<{
  service: ReturnType<UseTimeline<T>>;
  to?: (sermon: T) => string;
}>();

const { $t } = useNuxtApp();
const { locale } = useLocale();

/** A record of the timeline as the sermon it is. */
const listed = (record: unknown) => record as Listed;
</script>

<template>
  <Timeline :service="service">
    <!--
      A sermon's row: its picture, which leads to its recording, then its
      title over who preached it and when.
    -->
    <template #record="{ item }">
      <article class="f-article f-data-timeline-record" :data-key="item.key">
        <!--
          The picture is a frame of the recording, and the way to it. A
          sermon with no recording keeps the frame's place, so the titles
          stay in line.
        -->
        <a
          v-if="listed(item.record).video"
          :href="watch(listed(item.record).video!)"
          class="f-anchor sermon-thumbnail"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="$t.sermons.watch({ title: listed(item.record).title })"
        >
          <img
            v-if="thumbnail(listed(item.record))"
            :src="thumbnail(listed(item.record))"
            alt=""
            width="320"
            height="180"
            loading="lazy"
            decoding="async"
          />
          <Icon name="play" class="sermon-thumbnail-play" aria-hidden="true" />
        </a>
        <span v-else class="sermon-thumbnail">
          <img
            v-if="thumbnail(listed(item.record))"
            :src="thumbnail(listed(item.record))"
            alt=""
            width="320"
            height="180"
            loading="lazy"
            decoding="async"
          />
        </span>
        <NuxtLink
          v-if="to"
          :to="to(item.record)"
          class="f-anchor f-data-timeline-record-label"
        >
          {{ listed(item.record).title }}
        </NuxtLink>
        <span v-else class="f-span f-data-timeline-record-label">
          {{ listed(item.record).title }}
        </span>
        <!-- A sermon is of a day and no time of it: the day it was preached. -->
        <p class="f-p f-data-timeline-record-time sermon-meta">
          <span v-if="listed(item.record).speaker" class="sermon-speaker">
            {{ listed(item.record).speaker }}
          </span>
          <time class="f-time" :datetime="listed(item.record).date">
            {{ toPreached(listed(item.record).date, locale) }}
          </time>
        </p>
      </article>
    </template>
  </Timeline>
</template>

<style src="@bbf/assets/css/search.css"></style>
<style src="@bbf/assets/css/timeline.css"></style>

<style>
@import "#layers/bbf/app/assets/css/components/sermon-timeline.css";
</style>
