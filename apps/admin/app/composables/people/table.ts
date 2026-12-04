import type { PersonRecord } from "@bbf/schema/types";

import type { QueryOf } from "~/types/api";
import type { ListingRead } from "~/types/listing";

import { personListing } from "@bbf/schema";
import { createTable, navigateTo } from "#imports";
import { useListingFetch, useListingRefresh } from "~/composables/listing";
import { usePeopleRequests } from "~/composables/people/tasks";
import { PEOPLE_TABLE, link } from "~/constants/people";

/**
 * The people table: the config of the constants over the API, each
 * row's edit the way to the person's editor. The rows select, and the
 * removal of the ones selected is left as a request for the people page to
 * carry out. The layer's factory names the columns, the actions and the
 * search's text literal from the prose as the table is built in setup, in
 * the visitor's locale.
 *
 * The table syncs: each poll asks for the page with the mark it was last
 * read at, and the API answers only where the people have changed since,
 * with the page as it now stands, which lands without the table loading.
 */
/** The people as the API lists them, a page at a time. */
const list: ListingRead = (api, query) =>
  api.people.list({ query: query as QueryOf<"getPeople"> });

export const usePeopleTable = createTable<PersonRecord>("people", {
  ...PEOPLE_TABLE,
  fetch: useListingFetch(list, personListing),
  refresh: useListingRefresh(list, personListing),
  actions: {
    edit: {
      label: "admin.editor.edit",
      action: (record) => {
        navigateTo(link(record));
      },
    },
  },
  bulkActions: {
    remove: {
      label: "admin.editor.delete",
      action: (selected) => {
        usePeopleRequests().value.removing = selected;
      },
    },
  },
});
