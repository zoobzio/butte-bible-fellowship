<script lang="ts">
import type { BlockHeaderProps } from "#layers/bbf/app/types/blocks";
</script>

<script setup lang="ts">
defineOptions({ name: "BlockHeader" });

/*
 * The header block, one of the site's own: the title a page opens with,
 * ruled off beneath, over what the page says of itself. It is the page's
 * one `h1`. The stylesheet of `@bbf/assets` dresses it, for the site and
 * for the admin's preview alike.
 */
const { title, description } = defineProps<BlockHeaderProps>();
</script>

<template>
  <header class="block block-header">
    <h1 class="block-header-title">{{ title }}</h1>
    <hr class="block-header-rule" />
    <p v-if="description" class="block-header-description">
      {{ description }}
    </p>
  </header>
</template>
