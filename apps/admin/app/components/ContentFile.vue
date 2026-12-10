<script lang="ts">
import type { ContentRecord } from "@bbf/schema/types";

import { Icon } from "#components";
import { computed, ref, useHead, useId, useNuxtApp, useRoute } from "#imports";

import ContentEditor from "~/components/ContentEditor.vue";
import ContentMenu from "~/components/ContentMenu.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import SaveBar from "~/components/SaveBar.vue";
import { useContentFile } from "~/composables/content/file";
import { useDrafts } from "~/composables/drafts";
import { browse } from "~/constants/content";
</script>

<script setup lang="ts">
defineOptions({ name: "ContentFile" });

/*
 * A file of the content, on its own page: the document as the page around
 * this read it at its address, and the path of the folder it is filed in.
 * It is called by its name alone, which heads the page, and its form is
 * that name and its description. The file itself is as it was uploaded: it is shown, where the
 * browser can show one of its kind, and linked to where it is kept. One of
 * the site's own assets is built in: it is shown and linked to the same,
 * its form there to read and not to write in, with no way to change or
 * remove it.
 */
const { record: read, folder } = defineProps<{
  record: ContentRecord;
  folder: string[];
}>();

const { $t } = useNuxtApp();
const route = useRoute();

/* The document as it was last saved, which names the page afresh. */
const record = ref(read);

useHead(() => ({ title: record.value.slug }));

const back = computed(() => ({
  label: folder.at(-1) ?? $t.admin.content.title(),
  to: browse(folder),
  icon: "chevron-left" as const,
}));
const tabs = computed(() => [
  { label: $t.admin.content.file(), to: route.path },
]);

/* The metadata is saved and reset from the bar at the foot of the screen. */
const { dirty, open, saving, errors, save, reset } = useDrafts();

/* What is shown of the file itself, and the way to copy where it is. */
const { shown, size, updated, copied, copy } = useContentFile(record);

const title = useId();
</script>

<template>
  <PageHeader
    :title="record.slug"
    :description="record.description"
    :back="back"
    :tabs="tabs"
  >
    <template v-if="!record.locked" #actions>
      <ContentMenu :record="record" :folder="folder" />
    </template>
  </PageHeader>
  <div class="record-page">
    <div class="record-page-side">
      <ContentEditor
        :record="record"
        :folder="folder"
        @saved="record = $event"
      />
    </div>
    <section class="content-file" :aria-labelledby="title">
      <h2 :id="title" class="content-file-title">
        {{ $t.admin.content.preview() }}
      </h2>
      <div class="content-file-frame" :data-shown="shown ?? 'none'">
        <img
          v-if="shown === 'image'"
          class="content-file-image"
          :src="record.url"
          :alt="record.slug"
        />
        <audio
          v-else-if="shown === 'audio'"
          class="content-file-audio"
          controls
          preload="metadata"
          :src="record.url"
        />
        <video
          v-else-if="shown === 'video'"
          class="content-file-video"
          controls
          preload="metadata"
          :src="record.url"
        />
        <iframe
          v-else-if="shown === 'pdf'"
          class="content-file-pdf"
          :src="record.url"
          :title="record.slug"
        />
        <p v-else class="content-file-none">
          <Icon name="file" aria-hidden="true" />
          {{ $t.admin.content.noPreview() }}
        </p>
      </div>
      <dl class="content-file-facts">
        <div class="content-file-fact">
          <dt>{{ $t.admin.content.type() }}</dt>
          <dd>{{ record.mime }}</dd>
        </div>
        <div class="content-file-fact">
          <dt>{{ $t.admin.content.size() }}</dt>
          <dd>{{ size }}</dd>
        </div>
        <div class="content-file-fact">
          <dt>{{ $t.admin.content.updated() }}</dt>
          <dd>{{ updated }}</dd>
        </div>
      </dl>
      <div v-if="record.url" class="content-file-links">
        <a
          class="content-file-open"
          :href="record.url"
          target="_blank"
          rel="noopener"
        >
          {{ $t.admin.content.open() }}
        </a>
        <button type="button" class="content-file-copy" @click="copy">
          <Icon name="link" aria-hidden="true" />
          <span aria-live="polite">
            {{
              copied
                ? $t.admin.content.linkCopied()
                : $t.admin.content.copyLink()
            }}
          </span>
        </button>
      </div>
    </section>
    <SaveBar
      v-if="!record.locked"
      :dirty="dirty"
      :open="open"
      :saving="saving"
      :errors="errors"
      @save="save"
      @reset="reset"
    />
  </div>
</template>

<style src="~/assets/css/patterns/record-page.css"></style>

<style>
@import "~/assets/css/components/content-file.css";
</style>
