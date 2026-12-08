<script lang="ts">
import { BlockEditor, Icon } from "#components";
import { definePageMeta, useNuxtApp } from "#imports";

import SaveBar from "~/components/SaveBar.vue";
import { usePageBuilder, useSitePages } from "~/composables/pages/builder";
</script>

<script setup lang="ts">
definePageMeta({
  middleware: "auth",
  auth: { scopes: ["pages:read", "pages:write"] },
});

const { $t } = useNuxtApp();

/*
 * The page as it is built: for each part of it, its blocks on cards down
 * the side, which stays in view, and the page beside them as the site
 * draws it. The page around the tab opened it.
 */
const builder = usePageBuilder(useSitePages());
const { regions, unread, dirty, saving, conflict, errors } = builder;

/*
 * The buttons of the list draw an icon each, and say what they do to a
 * screen reader and under the pointer: a block's by the block's name.
 */
const named = (label: string) => ({ "aria-label": label, title: label });
const pt = {
  add: named($t.admin.blocks.add()),
  edit: (card: { label: string }) =>
    named($t.admin.blocks.edit({ block: card.label })),
  remove: (card: { label: string }) =>
    named($t.admin.blocks.remove({ block: card.label })),
};
</script>

<template>
  <div class="page-builder">
    <p v-if="unread" class="page-builder-notice" role="alert">
      {{ $t.admin.pages.unread() }}
    </p>
    <div
      v-if="conflict"
      class="page-builder-notice page-builder-conflict"
      role="alert"
    >
      <p>{{ $t.admin.pages.stale() }}</p>
      <button
        type="button"
        class="page-builder-overwrite"
        :disabled="saving"
        @click="builder.overwrite()"
      >
        {{ $t.admin.pages.overwrite() }}
      </button>
      <button
        type="button"
        class="page-builder-refresh"
        :disabled="saving"
        @click="builder.refresh()"
      >
        {{ $t.admin.pages.refresh() }}
      </button>
    </div>
    <section
      v-for="region in regions"
      :key="region.name"
      class="page-builder-region"
      :data-region="region.name"
    >
      <BlockEditor :service="region.service" :pt="pt">
        <template #header="{ settings }">
          <div class="page-builder-heading">
            <h2 class="page-builder-title">{{ $t.admin.blocks.list() }}</h2>
            <button class="f-button f-block-editor-add" v-bind="settings.add">
              <Icon name="add" aria-hidden="true" />
            </button>
          </div>
        </template>
        <template #handle>
          <Icon name="drag" aria-hidden="true" />
        </template>
        <template #editLabel>
          <Icon name="pencil" aria-hidden="true" />
        </template>
        <template #removeLabel>
          <Icon name="trash" aria-hidden="true" />
        </template>
      </BlockEditor>
    </section>
    <SaveBar
      :dirty="dirty"
      :open="dirty"
      :saving="saving"
      :errors="errors"
      @save="builder.save()"
      @reset="builder.revert()"
    />
  </div>
</template>

<style>
.page-builder {
  display: grid;
  gap: var(--space-5);
  padding-bottom: var(--space-7);
}

.page-builder-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
}

.page-builder-conflict p {
  flex: 1;
  margin: 0;
}

/* The list of the blocks down the side, the page beside it. */
.page-builder-region .f-block-editor {
  display: grid;
  grid-template-columns: minmax(16rem, 20rem) minmax(0, 1fr);
  gap: var(--space-5);
  align-items: start;
}

/*
 * The list stays in view as the page beside it is read: under the app's
 * header, and clear of the bar at the foot. A list longer than the
 * window scrolls on its own.
 */
.page-builder-region .f-block-editor-panel {
  position: sticky;
  top: calc(var(--header-height) + var(--space-4));
  display: grid;
  gap: var(--space-3);
  max-height: calc(
    100vh - var(--header-height) - var(--action-bar-height) - var(--space-6)
  );
  overflow-y: auto;
}

.page-builder-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.page-builder-title {
  margin: 0;
  color: var(--on-surface-muted);
  font: var(--type-label);
  letter-spacing: var(--type-label-letter-spacing);
  text-transform: uppercase;
}

.page-builder-region .f-block-editor-cards {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* A block of the page: a card, with its grip, its name and its buttons. */
.page-builder-region .f-block-editor-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
  background: var(--surface);
  box-shadow: var(--elevation-low);
}

