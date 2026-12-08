import type { PageEntry, PageView } from "@bbf/schema/types";
import type { AppProsaryMessage } from "#imports";

import type { ExplorerConfig } from "~/types/pages";

import { PAGE_STATUSES, pageView } from "@bbf/schema";
import { TIME_ZONE } from "#layers/bbf/shared/constants/time";
import { dated, matching, textual } from "~/constants/listing";

/**
 * The key the home page goes by in the tree: its address. Every other
 * page goes by its slug, which holds no slash, so the key is the home
 * page's alone.
 */
export const HOME_KEY = "/";

/**
 * The id the tree knows the home page by: its key, as a step of an
 * address. The tree starts with it open, onto the pages under it.
 */
export const HOME_ID = encodeURIComponent(HOME_KEY);

/**
 * The pages of the site as the admin explores them: one tree, the home
 * page at its top, each page that holds others opened in place onto them.
 * A page shows its title, its slug, whether it is published, the kind it
 * is made as, whether a menu of the site lists it, and when it was last
 * written, in the church's time zone. The API sorts a branch by each but
 * the menu's, and unsorted the pages stand as the site has them. The
 * search is the whole tree's: its free text looks through each page's
 * title, slug, address and description; beside it, the title, the slug
 * and the kind filter on the text they hold, carry, start or end with,
 * the status and the menu on the value they have or have not, and the day
 * last written on before, after or on, or on or after or on or before. A
 * branch then lists the pages found and those that lead to one.
 */
export const PAGES_EXPLORER: ExplorerConfig<PageEntry> = {
  fileKey: "id",
  fileLabel: "title",
  timeZone: TIME_ZONE,
  initial: { expanded: [HOME_ID] },
  columns: [
    {
      key: "title",
      label: "admin.page.title",
      icon: "text",
      sortable: true,
      ...textual,
    },
    {
      key: "slug",
      label: "admin.editor.slug",
      icon: "text",
      sortable: true,
      ...textual,
    },
    {
      key: "status",
      label: "admin.pages.status",
      icon: "badge",
      type: "enum",
      sortable: true,
      values: [...PAGE_STATUSES],
      ...matching,
    },
    {
      key: "kind",
      label: "admin.pages.kind",
      icon: "shapes",
      sortable: true,
      ...textual,
    },
    {
      key: "nav",
      label: "admin.pages.nav",
      icon: "text",
      type: "boolean",
      values: ["true", "false"],
      ...matching,
    },
    {
      key: "updatedAt",
      label: "admin.editor.updated",
      icon: "calendar-clock",
      type: "datetime",
      sortable: true,
      ...dated,
    },
  ],
};

/**
 * The views of the pages the admin itself has, before any a user saves:
 * the tree as it starts, nothing sorted and nothing searched for, the home
 * page open onto the pages under it, which is what its tab goes back to.
 * Its payload is read from the explorer's own config, so the two never
 * part, and the view is not marked as edited until the tree is. Its name
 * is a message of the prose, which the tabs resolve.
 */
export const PAGE_VIEWS: {
  id: string;
  name: Extract<AppProsaryMessage, string>;
  payload: PageView;
}[] = [
  {
    id: "all",
    name: "admin.pages.allView",
    payload: pageView.parse({ expanded: PAGES_EXPLORER.initial?.expanded }),
  },
];
