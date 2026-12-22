<script lang="ts">
import type { Component } from "vue";

import type { AnyContent } from "@zoobzio/pages";

import { readPage } from "@zoobzio/pages";

import { Blocks } from "#components";
import { createBlocks, useAsyncData } from "#imports";
import PageStack from "#layers/bbf/app/components/PageStack.vue";
import {
  SITE_RENDERERS,
  useSiteAdapters,
} from "#layers/bbf/app/composables/blocks";
import { SITE_KINDS } from "#layers/bbf/shared/constants/pages";

/** The layout of each kind of page the site has, under the kind's key. */
const LAYOUTS: Record<string, Component> = { stack: PageStack };
</script>

<script setup lang="ts">
defineOptions({ name: "DrawnPage" });

/*
 * A page of the site, drawn: read through its kind, in the layout of
 * that kind, with the blocks of each region in the slot of the region's
 * name. Each region's blocks are fetched as the page is built, and come
 * to the visitor with it. A page that cannot be read through its kind,
 * and one of a kind with no layout, draws nothing.
 */
const { page } = defineProps<{ page: AnyContent & { id: string } }>();

const adapters = useSiteAdapters();
const reading = readPage(SITE_KINDS, page);
const layout = reading.ok ? LAYOUTS[reading.kind.key] : undefined;

const regions = Object.entries(reading.ok ? reading.regions : {}).map(
  ([name, blocks]) => ({
    name,
    service: createBlocks(`page-${page.id}-${name}`, {
      adapters,
      initial: { blocks },
    })(),
  }),
);

await useAsyncData(`blocks:${page.id}`, async () => {
  await Promise.all(regions.map((region) => region.service.init()));
  return true;
});
</script>

<template>
  <component
    :is="layout"
    v-if="reading.ok && layout"
    :config="reading.config"
    :regions="reading.regions"
    :data-kind="reading.kind.key"
  >
    <template v-for="region in regions" :key="region.name" #[region.name]>
      <Blocks
        :service="region.service"
        :renderers="SITE_RENDERERS"
        :data-region="region.name"
      />
    </template>
  </component>
</template>
