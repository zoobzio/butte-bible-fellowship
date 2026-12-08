<script lang="ts">
import type { Section } from "~/types/settings";

import { NuxtLink } from "#components";
import { useNuxtApp } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "SectionMenu" });

/*
 * The menu beside a page of settings: its sections, each a link to a page
 * of its own, the one being read marked. A section with changes not saved
 * says so in a small mark at its end, and so does one a save found
 * something wrong in, which is the more pressing of the two.
 */
const { label, sections } = defineProps<{
  label: string;
  sections: Section[];
}>();

const { $t } = useNuxtApp();
</script>

<template>
  <nav class="section-menu" :aria-label="label">
    <ul class="section-menu-list">
      <li v-for="section in sections" :key="section.to">
        <NuxtLink
          :to="section.to"
          class="section-menu-link"
          :aria-current="section.current ? 'page' : undefined"
        >
          <span class="section-menu-label">{{ section.label }}</span>
          <span
            v-if="section.invalid"
            class="section-menu-status"
            role="img"
            data-status="invalid"
            :title="$t.admin.editor.invalid()"
            :aria-label="$t.admin.editor.invalid()"
          />
          <span
            v-else-if="section.unsaved"
            class="section-menu-status"
            role="img"
            data-status="unsaved"
            :title="$t.admin.editor.unsaved()"
            :aria-label="$t.admin.editor.unsaved()"
          />
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>

<style>
@import "~/assets/css/components/section-menu.css";
</style>
