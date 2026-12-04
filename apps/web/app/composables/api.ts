import type { Sdk } from "@bbf/sdk";

import { usePress } from "#imports";

/**
 * The church's API, as the client of `@bbf/sdk` the layer registers, and
 * all the site reads of the church's records: in the browser it asks under
 * the site's own `/api`, which sends each request on, and on the server it
 * asks the API itself.
 *
 * A client is of the request it is made in: a composable asks for one as
 * it is set up, not once the page has rendered.
 */
export const useApi = (): Sdk => usePress("api");