.page-builder-region .f-block-editor-card[data-status="failed"] {
  border-color: var(--error);
}

.page-builder-region .f-block-editor-dragging {
  opacity: 0.5;
}

.page-builder-region .f-block-editor-drop-before {
  box-shadow: 0 -2px 0 var(--primary);
}

.page-builder-region .f-block-editor-drop-after {
  box-shadow: 0 2px 0 var(--primary);
}

.page-builder-region .f-block-editor-handle {
  display: inline-grid;
  place-items: center;
  color: var(--on-surface-muted);
  cursor: grab;
}

.page-builder-region .f-block-editor-label {
  overflow: hidden;
  font-weight: var(--weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The buttons of the list: an icon each, round. */
.page-builder-region
  :is(.f-block-editor-add, .f-block-editor-edit, .f-block-editor-remove) {
  display: inline-grid;
  place-items: center;
  width: var(--space-6);
  height: var(--space-6);
  padding: 0;
  border: 1px var(--stroke-solid) transparent;
  border-radius: var(--shape-full);
  background: none;
  color: var(--on-surface-muted);
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    color var(--transition-base);
}

.page-builder-region
  :is(.f-block-editor-edit, .f-block-editor-remove):hover:not(:disabled) {
  background: var(--surface-container);
  color: var(--on-surface);
}

.page-builder-region .f-block-editor-remove:hover:not(:disabled) {
  color: var(--error);
}

.page-builder-region .f-block-editor-add {
  background: var(--primary);
  color: var(--on-primary);
}

.page-builder-region .f-block-editor-empty {
  margin: 0;
  padding: var(--space-4);
  border: 1px dashed var(--rule);
  border-radius: var(--shape-sm);
  color: var(--on-surface-muted);
  text-align: center;
}

/* The page as the site draws it, framed. */
.page-builder-region .f-block-editor-preview {
  min-width: 0;
  overflow: hidden;
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
  background: var(--surface);
}

@media (max-width: 60rem) {
  .page-builder-region .f-block-editor {
    grid-template-columns: minmax(0, 1fr);
  }

  .page-builder-region .f-block-editor-panel {
    position: static;
    max-height: none;
  }
}

/*
 * The dialogs of the list portal to body, out of the page: the blocks on
 * offer, and the form of a block. Both are styled here by the dialog
 * they stand in, wider than one that only asks a question.
 */
.f-dialog-content:has(.f-data-form, .f-block-editor-offers) {
  width: min(40rem, calc(100vw - var(--space-4) * 2));
}

/* The blocks on offer: a card each, its name over what it is. */
.f-block-editor-offers {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.f-block-editor-offer {
  display: grid;
  gap: var(--space-1);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
  background: var(--surface);
  color: var(--on-surface);
  font: var(--type-body);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--transition-fast);
}

.f-block-editor-offer:hover,
.f-block-editor-offer:focus-visible {
  border-color: var(--primary);
}

.f-block-editor-offer-label {
  color: var(--on-surface-high-contrast);
  font-weight: var(--weight-medium);
}

.f-block-editor-offer-description {
  color: var(--on-surface-muted);
  font-size: var(--label-size);
}

/* The form of a block: one column, as the admin's other forms are. */
.f-dialog-content .f-data-form {
  display: grid;
  gap: var(--space-5);
  min-width: 0;
}

.f-dialog-content .f-data-form-toolbar {
  display: none;
}

.f-dialog-content .f-data-form-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* What is written of the block, then how it is drawn: a group each. */
.f-dialog-content .f-data-form-group {
  display: grid;
  gap: var(--space-3);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.f-dialog-content .f-data-form-group + .f-data-form-group {
  padding-top: var(--space-4);
  border-top: 1px var(--stroke-solid) var(--rule);
}

.f-dialog-content .f-data-form-group-legend {
  padding: 0;
  color: var(--on-surface-high-contrast);
  font: var(--type-label);
  font-weight: var(--weight-medium);
  letter-spacing: var(--type-label-letter-spacing);
}

.f-dialog-content .f-data-form-field {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.f-dialog-content .f-data-form-field-label {
  color: var(--on-surface-muted);
  font: var(--type-label);
  font-variant-caps: all-small-caps;
  letter-spacing: calc(var(--type-label-letter-spacing) * 2);
}

.f-dialog-content
  .f-data-form-field:has(:required, [aria-required="true"])
  .f-data-form-field-label::after {
  content: " *";
  color: var(--error);
}

.f-dialog-content
  :is(.f-data-form-input, .f-data-form-textarea, .f-select-trigger) {
  box-sizing: border-box;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
  background: var(--surface);
  color: var(--on-surface-high-contrast);
  font: var(--type-body);
  transition: border-color var(--transition-fast);
}

.f-dialog-content
  :is(
    .f-data-form-input,
    .f-data-form-textarea,
    .f-select-trigger
  ):focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 1px;
  border-color: var(--primary);
}

.f-dialog-content
  :is(.f-data-form-input, .f-data-form-textarea)[aria-invalid="true"] {
  border-color: var(--error);
}

.f-dialog-content .f-data-form-textarea {
  display: block;
  resize: vertical;
}

.f-dialog-content .f-select-trigger {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  text-align: left;
  cursor: pointer;
}

.f-dialog-content .f-select-trigger > .f-span {
  flex: 1;
  min-height: 1lh;
}

.f-dialog-content .f-select-trigger > svg {
  flex: none;
  color: var(--on-surface-muted);
}

.f-dialog-content :is(.f-data-form-field-hint, .f-data-form-field-error) {
  font-size: var(--label-size);
}

.f-dialog-content .f-data-form-field-hint {
  color: var(--on-surface-muted);
}

.f-dialog-content :is(.f-data-form-field-error, .f-block-editor-error) {
  color: var(--error);
}

/*
 * Rich text in a block: the editor in a box of its own, its tools along
 * the top, and the writing under them, as tall as a few lines at least.
 */
.f-dialog-content .f-data-editor {
  display: grid;
  border: 1px var(--stroke-solid) var(--rule);
  border-radius: var(--shape-sm);
  background: var(--surface);
  overflow: hidden;
}

.f-dialog-content .f-data-editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2);
  border-bottom: 1px var(--stroke-solid) var(--rule);
}

.f-dialog-content :is(.f-data-editor-block, .f-data-editor-tool) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-2);
  border: 1px var(--stroke-solid) transparent;
  border-radius: var(--shape-sm);
  background: none;
  color: var(--on-surface);
  font: var(--type-label);
  cursor: pointer;
}

