<script lang="ts">
import type { FooterLine } from "~/types/footer";

import { NuxtLink } from "#components";
import { useAppConfig, useNuxtApp } from "#imports";

import ColorMode from "#layers/bbf/app/components/ColorMode.vue";
import LanguagePicker from "#layers/bbf/app/components/LanguagePicker.vue";
import ThemePicker from "#layers/bbf/app/components/ThemePicker.vue";
import ThemeSettings from "#layers/bbf/app/components/ThemeSettings.vue";
</script>

<script setup lang="ts">
defineOptions({ name: "AppFooter" });

const { footer } = useAppConfig();
const { $t } = useNuxtApp();

const year = new Date().getFullYear();

const text = (line: FooterLine) => {
  return "label" in line ? $t(line.label) : line.text;
};
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer-grid">
      <div class="site-footer-verse">
        <p>
          <strong>{{ $t.site.name() }}</strong>
        </p>
        <blockquote>
          <p>
            {{ $t.footer.verse() }}
            <em>{{ $t.footer.reference() }}</em>
          </p>
        </blockquote>
      </div>
      <div
        v-for="(column, index) in footer.columns"
        :key="index"
        class="site-footer-col"
      >
        <p>
          <strong>{{ $t(column.title) }}</strong>
        </p>
        <p v-for="(line, position) in column.lines" :key="position">
          <NuxtLink v-if="line.href" :to="line.href" :target="line.target">
            {{ text(line) }}
          </NuxtLink>
          <template v-else>{{ text(line) }}</template>
        </p>
      </div>
    </div>

    <div class="site-footer-legal">
      <div class="site-footer-controls">
        <LanguagePicker />
        <ColorMode />
        <ThemePicker />
        <ThemeSettings />
      </div>
      <span>{{ $t.footer.copyright({ year }) }}</span>
    </div>
  </footer>
</template>

<style>
@import "~/assets/css/components/app-footer.css";
</style>
