import type { Sermon } from "@bbf/schema/types";

import { sermons } from "@bbf/schema";

import { useAsyncData } from "#imports";
import { useApi } from "~/composables/api";

export const useSermons = () => {
  const api = useApi();
  return useAsyncData("sermons", () =>
    api.web.sermons
      .list()
      .then((data) => sermons.parse(data))
      .catch((): Sermon[] => []),
  );
};

export const useSermonImage = () => {
  return (sermon: Sermon): string | undefined =>
    sermon.image ??
    (sermon.video === undefined
      ? undefined
      : `https://i.ytimg.com/vi/${sermon.video}/hqdefault.jpg`);
};
