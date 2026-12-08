<script setup lang="ts">
defineOptions({ name: "InviteCard" });
</script>

<template>
  <div class="invite-card">
    <slot />
  </div>
</template>

<style>
@import "~/assets/css/components/prose/invite-card.css";
</style>
