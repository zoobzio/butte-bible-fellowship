<script lang="ts">
import type { FormFieldPassthrough } from "#imports";

import type { PictureLabels } from "~/types/editor";

import { Icon, ImageInput } from "#components";
import { computed } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "ImageField" });

/*
 * The control of a picture, as a form draws it among its other fields: the
 * image in a frame, with a badge that picks one and a badge that removes
 * it. `control` is what the form wires the field's control with. A picture
 * is a wide frame, with a mark for none; `round`, it is a portrait's
 * circle, and `fallback` is what stands in it for none.
 */
const {
  control,
  labels,
  fallback,
  round = false,
} = defineProps<{
  control: FormFieldPassthrough["imageInput"];
  labels: PictureLabels;
  fallback?: string;
  round?: boolean;
}>();

/*
 * The form's wiring, less the component it would draw: this one draws it.
 * What stands in for no picture is said to a reader, when there is a way
 * to say it.
 */
const settings = computed(() => {
  const { as: _, pt, ...wiring } = control;
  return {
    ...wiring,
    pt: {
      ...pt,
      placeholder: labels.none
        ? { role: "img", "aria-label": labels.none }
        : {},
    },
  };
});
</script>

<template>
  <ImageInput
    v-bind="settings"
    class="image-field"
    :data-round="round || undefined"
  >
    <template #placeholderContent>
      <span v-if="fallback" class="image-field-fallback" aria-hidden="true">
        {{ fallback }}
      </span>
      <Icon v-else name="image" aria-hidden="true" />
    </template>
    <!-- The badge is a label of the input, which is itself out of sight. -->
    <template #pick="{ src, disabled, settings: parts }">
      <label
        class="image-field-badge image-field-pick"
        :for="parts.input.id"
        :title="src ? labels.change : labels.upload"
        :data-disabled="disabled || undefined"
      >
        <Icon name="camera" class="image-field-icon" aria-hidden="true" />
      </label>
    </template>
    <template #remove="{ settings: parts }">
      <button
        class="image-field-badge image-field-remove"
        v-bind="parts.remove"
        :aria-label="labels.remove"
        :title="labels.remove"
      >
        <Icon name="remove" class="image-field-icon" aria-hidden="true" />
      </button>
    </template>
  </ImageInput>
</template>

<style>
@import "~/assets/css/components/image-field.css";
</style>
