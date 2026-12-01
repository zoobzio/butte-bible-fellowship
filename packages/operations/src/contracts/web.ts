import type { SiteService } from "../types/web";

import { apiary } from "open-apiary";

/** The contract of what the site reads of the church's records. */
export const SiteContract = apiary.contract<SiteService>("bbf.site");
