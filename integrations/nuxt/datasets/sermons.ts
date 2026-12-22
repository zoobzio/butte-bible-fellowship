// The church's sermons, as a dataset: this file runs as an app is built,
// never in a browser. It asks the API for the sermons, as many as it
// lists at once, which a timeline block reads.
import type { Sermon } from "@bbf/schema/types";

import { SERMONS_LIMIT, sermons } from "@bbf/schema";
import { defineSeriesDataset } from "@zoobzio/dataset";
import { utc, zoned } from "@zoobzio/time";

import { TIME_ZONE } from "../shared/constants/time";
import { listed } from "../shared/utils/api";

/** A sermon with the instant its day began at the church: a series is read by an instant. */
type Preached = Sermon & { preached: string };

export default defineSeriesDataset<Preached>({
  load: async () =>
    sermons
      .parse(await listed(`/web/sermons?limit=${SERMONS_LIMIT}`))
      .map((sermon) => ({
        ...sermon,
        preached: utc(zoned(`${sermon.date}T00:00:00`, TIME_ZONE)),
      })),
  key: "slug",
  at: "preached",
  label: "title",
  timeZone: TIME_ZONE,
  search: (sermon) => [sermon.title, sermon.speaker, sermon.summary],
  fields: {
    speaker: { label: "Speaker", read: (sermon) => sermon.speaker },
  },
});
