/** Where `pnpm dev` serves the API: what is asked, where nothing names another. */
const LOCAL_API = "http://localhost:3002/api";

/** What the server reads of its environment, once, as it starts. */
export interface Config {
  /** The API, with the path it mounts at: what a path is asked of. */
  api: string;

  /**
   * The origin the API's own addresses are under, where that is not the
   * API's: the admin's, which sends its `/api` on to it. A file addressed
   * there is read from the API itself. Left out, every file is read where
   * its address says.
   */
  origin?: string;
}

/**
 * The config of an environment. In development with nothing set, the API
 * is the one `pnpm dev` serves, so the CDN needs nothing set beside it.
 */
export const readConfig = (env: NodeJS.ProcessEnv = process.env): Config => {
  const api = env.API_HOST ?? "";
  if (api === "" && env.NODE_ENV === "production") {
    throw new Error("API_HOST is not set: the API, with the path it mounts at");
  }
  return {
    api: (api === "" ? LOCAL_API : api).replace(/\/+$/, ""),
    ...(env.PUBLIC_ORIGIN
      ? { origin: env.PUBLIC_ORIGIN.replace(/\/+$/, "") }
      : {}),
  };
};

/**
 * Where a file is read: where the API says, but for one it keeps on its
 * own machine, in development, which it addresses under the origin of
 * the admin. That one is read from the API itself, which is where the
 * admin would send the request on to.
 */
export const locate = (config: Config, url: string): string => {
  const through = `${config.origin}/api/`;
  return config.origin !== undefined && url.startsWith(through)
    ? `${config.api}/${url.slice(through.length)}`
    : url;
};
