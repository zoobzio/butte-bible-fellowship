// The prose block as the site draws it: Foundation's, with the site's own
// table of contents in the place of the plain one, so the contents a block
// asks for are the ones the admin lists a page by, named in the reader's
// language and marked as the page scrolls under the site's header.
import type { BlockProsePassthrough } from "@zoobzio/vue/types/components/block-prose";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";

import { BlockProse } from "#components";
import TableOfContents from "#layers/bbf/app/components/TableOfContents.vue";

export default wrap(BlockProse, {
  pt: (pt) =>
    layer<BlockProsePassthrough>(pt, {
      toc: { as: TableOfContents },
    }),
});
