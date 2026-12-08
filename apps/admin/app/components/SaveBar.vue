<script lang="ts">
import { useNuxtApp } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "SaveBar" });

/*
 * The state of the record as a whole: `dirty` while any of it has a change
 * to save, `open` while any of it has something to put back, `saving`
 * while a save is under way, and what the last save said went wrong.
 */
const {
  dirty,
  open,
  saving,
  errors = [],
} = defineProps<{
  dirty: boolean;
  open: boolean;
  saving: boolean;
  errors?: string[];
}>();

const emit = defineEmits<{ save: []; reset: [] }>();

const { $t } = useNuxtApp();
</script>

<template>
  <div class="save-bar">
    <div class="save-bar-errors">
      <p
        v-for="error in errors"
        :key="error"
        class="save-bar-error"
        role="alert"
      >
        {{ error }}
      </p>
    </div>
    <button
      type="button"
      class="save-bar-reset"
      :disabled="saving || !open"
      @click="emit('reset')"
    >
      {{ $t.admin.editor.reset() }}
    </button>
    <button
      type="button"
      class="save-bar-save"
      :disabled="saving || !dirty"
      @click="emit('save')"
    >
      {{ saving ? $t.admin.editor.saving() : $t.admin.editor.save() }}
    </button>
  </div>
</template>

<style>
@import "~/assets/css/components/save-bar.css";
</style>
