import type { DrawnPagesProvider } from "../types/blocks";
import type { SiteProvider } from "../types/web";

import { apiary } from "open-apiary";

/** The contract of what the site reads of the church's records. */
export const SiteContract = apiary.contract<SiteProvider>("bbf.site");

/** The contract of the site's pages as the site draws them, each block answered. */
export const DrawnPagesContract =
  apiary.contract<DrawnPagesProvider>("bbf.drawn");
