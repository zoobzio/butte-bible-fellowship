import { eventRecord } from "@bbf/schema";
import { useRecord } from "~/composables/records";

export const useEventRecord = () =>
  useRecord("event", (api, id) => api.events.get(id), eventRecord);
