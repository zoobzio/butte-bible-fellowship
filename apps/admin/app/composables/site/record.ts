import type { ZodType } from "zod";

import type { Api } from "~/types/api";

import { aboutRecord, connectRecord, homeRecord } from "@bbf/schema";
import { useAsyncData } from "#imports";
import { useApi } from "~/composables/api";
import { isNotFound } from "~/utils/errors";

/**
 * A page of the site with a table of its own, read from the API: there is
 * one of each, so its endpoint names it. Nothing for a page whose
 * row is missing.
 */
const useSitePage = <T>(
  kind: string,
  read: (api: Api) => Promise<unknown>,
  schema: ZodType<T>,
) => {
  const api = useApi();

  return useAsyncData(`site:${kind}`, async (): Promise<T | null> => {
    try {
      return schema.parse(await read(api));
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  });
};

export const useHomeRecord = () =>
  useSitePage("home", (api) => api.site.home.get(), homeRecord);

export const useAboutRecord = () =>
  useSitePage("about", (api) => api.site.about.get(), aboutRecord);

export const useConnectRecord = () =>
  useSitePage("connect", (api) => api.site.connect.get(), connectRecord);
