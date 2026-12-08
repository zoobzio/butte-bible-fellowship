<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";

import { Menu } from "#components";
import { defineMenu, useNuxtApp } from "#imports";
import { useContentRemoval } from "~/composables/content/removal";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentMenu" });

/* The document, and the path of the folder it is filed in. */
const { record, folder } = defineProps<{
  record: ContentRecord;
  folder: string[];
}>();

const { $t } = useNuxtApp();

const { removing, error, destroy } = useContentRemoval(record, folder);

/* What can be done to the page, from its own page's header. */
const menu = defineMenu(() => ({
  label: $t.admin.editor.actions(),
  groups: [
    {
      key: "content",
      items: [
        {
          key: "delete",
          label: removing.value
            ? $t.admin.editor.deleting()
            : $t.admin.editor.delete(),
          icon: "remove" as const,
          disabled: removing.value,
        },
      ],
    },
  ],
  align: "end" as const,
  onSelect: (item: { key: string }) => {
    if (item.key === "delete") destroy();
  },
}));
</script>

<template>
  <div class="record-menu">
    <Menu v-bind="menu" />
    <p v-if="error" class="record-menu-error" role="alert">{{ error }}</p>
  </div>
</template>

<style src="~/assets/css/patterns/record-menu.css"></style>
