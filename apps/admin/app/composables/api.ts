import type { Sdk } from "@bbf/sdk";

import { tryUseNuxtApp, useLoadingIndicator, usePress } from "#imports";

/**
 * The shell's loading indicator, shared with the page loader, where a Nuxt
 * instance is reachable: on the client always, on the server within a
 * request.
 */
const useIndicator = () =>
  tryUseNuxtApp() ? useLoadingIndicator() : undefined;

/**
 * The church's API, as the client of `@bbf/sdk` the layer registers: in the
 * browser it asks under the admin's own `/api`, which sends each request on,
 * and on the server it asks the API itself, as whoever the request is from.
 *
 * Every request starts the indicator and finishes it, red on failure, so
 * the bar runs across the top of the viewport for an API interaction as it
 * does for a page change.
 *
 * A client is of the request it is made in. What is wired at module scope,
 * a table's fetch or a list's views, asks for one per call.
 */
export const useApi = (): Sdk => {
  const indicator = useIndicator();
  return usePress("api", {
    hooks: {
      onRequest: () => {
        indicator?.start();
      },
      onResponse: ({ response }) => {
        if (response.ok) indicator?.finish();
      },
      onError: () => {
        indicator?.finish({ error: true });
      },
    },
  });
};
