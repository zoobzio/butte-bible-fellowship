import type { AssetsProvider } from "../types/assets";

import { apiary } from "open-apiary";

/**
 * The contract of the site's own assets, which the content shows as built
 * in. The package fills it with the list `@bbf/assets` builds.
 */
export const AssetsContract = apiary.contract<AssetsProvider>("bbf.assets");
