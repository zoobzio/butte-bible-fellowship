<script lang="ts">
import type { Service } from "@zoobzio/pages";

import { Form } from "#components";
import { useNuxtApp } from "#imports";
import { usePageEditor } from "~/composables/pages/editor";
</script>

<script setup lang="ts">
defineOptions({ name: "PageEditor" });

/* The pages a new one is made among: its parent is picked from their tree. */
const { pages } = defineProps<{ pages: Service }>();

const { $t } = useNuxtApp();

const { form, error } = usePageEditor(pages);

/* The browser's own checks stay off: the schema's are the ones shown. */
const pt = { form: { novalidate: true } };
</script>

<template>
  <div class="record-form">
    <Form :service="form" :pt="pt">
      <template #footer="{ settings }">
        <p v-if="error" class="record-form-error" role="alert">
          {{ error }}
        </p>
        <button class="record-form-save" v-bind="settings.submit">
          {{
            form.submitting ? $t.admin.editor.saving() : $t.admin.editor.save()
          }}
        </button>
      </template>
    </Form>
  </div>
</template>

<style src="@bbf/assets/css/form.css"></style>
<style src="~/assets/css/patterns/record-form.css"></style>
