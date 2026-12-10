<script lang="ts">
import type { useContentBrowser } from "~/composables/content/browser";
import type { useContentViews } from "~/composables/content/views";

import { Browser, Dialog, Icon, NuxtLink, Views } from "#components";
import { computed, ref, useHead, useNuxtApp, useTemplateRef } from "#imports";

import FolderEditor from "~/components/FolderEditor.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import { useContentTasks } from "~/composables/content/tasks";
import { useContentUpload } from "~/composables/content/upload";
import { browse } from "~/constants/content";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentFolder" });

/*
 * A folder of the content, browsed: the browser, which the page around
 * this stood in the folder its address names and filled with what it
 * holds, and the saved views over it, its sort and its search under a
 * name, the admin's own first and then whoever is signed in's, each a tab.
 * One picked is put in place in the folder that is open.
 */
const { browser, views } = defineProps<{
  browser: ReturnType<typeof useContentBrowser>;
  views: ReturnType<typeof useContentViews>;
}>();

const { $t } = useNuxtApp();

useHead(() => ({ title: $t.admin.content.title() }));

/*
 * The address is where the browser stands: a folder's row and a crumb of
 * the trail are links to the folder's own page, which lists it. So a crumb
 * picked moves nothing here, and is left to its link.
 */
const pt = { head: { breadcrumb: { onSelect: () => {} } } };

/*
 * What the rows ask for, carried out on the folder that is open: a folder
 * renamed or removed, a document or a folder moved, picked up on its row
 * and put down in whichever folder is opened next, and the documents and
 * folders selected removed together, once asked about.
 */
const {
  here,
  busy,
  error,
  renaming,
  renamed,
  cancel,
  held,
  droppable,
  drop,
  release,
} = useContentTasks(browser);

/*
 * A new folder is named in a dialog over the browser, and made in the
 * folder that is open. Its form is drawn only while it is open, so each
 * opening starts blank; a folder saved shuts the dialog on the folder
 * listed afresh.
 */
const adding = ref<"folder" | null>(null);

/* One dialog holds a folder's form: a new folder's, or one being renamed. */
const naming = computed({
  get: () => adding.value === "folder" || renaming.value !== null,
  set: (open) => {
    if (open) return;
    adding.value = null;
    cancel();
  },
});

const named = async () => {
  adding.value = null;
  await renamed();
};

/*
 * Files are how the content is added to, so uploading is the page's first
 * action: to the folder that is open, as many as are picked at once, of
 * any kind. One named as an asset of the site's is, in the folder that
 * asset is in, is shown in its place from then on. The button opens the computer's own file picker,
 * whose input is out of sight. What is picked is let go of as it is taken,
 * so the same file picked again is a change again.
 */
const picker = useTemplateRef<HTMLInputElement>("picker");
const { uploading, error: unkept, upload } = useContentUpload(browser);

/* The picker stays shut while an upload is under way. */
const pick = () => {
  if (!uploading.value) picker.value?.click();
};

const picked = async () => {
  const input = picker.value;
  if (!input) return;
  const files = [...(input.files ?? [])];
  input.value = "";
  await upload(files);
};
</script>

<template>
  <PageHeader
    :title="$t.admin.content.title()"
    :description="$t.admin.content.description()"
    :action="
      uploading ? $t.admin.content.uploading() : $t.admin.content.upload()
    "
    @action="pick"
  >
    <template #actions>
      <button
        type="button"
        class="content-new-folder"
        @click="adding = 'folder'"
      >
        {{ $t.admin.content.newFolder() }}
      </button>
      <input
        ref="picker"
        type="file"
        class="content-upload-input"
        multiple
        hidden
        :aria-label="$t.admin.content.upload()"
        @change="picked"
      />
    </template>
  </PageHeader>
  <div v-if="held" class="content-move" role="status">
    <p class="content-move-text">
      {{ $t.admin.content.moving({ name: held.name }) }}
    </p>
    <button
      type="button"
      class="content-move-drop"
      :disabled="busy || !droppable"
      @click="drop"
    >
      {{ $t.admin.content.moveHere() }}
    </button>
    <button type="button" class="content-move-release" @click="release">
      {{ $t.admin.editor.cancel() }}
    </button>
  </div>
  <p v-if="error" class="content-error" role="alert">{{ error }}</p>
  <p v-if="unkept" class="content-error" role="alert">{{ unkept }}</p>
  <Views :service="views" />
  <!--
    The site's own assets stand among the content, a file uploaded over
    one in its place. A row of one nothing stands over, or of a folder of
    them, is marked as built in, and shows no way to change it.
  -->
  <div class="content-browser">
    <Browser :service="browser" :pt="pt">
      <template #folder="{ folder }">
        <NuxtLink
          :to="browse([...here, folder.key])"
          class="f-button f-data-browser-folder-btn"
          :data-built-in="folder.values?.locked || undefined"
        >
          <Icon name="folder" aria-hidden="true" />
          <span class="f-span">{{ folder.label }}</span>
        </NuxtLink>
      </template>
      <template #cell:slug="{ row }">
        <NuxtLink
          :to="browse([...here, row.slug])"
          class="f-anchor"
          :data-built-in="row.locked || undefined"
        >
          {{ row.slug }}
        </NuxtLink>
      </template>
    </Browser>
  </div>
  <Dialog
    v-model:open="naming"
    :title="
      renaming ? $t.admin.content.renameFolder() : $t.admin.content.newFolder()
    "
    :description="
      renaming
        ? $t.admin.content.renameFolderDescription()
        : $t.admin.content.newFolderDescription()
    "
  >
    <button
      type="button"
      class="content-new-close"
      :aria-label="$t.admin.editor.cancel()"
      @click="naming = false"
    >
      <Icon name="x" aria-hidden="true" />
    </button>
    <FolderEditor :folder="renaming" :parent="here" @saved="named" />
  </Dialog>
</template>

<style src="@bbf/assets/css/search.css"></style>
<style src="@bbf/assets/css/browser.css"></style>
<style src="@bbf/assets/css/views.css"></style>

<style>
@import "~/assets/css/components/content-folder.css";
</style>
