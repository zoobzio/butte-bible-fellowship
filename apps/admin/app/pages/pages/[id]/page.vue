<script lang="ts">
import { BlockEditor, Icon } from "#components";
import { definePageMeta, useNuxtApp } from "#imports";

import SaveBar from "~/components/SaveBar.vue";
import { SITE_RENDERERS } from "#layers/bbf/app/composables/blocks";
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
      <BlockEditor
        :service="region.service"
        :renderers="SITE_RENDERERS"
        :pt="pt"
      >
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

<style src="@bbf/assets/css/form.css"></style>

<style>
@import "~/assets/css/pages/pages/[id]/page.css";
</style>
