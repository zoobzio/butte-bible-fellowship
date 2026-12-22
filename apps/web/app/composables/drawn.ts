import { useAsyncData, useRoute } from "#imports";
import { useApi } from "~/composables/api";
import { found } from "~/composables/page";

/**
 * A page that is on the site, the route's unless one is named: what it
 * is known by and what it is made of. Nothing for a path no page is on
 * the site at.
 */
export const usePublishedPage = (page?: string) => {
  const api = useApi();
  const path = page ?? useRoute().path;

  return useAsyncData(`page:${path}`, () =>
    found(() => api.web.pages.get({ query: { path } })),
  );
};
