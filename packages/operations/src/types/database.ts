import type { contract } from "@bbf/database";
import type { Bezoar } from "bezoar";

/**
 * The database as the admin reaches it: the service scoped to the `admin`
 * role, with the queries that role may run and no other, run as it.
 */
export type AdminDatabase = Bezoar<typeof contract, "admin">;

/**
 * The database as the site reaches it: the service scoped to the `web`
 * role, which reads what the site shows and writes nothing.
 */
export type WebDatabase = Bezoar<typeof contract, "web">;

/**
 * The database of the API, once for each of its roles. The package leaves
 * its contract open: the server that hosts the API connects, and puts both
 * services under it, so an endpoint of the admin and one of the site run
 * on one connection as different roles.
 */
export interface Connection {
  readonly admin: AdminDatabase;
  readonly web: WebDatabase;
}
