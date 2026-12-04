import { personRecord } from "@bbf/schema";
import { useRecord } from "~/composables/records";

export const usePersonRecord = () =>
  useRecord("people", (api, id) => api.people.get(id), personRecord);
