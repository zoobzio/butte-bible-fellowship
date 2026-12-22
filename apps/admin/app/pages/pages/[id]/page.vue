<script lang="ts">
import type { PageLayouts } from "#imports";

import { BlockEditor, Page } from "#components";
import { definePageMeta, useNuxtApp } from "#imports";

import SaveBar from "~/components/SaveBar.vue";
import PageStack from "#layers/bbf/app/components/PageStack.vue";
import { SITE_RENDERERS } from "#layers/bbf/app/composables/blocks";
import { usePageBuilder, useSitePages } from "~/composables/pages/builder";

/** The layout of each kind of page the site has, under the kind's key. */
const LAYOUTS: PageLayouts = { stack: PageStack };

/** Each region of the page is edited where it stands. */
const EDITING = { blocks: () => ({ as: BlockEditor }) };
</script>

<script setup lang="ts">
definePageMeta({
  middleware: "auth",
  auth: { scopes: ["pages:read", "pages:write"] },
});

/*
 * The page as it is built: the draft of the page that is open, in the
 * layout of its kind, each region's blocks edited in place. The page
 * around the tab opened it.
 */
const { $t } = useNuxtApp();

const pages = useSitePages();
const builder = usePageBuilder(pages);
const { dirty, saving, conflict, errors } = builder;
</script>

<template>
  <div class="page-builder">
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
    <Page
      :service="pages"
      :layouts="LAYOUTS"
      :adapters="builder.adapters"
      :renderers="SITE_RENDERERS"
      :blocks="builder.blocks"
      :pt="EDITING"
    >
      <template #unread>
        <p class="page-builder-notice" role="alert">
          {{ $t.admin.pages.unread() }}
        </p>
      </template>
    </Page>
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
