<script lang="ts">
import type { StaffMember } from "@bbf/schema/types";

import { computed, useNuxtApp } from "#imports";
</script>

<script setup lang="ts">
defineOptions({ name: "StaffCard" });

const { member, compact = false } = defineProps<{
  member: StaffMember;
  compact?: boolean;
}>();

const { $t } = useNuxtApp();

/* What they are called for what they do, where it is written, over their role. */
const role = computed(() => member.title ?? $t.roles[member.role]());

const initials = computed(() => {
  const names = member.name.trim().split(/\s+/);
  return [names[0], names.length > 1 ? names[names.length - 1] : undefined]
    .flatMap((name) => (name ? [name[0]!.toUpperCase()] : []))
    .join("");
});
</script>

<template>
  <article class="staff-card" :class="{ 'staff-card-compact': compact }">
    <div class="staff-card-frame arch">
      <img
        v-if="member.photo"
        :src="member.photo"
        alt=""
        class="staff-card-photo"
        loading="lazy"
      />
      <span v-else class="staff-card-initials" aria-hidden="true">
        {{ initials }}
      </span>
    </div>
    <div class="staff-card-meta">
      <p class="staff-card-role">{{ role }}</p>
      <h3>{{ member.name }}</h3>
      <p v-if="member.summary && !compact" class="staff-card-summary">
        {{ member.summary }}
      </p>
      <a v-if="member.email && !compact" :href="`mailto:${member.email}`">
        {{ member.email }}
      </a>
    </div>
  </article>
</template>

<style>
@import "~/assets/css/components/staff-card.css";
</style>
