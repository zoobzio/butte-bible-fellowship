<script lang="ts">
import { Icon, Popover, SegmentedControl } from "#components";
import { definePopover, defineSegmentedControl, useNuxtApp } from "#imports";
import { useModifiers } from "#layers/bbf/app/composables/modifiers";
</script>

<script setup lang="ts">
defineOptions({ name: "ThemeSettings" });

const { $t } = useNuxtApp();
const { settings, selection, set } = useModifiers();

const popover = definePopover({ side: "bottom", align: "end" });

const controls = settings.map(({ id, name, contexts }) => {
  const options = contexts.map((context) => ({
    value: context.id,
    label: context.name,
  }));
  return {
    id,
    name,
    control: defineSegmentedControl(() => ({
      options,
      modelValue: selection.value[id],
      required: true,
      "onUpdate:modelValue": (value) => {
        set(id, value);
      },
    })),
  };
});
</script>

<template>
  <Popover v-bind="popover">
    <template #trigger>
      <button
        type="button"
        class="theme-toggle"
        :aria-label="$t.appearance.settings()"
      >
        <Icon name="sliders" class="icon" />
      </button>
    </template>
    <template #content>
      <div
        class="theme-settings"
        role="group"
        :aria-label="$t.appearance.settings()"
      >
        <div
          v-for="{ id, name, control } in controls"
          :key="id"
          class="theme-settings-setting"
        >
          <span :id="`theme-settings-${id}`" class="f-caption">{{ name }}</span>
          <SegmentedControl
            v-bind="control.value"
            :aria-labelledby="`theme-settings-${id}`"
          />
        </div>
      </div>
    </template>
  </Popover>
</template>

<style>
@import "../assets/css/components/theme-settings.css";
</style>
