import type { PageEntry, PageView } from "@bbf/schema/types";
import type { AppProsaryMessage } from "#imports";

import type { RecordLink } from "~/types/listing";
import type { ExplorerConfig } from "~/types/pages";

import { PAGE_STATUSES, pageView } from "@bbf/schema";
import { TIME_ZONE } from "#layers/bbf/shared/constants/time";
import { dated, matching, textual } from "~/constants/listing";

/** The way to a page's editor: the page a row's title leads to. */
export const link: RecordLink<Pick<PageEntry, "id">> = (record) =>
  `/pages/${record.id}`;

/**
 * The pages of the site as the admin explores them: one tree, read as an
 * address is. Every page is an item where it stands, the home page at the
 * top beside the pages under it, and a page that holds others is a folder
 * there too, by its slug, opened in place onto the pages under it. A
 * page's title is the link to its editor.
 * A page shows its title, its slug, whether it is published, the kind it
 * is made as, whether a menu of the site lists it, and when it was last
 * written, in the church's time zone. The API sorts a branch by each but
 * the menu's, and unsorted the pages stand as the site has them. The
 * search is the whole tree's: its free text looks through each page's
 * title, slug, address and description; beside it, the title, the slug
 * and the kind filter on the text they hold, carry, start or end with,
 * the status and the menu on the value they have or have not, and the day
 * last written on before, after or on, or on or after or on or before. A
 * branch then lists the pages found, and a folder for each that leads to
 * one.
 */
export const PAGES_EXPLORER: ExplorerConfig<PageEntry> = {
  fileKey: "id",
  fileLabel: "title",
  link,
  timeZone: TIME_ZONE,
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
 * the tree as it starts, nothing sorted, nothing searched for and no
 * folder open, which is what its tab goes back to. Its name is a message
 * of the prose, which the tabs resolve.
 */
export const PAGE_VIEWS: {
  id: string;
  name: Extract<AppProsaryMessage, string>;
  payload: PageView;
}[] = [
  {
    id: "all",
    name: "admin.pages.allView",
    payload: pageView.parse({}),
  },
];
