import { defineComponent, h, toRaw } from "vue";
import { createBlocks } from "@zoobzio/nuxt/factories/blocks";
import PageCore from "@zoobzio/vue/components/page.vue";
import { wrap } from "@zoobzio/vue/utils/wrap";

export * from "@bbf/nuxt/testing/components";

/** The page under a page: where the parent puts it, with what it is handed. */
export const NuxtPage = defineComponent({
  name: "NuxtPage",
  props: { record: { type: Object, default: undefined } },
  emits: ["saved"],
  setup: () => () => h("div", { class: "nuxt-page" }),
});

export { default as Avatar } from "@zoobzio/vue/components/avatar.vue";
export { default as BlockEditor } from "@zoobzio/vue/components/block-editor.vue";
export { default as Browser } from "@zoobzio/vue/components/browser.vue";
export { default as Explorer } from "@zoobzio/vue/components/explorer.vue";
export { default as Calendar } from "@zoobzio/vue/components/calendar.vue";
export { default as Dialog } from "@zoobzio/vue/components/dialog.vue";
export { default as Editor } from "@zoobzio/vue/components/editor.vue";
export { default as Form } from "@zoobzio/vue/components/form.vue";
export { default as ImageInput } from "@zoobzio/vue/components/image-input.vue";
export { default as Table } from "@zoobzio/vue/components/table.vue";
export { default as Tabs } from "@zoobzio/vue/components/tabs.vue";
export { default as Views } from "@zoobzio/vue/components/views.vue";

/**
 * The layer's Page: Foundation's, with the blocks service of each region
 * the layer's own, over its blocks store, where the page names none.
 */
export const Page = wrap(PageCore, {
  props: (props) => ({
    ...props,
    blocks:
      props.blocks ??
      ((seed) =>
        createBlocks(seed.id, {
          adapters: toRaw(props.adapters),
          context: seed.context,
          initial: { blocks: seed.blocks },
        })()),
  }),
});
