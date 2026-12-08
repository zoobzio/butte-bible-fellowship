<script lang="ts">
import { computed, definePageMeta, useHead, useNuxtApp } from "#imports";

import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SermonCard from "~/components/SermonCard.vue";
import SermonGrid from "~/components/SermonGrid.vue";
import { useSermons } from "~/composables/sermons";
</script>

<script setup lang="ts">
definePageMeta({
  keepalive: true,
});

const { $t } = useNuxtApp();

useHead(() => ({ title: $t.sermons.head() }));

const { data: sermons } = await useSermons();

const latest = computed(() => sermons.value?.[0]);
const rest = computed(() => sermons.value?.slice(1) ?? []);
</script>

<template>
  <div class="sermons">
    <PageHeader
      :title="$t.sermons.title()"
      :description="$t.sermons.description()"
    >
      <template v-if="latest" #default>
        <SermonCard :sermon="latest" featured />
      </template>
    </PageHeader>
    <SermonGrid :sermons="rest" />
  </div>
</template>

<style>
@import "~/assets/css/pages/sermons.css";
</style>
