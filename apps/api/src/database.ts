import type { Connection } from "@bbf/operations/types";
import type { Bezoar, Executor } from "bezoar";
import type { Config } from "./config";

import { contract } from "@bbf/database";
import { migrations } from "@bbf/database/migrations";
import { queries } from "@bbf/database/queries";
import { roles } from "@bbf/database/roles";
import { seeds } from "@bbf/database/seeds";
import { pg } from "@bezoar/pg";
import { makeBezoar } from "bezoar";

/**
 * The database of the server: the service of each role, which the API
 * runs its queries on, the service of the login user, which the startup
 * work runs on, and `close` for all of them.
 */
export interface Database extends Connection {
  readonly owner: Bezoar<typeof contract>;
  close(): Promise<void>;
}

/** The executors of a connection: the login user's, and one for each role. */
interface Executors {
  owner: Executor;
  admin: Executor;
  web: Executor;
  close(): Promise<void>;
}

/**
 * Connects with the driver of the config. The `pg` driver opens a pool for
 * the login user and one for each role, which takes the role on each
 * connection: the login user is a member of both. The `pglite` driver runs
 * one Postgres in the process, and an executor over it for each role. It
 * is imported only when it is the driver: the function a deployment runs
 * is bundled without it.
 *
 * @throws when the `pg` driver has no connection string.
 */
const executors = async ({
  driver,
  url,
  dataDir,
}: Config["database"]): Promise<Executors> => {
  if (driver === "pglite") {
    const [{ pglite }, { fuzzystrmatch }, { pg_trgm }] = await Promise.all([
      import("@bezoar/pglite"),
      import("@electric-sql/pglite/contrib/fuzzystrmatch"),
      import("@electric-sql/pglite/contrib/pg_trgm"),
    ]);
    const owner = pglite({
      ...(dataDir === "" ? {} : { dataDir }),
      extensions: { fuzzystrmatch, pg_trgm },
    });
    return {
      owner,
      admin: pglite(owner.client, { role: "admin" }),
      web: pglite(owner.client, { role: "web" }),
      close: () => owner.close(),
    };
  }
  if (url === "") {
    throw new Error("no connection string: set BEZOAR_URL");
  }
  const owner = pg(url);
  const admin = pg(url, { role: "admin" });
  const web = pg(url, { role: "web" });
  return {
    owner,
    admin,
    web,
    close: async () => {
      await Promise.all([owner.close(), admin.close(), web.close()]);
    },
  };
};

/**
 * Makes the database of the server. The API serves the admin and the site
 * from one source, so it holds the database once for each: an endpoint of
 * the admin runs as the `admin` role and one of the site as the `web`
 * role, and the database holds each to its grants whatever the API asks.
 */
export const connect = async (
  config: Config["database"],
): Promise<Database> => {
  const over = await executors(config);
  return {
    owner: makeBezoar(contract, { executor: over.owner, queries }),
    admin: makeBezoar(contract, {
      executor: over.admin,
      queries,
      role: "admin",
    }),
    web: makeBezoar(contract, { executor: over.web, queries, role: "web" }),
    close: over.close,
  };
};

/**
 * The startup work, as the config asks for it, on the service of the login
 * user: the roles declared, so a migration can name one, the migrations
 * applied, the grants applied, and the seeds run, in that order. A login
 * user that is a member of its roles alone can do none of it: such a
 * deployment leaves each off, and the owner of the database applies them.
 */
export const prepare = async (
  { owner }: Database,
  config: Config["database"],
): Promise<void> => {
  if (config.roles) await owner.roles.declare(roles);
  if (config.migrate) await owner.migrate(migrations);
  if (config.roles) await owner.roles(roles);
  if (config.seed) await owner.seed(seeds);
};
