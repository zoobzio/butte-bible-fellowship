import type { ZodType } from "zod";

import type { Api } from "~/types/api";

import { useAsyncData, useRoute } from "#imports";
import { useApi } from "~/composables/api";
import { isNotFound } from "~/utils/errors";

export const useRecord = <T>(
  kind: string,
  read: (api: Api, id: number) => Promise<unknown>,
  schema: ZodType<T>,
) => {
  const api = useApi();
  const id = Number(useRoute().params.id);
  const named = Number.isInteger(id) && id > 0;

  return useAsyncData(`${kind}:${id}`, async (): Promise<T | null> => {
    if (!named) return null;
    try {
      return schema.parse(await read(api, id));
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  });
};
