<script lang="ts">
import { Dialog } from "#components";
import { useNuxtApp } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "LeaveDialog" });

/*
 * The window that asks before a page is left with changes not saved: open
 * while there is a move to answer for. Closed any way but by its second
 * button, it stays on the page.
 */
const { open } = defineProps<{ open: boolean }>();

const emit = defineEmits<{ stay: []; leave: [] }>();

const { $t } = useNuxtApp();

const update = (next: boolean) => {
  if (!next) emit("stay");
};
</script>

<template>
  <Dialog
    :open="open"
    :title="$t.admin.editor.leave()"
    :description="$t.admin.editor.leaveDescription()"
    @update:open="update"
  >
    <div class="leave-dialog-actions">
      <button type="button" class="leave-dialog-stay" @click="emit('stay')">
        {{ $t.admin.editor.leaveStay() }}
      </button>
      <button type="button" class="leave-dialog-leave" @click="emit('leave')">
        {{ $t.admin.editor.leaveDiscard() }}
      </button>
    </div>
  </Dialog>
</template>

<style>
@import "~/assets/css/components/leave-dialog.css";
</style>
