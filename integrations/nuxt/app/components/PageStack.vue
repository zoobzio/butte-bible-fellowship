<script lang="ts">
import type { Block } from "@zoobzio/blocks";
</script>

<script setup lang="ts">
defineOptions({ name: "PageStack" });

/*
 * The layout of a stack: the blocks of its one part, `main`, one under
 * another. The page hands it the settings of the kind, which a stack has
 * none of, and the lists of its parts, and it places a part by its slot.
 */
defineProps<{
  config: Record<string, never>;
  regions: Record<"main", Block[]>;
}>();

defineSlots<{ main: () => unknown }>();
</script>

<template>
  <div class="page-stack">
    <slot name="main" />
  </div>
</template>
