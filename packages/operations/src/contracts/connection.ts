import type { Connection } from "../types/database";

import { apiary } from "open-apiary";

/**
 * The contract of the database of the API, once for each of its roles.
 * The package ships no class for it: the server that hosts the API
 * connects, and registers one.
 *
 * ```ts
 * makeApiary(bundle).register(
 *   ConnectionContract,
 *   class {
 *     readonly admin = admin;
 *     readonly web = web;
 *   },
 * );
 * ```
 */
export const ConnectionContract = apiary.contract<Connection>("bbf.connection");
