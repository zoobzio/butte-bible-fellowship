import type { AppProsaryMessage } from "#imports";

/**
 * One of the site's own pages, as the admin lists it and heads its editor:
 * the messages that name it and say what of it is changed here, and where
 * its editor is.
 */
export interface SitePageLink {
  label: AppProsaryMessage;
  description: AppProsaryMessage;
  to: string;
}
