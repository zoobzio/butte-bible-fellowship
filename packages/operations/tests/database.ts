// A database of the tests: one Postgres in the process, migrated, granted
// and seeded as its owner, with a service over it for each role of the
// API, as a server makes them.
import type { Connection } from "../src/types/database";

import { contract } from "@bbf/database";
import { migrations } from "@bbf/database/migrations";
import { queries } from "@bbf/database/queries";
import { roles } from "@bbf/database/roles";
import { seeds } from "@bbf/database/seeds";
import { pglite } from "@bezoar/pglite";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { makeBezoar } from "bezoar";

export const open = async () => {
  const executor = pglite({ extensions: { fuzzystrmatch, pg_trgm } });
  const owner = makeBezoar(contract, { executor, queries });
  await owner.roles.declare(roles);
  await owner.migrate(migrations);
  await owner.roles(roles);
  await owner.seed(seeds);
  const connection: Connection = {
    admin: makeBezoar(contract, {
      executor: pglite(executor.client, { role: "admin" }),
      queries,
      role: "admin",
    }),
    web: makeBezoar(contract, {
      executor: pglite(executor.client, { role: "web" }),
      queries,
      role: "web",
    }),
  };
  return { owner, connection, close: () => executor.close() };
};
