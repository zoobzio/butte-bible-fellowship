import { sermonDetail } from "@bbf/schema";
import { useRecord } from "~/composables/records";

export const useSermonRecord = () =>
  useRecord("sermon", (api, id) => api.sermons.get(id), sermonDetail);
