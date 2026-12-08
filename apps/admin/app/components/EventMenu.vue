<script lang="ts">
import type { EventRecord } from "@bbf/schema/types";

import { Menu } from "#components";
import { defineMenu, useNuxtApp } from "#imports";
import { useEventRemoval } from "~/composables/events/removal";
</script>

<script setup lang="ts">
defineOptions({ name: "EventMenu" });

const { record } = defineProps<{ record: EventRecord }>();

const { $t } = useNuxtApp();

const { removing, error, destroy } = useEventRemoval(record);

/* What can be done to the event, from its page's header. */
const menu = defineMenu(() => ({
  label: $t.admin.editor.actions(),
  groups: [
    {
      key: "event",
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