.f-dialog-content .f-data-editor-toolbar svg {
  flex: none;
  width: var(--space-4);
  height: var(--space-4);
}

.f-dialog-content .f-data-editor-block {
  justify-content: space-between;
  min-width: 8rem;
  padding-inline: var(--space-3);
  border-color: var(--rule);
}

.f-dialog-content .f-data-editor-separator {
  align-self: stretch;
  width: 1px;
  margin-inline: var(--space-1);
  background: var(--rule);
}

.f-dialog-content .f-data-editor-tool[aria-pressed="true"] {
  border-color: var(--primary);
  background: var(--primary-container);
  color: var(--on-primary-container);
}

.f-dialog-content :is(.f-data-editor-block, .f-data-editor-tool):disabled {
  opacity: 0.6;
  cursor: default;
}

.f-dialog-content .f-data-editor-content {
  min-height: 12rem;
  max-height: 40vh;
  padding: var(--space-3) var(--space-4);
  overflow-y: auto;
}

.f-dialog-content .f-data-editor-content :focus-visible {
  outline: none;
}

/* The foot of the form: cancel, then save, at its end. */
.f-dialog-content .f-data-form-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}

.f-dialog-content :is(.f-block-editor-cancel, .f-block-editor-save) {
  padding: var(--space-3) var(--space-5);
  border: 1px var(--stroke-solid) transparent;
  border-radius: var(--shape-full);
  font: var(--type-label);
  font-weight: var(--weight-medium);
  letter-spacing: var(--type-label-letter-spacing);
  cursor: pointer;
}

.f-dialog-content .f-block-editor-cancel {
  border-color: var(--rule);
  background: transparent;
  color: var(--on-surface);
}

.f-dialog-content .f-block-editor-save {
  background: var(--primary);
  color: var(--on-primary);
  box-shadow: var(--elevation-low);
}

.f-dialog-content .f-block-editor-save:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>
