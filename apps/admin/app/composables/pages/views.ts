import type { PageView } from "@bbf/schema/types";

import { pageView } from "@bbf/schema";
import { createViews } from "#imports";
import { useViewStorage } from "~/composables/views";
import { PAGE_VIEWS } from "~/constants/pages";

/**
 * The saved views of the pages' tree: the one the admin starts with, and
 * beside it the ones whoever is signed in has saved, kept by the API. A
 * view is the tree's sort, its search and the pages that stand open onto
 * those under them. Each is read through the schema the API checks a save
 * against, so one saved before the pages' columns changed is set aside,
 * not applied. Called with the pages' explorer, which it reads the
 * arrangement from and puts a view's back into.
 */
export const usePageViews = createViews<PageView>("pages", {
  schema: pageView,
  views: PAGE_VIEWS,
  ...useViewStorage<PageView>("pages"),
});
