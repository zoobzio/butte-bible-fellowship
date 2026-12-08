<script lang="ts">
import type { AppearanceForm } from "@bbf/schema/types";

import type { AppearanceEditor } from "~/types/settings";

import { SEED_PATTERN } from "@bbf/schema";
import { Form } from "#components";
import { useNuxtApp } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "AppearanceEditor" });

/*
 * The form of one section of how the site looks, as its composable builds
 * it, under the section's heading: a color for each ramp of the theme's
 * palette, or what a visitor starts with for each of the theme's modifiers.
 */
const { editor } = defineProps<{ editor: AppearanceEditor }>();

const { $t } = useNuxtApp();

/*
 * The sections are saved together, from the bar at the foot of their page:
 * the form keeps no button of its own.
 */
const { form, title, hint, colors } = editor;

type Key = keyof AppearanceForm;

/* What a color field holds, as it is typed. */
const typed = (key: Key): string => String(form.payload[key] ?? "").trim();

/*
 * The color a field holds, to show beside it: none until what is typed is
 * a color.
 */
const shown = (key: Key): string | undefined =>
  SEED_PATTERN.test(typed(key)) ? typed(key) : undefined;

const picked = (key: Key, hex: string): boolean =>
  typed(key).toLowerCase() === hex;

const pick = (key: Key, hex: string) => {
  form.set(key, hex as never);
};

/* The browser's own checks stay off: the schema's are the ones shown. */
const pt = { form: { novalidate: true } };
</script>

<template>
  <div class="appearance-editor">
    <div class="appearance-editor-group">
      <h2 class="appearance-editor-title">{{ title }}</h2>
      <p class="appearance-editor-hint">{{ hint }}</p>
    </div>
    <Form :service="form" :pt="pt">
      <!-- A color: its hex code, typed, or one of the theme's own, picked. -->
      <template #input="{ field, settings }">
        <div class="appearance-editor-color">
          <span
            class="appearance-editor-shown"
            :style="{ background: shown(field.key) }"
            aria-hidden="true"
          />
          <input
            v-bind="settings.input"
            class="f-input f-data-form-input"
            spellcheck="false"
            autocapitalize="off"
            autocomplete="off"
          />
        </div>
        <div
          class="appearance-editor-colors"
          role="group"
          :aria-label="$t.admin.appearance.themeColors()"
        >
          <button
            v-for="color in colors"
            :key="color.ramp"
            type="button"
            class="appearance-editor-pick"
            :style="{ background: color.hex }"
            :title="$t.admin.appearance.pick(color)"
            :aria-label="$t.admin.appearance.pick(color)"
            :aria-pressed="picked(field.key, color.hex)"
            @click="pick(field.key, color.hex)"
          />
        </div>
      </template>
      <template #footer>
        <!-- An empty slot would draw the form's own buttons in its place. -->
        <span hidden />
      </template>
    </Form>
  </div>
</template>

<style src="@bbf/assets/css/form.css"></style>

<style>
@import "~/assets/css/components/appearance-editor.css";
</style>
