<script lang="ts">
import type {
  BlockHeaderEdit,
  BlockHeaderProps,
} from "#layers/bbf/app/types/blocks";

import { blockLine } from "@zoobzio/vue/utils/blocks";

import { computed } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "BlockHeader" });

/*
 * The header block, one of the site's own: the title a page opens with,
 * ruled off beneath, over what the page says of itself. It is the page's
 * one `h1`. The stylesheet of `@bbf/assets` dresses it, for the site and
 * for the admin's preview alike.
 *
 * While it is edited, each text is written where it stands, and handed
 * on as `edit` once it is left. A title that was emptied is kept, and a
 * line that was is taken away; a line the block has not is its form's.
 */
const { title, description, editing } = defineProps<BlockHeaderProps>();

const emit = defineEmits<{ edit: [content: BlockHeaderEdit] }>();

const heading = computed(() =>
  editing
    ? blockLine(title, (text) => {
        if (text) emit("edit", { title: text });
      })
    : {},
);

const line = computed(() =>
  editing
    ? blockLine(description, (text) => {
        emit("edit", { description: text || undefined });
      })
    : {},
);
</script>

<template>
  <header class="block block-header" :data-editing="editing || undefined">
    <h1 class="block-header-title" v-bind="heading">{{ title }}</h1>
    <hr class="block-header-rule" />
    <p v-if="description" class="block-header-description" v-bind="line">
      {{ description }}
    </p>
  </header>
</template>
