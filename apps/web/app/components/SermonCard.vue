<script lang="ts">
import type { Sermon } from "@bbf/schema/types";

import { Icon } from "#components";
import { computed, ref, useLocale, useNuxtApp } from "#imports";

import { useSermonImage } from "~/composables/sermons";

// Values from the YouTube embed code.
const ALLOW =
  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
</script>

<script setup lang="ts">
defineOptions({ name: "SermonCard" });

const { sermon, featured = false } = defineProps<{
  sermon: Sermon;
  featured?: boolean;
}>();

const { $t } = useNuxtApp();
const { locale } = useLocale();
const image = useSermonImage();

const playing = ref(false);

const src = computed(() => {
  return `https://www.youtube-nocookie.com/embed/${sermon.video}?autoplay=1`;
});

const picture = computed(() => image(sermon));

// Format in UTC. A local time zone can shift the day.
const preached = computed(() => {
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${sermon.date}T00:00:00Z`));
});
</script>

<template>
  <article class="sermon-card" :class="{ 'sermon-card-featured': featured }">
    <div class="sermon-card-frame">
      <iframe
        v-if="playing"
        :src="src"
        :title="sermon.title"
        :allow="ALLOW"
        allowfullscreen
      />
      <button
        v-else-if="sermon.video"
        type="button"
        :aria-label="$t.sermons.play({ title: sermon.title })"
        @click="playing = true"
      >
        <img
          v-if="picture"
          :src="picture"
          alt=""
          :loading="featured ? 'eager' : 'lazy'"
        />
        <span class="sermon-card-play">
          <Icon name="play" class="icon" />
        </span>
      </button>
      <img
        v-else-if="picture"
        :src="picture"
        alt=""
        :loading="featured ? 'eager' : 'lazy'"
      />
    </div>
    <div class="sermon-card-meta">
      <p v-if="featured" class="sermon-card-label">
        {{ $t.sermons.latest() }}
      </p>
      <h2>{{ sermon.title }}</h2>
      <p v-if="sermon.speaker" class="sermon-card-speaker">
        {{ sermon.speaker }}
      </p>
      <time :datetime="sermon.date">{{ preached }}</time>
    </div>
  </article>
</template>

<style>
@import "~/assets/css/components/sermon-card.css";
</style>
