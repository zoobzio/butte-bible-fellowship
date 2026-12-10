/** One of the site's own assets: a file of the repository, as it is served. */
export interface SiteAsset {
  /** Where it is under the assets, which is its path on the site: `images/church.jpg`. */
  path: string;
  /** How much it holds, in bytes. */
  size: number;
  /** Its media type. */
  mime: string;
}

/**
 * The site's own assets, as the build listed them: every file, and when
 * the list was made, which is when each was last changed as far as the
 * content says. They are read, and never written: what changes them is a
 * change to the repository.
 */
export interface AssetsProvider {
  readonly at: string;
  readonly files: readonly SiteAsset[];
}
