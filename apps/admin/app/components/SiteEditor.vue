<script lang="ts">
import type { Metadata } from "~/types/editor";

import { Form } from "#components";
import { useId, useNuxtApp } from "#imports";
import { useDraft } from "~/composables/drafts";
</script>

<script setup lang="ts" generic="T">
defineOptions({ name: "SiteEditor" });

/*
 * The form of the metadata of one of the site's own pages, About Us or
 * the connect page, as the composable of that page builds it:
 * the fields differ from page to page, the panel does not.
 */
const { editor } = defineProps<{ editor: Metadata<T> }>();

const { $t } = useNuxtApp();

/*
 * The page is saved as a whole, from the bar at its foot: the form hands
 * itself in and keeps no button of its own.
 */
const { form, error, dirty, saving, save, reset } = editor;
useDraft({ dirty, open: dirty, saving, error, save, reset });

const title = useId();

/*
 * The browser's own checks stay off: the schema's are the ones shown. The
 * form is named by the heading over it.
 */
const pt = { form: { novalidate: true, "aria-labelledby": title } };
</script>

<template>
  <div class="record-form">
    <h2 :id="title" class="record-form-title">
      {{ $t.admin.page.metadata() }}
    </h2>
    <Form :service="form" :pt="pt">
      <template #footer>
        <!-- An empty slot would draw the form's own buttons in its place. -->
        <span hidden />
      </template>
    </Form>
  </div>
</template>

<style src="@bbf/assets/css/form.css"></style>
<style src="~/assets/css/patterns/record-form.css"></style>
