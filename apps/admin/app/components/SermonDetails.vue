<script lang="ts">
import type { SermonRecord } from "@bbf/schema/types";

import { Form } from "#components";
import { useSermonForm } from "~/composables/sermons/form";
</script>

<script setup lang="ts">
defineOptions({ name: "SermonDetails" });

const { record } = defineProps<{ record: SermonRecord }>();

const { form } = useSermonForm(record);

/* The browser's own checks stay off: nothing here is submitted. */
const pt = { form: { novalidate: true } };
</script>

<template>
  <div class="record-form sermon-details">
    <Form :service="form" :pt="pt">
      <!-- An empty slot would draw the form's own buttons in its place. -->
      <template #footer>
        <span hidden />
      </template>
    </Form>
  </div>
</template>

<style src="@bbf/assets/css/form.css"></style>
<style src="~/assets/css/patterns/record-form.css"></style>

<style>
@import "~/assets/css/components/sermon-details.css";
</style>
