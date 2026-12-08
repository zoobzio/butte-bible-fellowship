<script lang="ts">
import type { PersonRecord } from "@bbf/schema/types";

import { Form } from "#components";
import { useNuxtApp } from "#imports";
import ImageField from "~/components/ImageField.vue";
import { useDraft } from "~/composables/drafts";
import { usePersonEditor } from "~/composables/people/editor";
</script>

<script setup lang="ts">
defineOptions({ name: "PersonEditor" });

const { record } = defineProps<{ record: PersonRecord | null }>();

const emit = defineEmits<{ saved: [record: PersonRecord] }>();

const { $t } = useNuxtApp();

const { form, picture, fallback, error, dirty, saving, save, reset } =
  usePersonEditor(record, (saved) => emit("saved", saved));

/*
 * A record that exists is saved as a whole, from the bar of the page it is
 * on, when there is one: the form hands itself in and keeps no button. A
 * new record, in its dialog, saves from the form's own.
 */
const held =
  record !== null &&
  useDraft({ dirty, open: dirty, saving, error, save, reset });

/* The browser's own checks stay off: the schema's are the ones shown. */
const pt = { form: { novalidate: true } };
</script>

<template>
  <div class="record-form">
    <Form :service="form" :pt="pt">
      <template #imageInput="{ settings }">
        <ImageField
          :control="settings.imageInput"
          :labels="picture"
          :fallback="fallback"
          round
        />
      </template>
      <template #footer="{ settings }">
        <template v-if="!held">
          <p v-if="error" class="record-form-error" role="alert">
            {{ error }}
          </p>
          <button class="record-form-save" v-bind="settings.submit">
            {{
              form.submitting
                ? $t.admin.editor.saving()
                : $t.admin.editor.save()
            }}
          </button>
        </template>
        <!-- An empty slot would draw the form's own buttons in its place. -->
        <span v-else hidden />
      </template>
    </Form>
  </div>
</template>

<style src="@bbf/assets/css/form.css"></style>
<style src="~/assets/css/patterns/record-form.css"></style>
