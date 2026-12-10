import type { AssetsProvider } from "../types/assets";

import manifest from "@bbf/assets/manifest.json" with { type: "json" };

import { AssetsContract } from "../contracts/assets";

/**
 * The site's own assets, as `@bbf/assets` listed them when it was built:
 * the files a deployment serves, which are the ones it was built with.
 */
export default class RepoAssets implements AssetsProvider {
  static readonly contract = AssetsContract;

  readonly at = manifest.at;
  readonly files = manifest.files;
}
