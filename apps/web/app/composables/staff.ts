import type { StaffMember } from "@bbf/schema/types";

import { staffMembers } from "@bbf/schema";

import { useAsyncData } from "#imports";
import { useApi } from "~/composables/api";

export const useStaff = () => {
  const api = useApi();
  return useAsyncData("staff", () =>
    api.web
      .staff()
      .then((data) => staffMembers.parse(data))
      .catch((): StaffMember[] => []),
  );
};
