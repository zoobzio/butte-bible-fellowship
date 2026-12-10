<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";

import { Form } from "#components";
import { useId, useNuxtApp } from "#imports";
import { useDraft } from "~/composables/drafts";
import { useContentEditor } from "~/composables/content/editor";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentEditor" });

/*
 * `folder` is the path of the folder the page is in: where a new page is
 * filed, the folder open as it is added, and where one that exists is.
 */
const { record, folder = [] } = defineProps<{
  record: ContentRecord | null;
  folder?: string[];
}>();

const emit = defineEmits<{ saved: [record: ContentRecord] }>();

const { $t } = useNuxtApp();

const { form, error, dirty, saving, save, reset } = useContentEditor(
  record,
  (saved) => emit("saved", saved),
  folder,
);

/*
 * A record that exists is saved as a whole, from the bar of the page it is
 * on, when there is one: the form hands itself in and keeps no button. A
 * new record, in its dialog, saves from the form's own. The metadata is
 * written last of the record's parts: a slug changed moves the page to
 * another path, which the rest is written at. One that is built in is
 * never saved: its form hands nothing in, and keeps no button either.
 */
const locked = record?.locked === true;

const held =
  record !== null &&
  !locked &&
  useDraft({ dirty, open: dirty, saving, error, save, reset, last: true });

const title = useId();

/*
 * The browser's own checks stay off: the schema's are the ones shown. The
 * form of a page that exists is named by the heading over it. The fields
 * of one that is built in, disabled by the form, are read-only as well.
 */
const pt = {
  form: {
    novalidate: true,
    ...(record === null ? {} : { "aria-labelledby": title }),
  },
  ...(locked
    ? {
        fields: {
          title: { input: { readonly: true } },
          slug: { input: { readonly: true } },
          description: { textarea: { readonly: true } },
        },
      }
    : {}),
};
</script>

<template>
  <div class="record-form">
    <h2 v-if="record" :id="title" class="record-form-title">
      {{ $t.admin.page.metadata() }}
    </h2>
    <Form :service="form" :pt="pt">
      <template #footer="{ settings }">
        <template v-if="!held && !locked">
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
