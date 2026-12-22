// The timeline block as the site draws it: Foundation's, over the dataset
// a block names, with the sermons' own timeline in the place of the plain
// one, so a sermon is drawn on a page as the admin lists it.
import type { BlockTimelinePassthrough } from "@zoobzio/vue/types/components/block-timeline";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";

import { BlockTimeline } from "#components";
import SermonTimeline from "#layers/bbf/app/components/SermonTimeline.vue";

export default wrap(BlockTimeline, {
  pt: (pt) =>
    layer<BlockTimelinePassthrough>(pt, {
      timeline: { as: SermonTimeline },
    }),
});
