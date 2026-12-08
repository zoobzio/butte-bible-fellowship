<script lang="ts">
import type { PageLink } from "#layers/bbf/app/types/navigation";

import { Icon, NuxtLink, Tabs } from "#components";
import {
  usePageBack,
  usePageTabs,
} from "#layers/bbf/app/composables/navigation";
</script>

<script setup lang="ts">
defineOptions({ name: "PageHeader" });

/*
 * The head of a page, in either app: its title, with what the page hands
 * it around that. The way back is a link to the page it names, or, given
 * a label alone, the step back to the page that brought the reader here.
 * How any of it looks is the app's to say: the layer ships no CSS for it,
 * and each app dresses these classes in a stylesheet of its own.
 */
const { title, description, back, to, action, tabs } = defineProps<{
  title: string;
  description?: string;
  back?: PageLink | string;
  to?: string;
  action?: string;
  tabs?: PageLink[];
}>();

const emit = defineEmits<{ action: [] }>();

defineSlots<{ default?: () => unknown; actions?: () => unknown }>();

const { up, leave } = usePageBack();

const pages = usePageTabs(() => tabs);
</script>

<template>
  <header class="page-header">
    <div class="page-header-row">
      <div class="page-header-heading">
        <a
          v-if="typeof back === 'string'"
          :href="up"
          class="page-header-back"
          @click.exact.prevent="leave"
        >
          <Icon
            name="chevron-left"
            class="page-header-back-icon"
            aria-hidden="true"
          />
          {{ back }}
        </a>
        <NuxtLink v-else-if="back" :to="back.to" class="page-header-back">
          <Icon
            v-if="back.icon"
            :name="back.icon"
            class="page-header-back-icon"
            aria-hidden="true"
          />
          {{ back.label }}
        </NuxtLink>
        <h1 class="page-header-title">{{ title }}</h1>
        <hr class="page-header-rule" />
        <p v-if="description" class="page-header-description">
          {{ description }}
        </p>
      </div>
      <div v-if="action || $slots.actions" class="page-header-actions">
        <NuxtLink v-if="action && to" :to="to" class="page-header-action">
          {{ action }}
        </NuxtLink>
        <button
          v-else-if="action"
          type="button"
          class="page-header-action"
          @click="emit('action')"
        >
          {{ action }}
        </button>
        <slot name="actions" />
      </div>
    </div>
    <div v-if="tabs?.length" class="page-header-tabs">
      <Tabs v-bind="pages" />
    </div>
    <div v-if="$slots.default" class="page-header-body">
      <slot />
    </div>
  </header>
</template>
