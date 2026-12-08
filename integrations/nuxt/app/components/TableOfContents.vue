<script lang="ts">
import type { OutlineEntry } from "#layers/bbf/app/types/outline";

import { NuxtLink } from "#components";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useNuxtApp,
  useTemplateRef,
  watch,
} from "#imports";

import { useOutlineSpy } from "#layers/bbf/app/composables/outline";
</script>

<script setup lang="ts">
defineOptions({ name: "TableOfContents" });

const { entries } = defineProps<{ entries: OutlineEntry[] }>();

const { $t } = useNuxtApp();

const active = useOutlineSpy(() => entries);

const track$ = useTemplateRef<HTMLElement>("track");
const marker = ref<{ top: number; height: number } | null>(null);
let observer: ResizeObserver | null = null;

const place = () => {
  const items = track$.value?.querySelectorAll<HTMLElement>(
    ".toc-item[data-active]",
  );
  const first = items?.[0];
  const last = items?.[items.length - 1];
  if (!first || !last) return;
  marker.value = {
    top: first.offsetTop,
    height: last.offsetTop + last.offsetHeight - first.offsetTop,
  };
};

const markerStyle = computed(() =>
  marker.value
    ? {
        height: `${marker.value.height}px`,
        transform: `translateY(${marker.value.top}px)`,
      }
    : undefined,
);

watch(active, place, { flush: "post" });

onMounted(() => {
  place();
  if (!track$.value) return;
  observer = new ResizeObserver(place);
  observer.observe(track$.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<template>
  <nav v-if="entries.length" class="toc" :aria-label="$t.page.contents()">
    <p class="toc-title">{{ $t.page.contents() }}</p>
    <div ref="track" class="toc-track">
      <span
        class="toc-marker"
        aria-hidden="true"
        :data-active="active.length ? '' : undefined"
        :style="markerStyle"
      />
      <ol class="toc-list">
        <li
          v-for="entry in entries"
          :key="entry.id"
          class="toc-item"
          :data-depth="entry.depth"
          :data-active="active.includes(entry.id) ? '' : undefined"
        >
          <NuxtLink :to="`#${entry.id}`" class="toc-link">
            {{ entry.text }}
          </NuxtLink>
        </li>
      </ol>
    </div>
  </nav>
</template>

<style>
@import "../assets/css/components/table-of-contents.css";
</style>
