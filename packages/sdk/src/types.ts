import type { ClientOf, ConfigOf } from "openapi-press";

import type { createSdk } from "./factory";

export type { components, operations, paths } from "@bbf/operations/openapi";

/** A client of the church's API, as `createSdk` makes it. */
export type Sdk = ClientOf<typeof createSdk>;

/** What `createSdk` is given: where the API is, and how to reach it. */
export type SdkConfig = ConfigOf<typeof createSdk>;
