<script lang="ts">
import type { Component } from "vue";

import type { DrawnPage } from "@bbf/schema/types";

import { Blocks } from "#components";

import PageStack from "#layers/bbf/app/components/PageStack.vue";
import { SITE_RENDERERS } from "#layers/bbf/app/composables/blocks";
import { useDrawing, useLayout } from "~/composables/drawn";

/** The layout of each kind of page the site has, under the kind's key. */
const LAYOUTS: Record<string, Component> = { stack: PageStack };
</script>

<script setup lang="ts">
defineOptions({ name: "DrawnPage" });

/*
 * A page of the site, drawn from what the API answered: the layout of its
 * kind, handed the page's settings, with the blocks of each part in the
 * slot of the part's name. A page that cannot be read through its kind,
 * and one of a kind with no layout, draws nothing.
 */
const { page } = defineProps<{ page: DrawnPage }>();

const drawing = useDrawing(page);
const layout = useLayout(LAYOUTS, drawing);
</script>

<template>
  <component
    :is="layout"
    v-if="drawing && layout"
    :config="drawing.config"
    :regions="drawing.lists"
    :data-kind="drawing.kind"
  >
    <template
      v-for="region in drawing.regions"
      :key="region.name"
      #[region.name]
    >
      <Blocks
        :service="region.service"
        :renderers="SITE_RENDERERS"
        :data-region="region.name"
      />
    </template>
  </component>
</template>
