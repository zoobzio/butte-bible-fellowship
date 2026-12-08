<script setup lang="ts">
defineOptions({ name: "InviteGrid" });
</script>

<template>
  <section class="invite-grid">
    <slot />
  </section>
</template>

<style>
@import "~/assets/css/components/prose/invite-grid.css";
</style>
