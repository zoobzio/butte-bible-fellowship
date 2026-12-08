<script lang="ts">
import type { SermonDetail } from "@bbf/schema/types";

import { definePageMeta, useId, useNuxtApp } from "#imports";

import SermonDetails from "~/components/SermonDetails.vue";
import { PLAYER_ALLOW, embed } from "~/constants/sermons";
</script>

<script setup lang="ts">
definePageMeta({ middleware: "auth", auth: { scopes: ["sermons:read"] } });

/* The sermon, fetched by the page around this one, which names it. */
const { record } = defineProps<{ record: SermonDetail }>();

const { $t } = useNuxtApp();

const recording = useId();
const written = useId();
</script>

<template>
  <div class="sermon-page">
    <div class="sermon-page-side">
      <SermonDetails :record="record" />
    </div>
    <div class="sermon-page-main">
      <!--
        The recording plays here, in YouTube's own player. A sermon with
        none keeps the frame, which says so.
      -->
      <section class="sermon-recording" :aria-labelledby="recording">
        <h2 :id="recording" class="sermon-page-title">
          {{ $t.admin.sermon.recording() }}
        </h2>
        <div class="sermon-recording-frame">
          <iframe
            v-if="record.video"
            :src="embed(record.video)"
            :title="record.title"
            :allow="PLAYER_ALLOW"
            allowfullscreen
          />
          <p v-else>{{ $t.admin.sermon.unrecorded() }}</p>
        </div>
      </section>
      <!-- What is written about it, as it was written: read here, not changed. -->
      <section class="sermon-body" :aria-labelledby="written">
        <h2 :id="written" class="sermon-page-title">
          {{ $t.admin.sermon.body() }}
        </h2>
        <p v-if="record.body" class="sermon-body-text">{{ record.body }}</p>
        <p v-else class="sermon-body-empty">
          {{ $t.admin.sermon.bodyEmpty() }}
        </p>
      </section>
    </div>
  </div>
</template>

<style>
@import "~/assets/css/pages/sermons/[id]/details.css";
</style>
