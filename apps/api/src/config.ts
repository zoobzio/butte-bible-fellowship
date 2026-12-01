/** A switch of the environment: on for `true` or `1`, else what it falls back to. */
const flag = (value: string | undefined, fallback: boolean): boolean =>
  value === undefined || value === ""
    ? fallback
    : value === "true" || value === "1";

/** What the server reads of its environment, once, as it starts. */
export interface Config {
  /** The port the server listens on. */
  port: number;

  /**
   * The origin the browser reaches the API at, where that is not the
   * server's own: the admin's, when the admin sends its `/api` on here.
   * Left out, the origin each request came to.
   */
  origin?: string;

  database: {
    /** `pg` for a Postgres server, `pglite` for one in the process. */
    driver: "pg" | "pglite";
    /** The connection string, for the `pg` driver. */
    url: string;
    /** The data directory, for the `pglite` driver. Empty, in memory. */
    dataDir: string;
    /** Apply the migrations as the server starts. */
    migrate: boolean;
    /** Apply the grants of the roles as the server starts. */
    roles: boolean;
    /** Run the seeds as the server starts. */
    seed: boolean;
  };

  /** Google sign-in: the OAuth client the admin signs in through. */
  google: { clientId: string; clientSecret: string };

  /** What the session cookie is sealed under. */
  sessionSecret: string;

  /**
   * Whether the pictures are kept on this machine and served from here:
   * so in development with no Blob store to write to.
   */
  localPictures: boolean;
}

/**
 * The config of an environment. In development with no connection string,
 * the server runs a Postgres of its own in the process, migrated, granted
 * and seeded as it starts, so `pnpm dev` needs nothing set.
 */
export const readConfig = (env: NodeJS.ProcessEnv = process.env): Config => {
  const production = env.NODE_ENV === "production";
  const url = env.BEZOAR_URL ?? "";
  const embedded = !production && url === "";
  const driver = env.BEZOAR_DRIVER ?? (embedded ? "pglite" : "pg");
  if (driver !== "pg" && driver !== "pglite") {
    throw new Error(`BEZOAR_DRIVER is "${driver}": it is pg or pglite`);
  }
  return {
    port: Number(env.PORT ?? 3002),
    ...(env.PUBLIC_ORIGIN ? { origin: env.PUBLIC_ORIGIN } : {}),
    database: {
      driver,
      url,
      dataDir: env.BEZOAR_DATA_DIR ?? "",
      migrate: flag(env.BEZOAR_MIGRATE, embedded),
      roles: flag(env.BEZOAR_ROLES, embedded),
      seed: flag(env.BEZOAR_SEED, embedded),
    },
    google: {
      clientId: env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
    },
    sessionSecret: env.SESSION_SECRET ?? "",
    localPictures: !production && !env.BLOB_READ_WRITE_TOKEN,
  };
};
