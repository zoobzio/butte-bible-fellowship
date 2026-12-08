<script lang="ts">
import { definePageMeta } from "#imports";
</script>

<script setup lang="ts">
/* A page's address alone opens its first tab: the page, as it is built. */
definePageMeta({
  redirect: (to) => ({ path: `/pages/${String(to.params.id)}/page` }),
});
</script>

<template>
  <div />
</template>
