import type { Sdk, operations } from "@bbf/sdk";

/** The church's API, as the client of `@bbf/sdk` calls it. */
export type Api = Sdk;

/** The query an endpoint of the API takes, by the name of its operation. */
export type QueryOf<K extends keyof operations> = NonNullable<
  operations[K]["parameters"]["query"]
>;
