<script lang="ts">
import type { PageItem } from "~/types/page";

import MarkdownBody from "~/components/MarkdownBody.vue";
import PageHeader from "#layers/bbf/app/components/PageHeader.vue";
import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";
import { useOutline } from "#layers/bbf/app/composables/outline";
</script>

<script setup lang="ts">
defineOptions({ name: "AboutArticle" });

const { page } = defineProps<{ page: PageItem }>();

const entries = useOutline(() => page.body);
</script>

<template>
  <div class="about">
    <PageHeader :title="page.title" :description="page.description" />
    <aside class="about-contents">
      <TableOfContents :entries="entries" />
    </aside>
    <article class="prose">
      <MarkdownBody :page="page" />
    </article>
  </div>
</template>

<style>
@import "~/assets/css/components/about-article.css";
</style>
