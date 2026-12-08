import type { IconAlias } from "@zoobzio/nuxt/types/icon";
import type { AppProsaryMessage } from "#imports";

/**
 * A link of the header's navigation, as an app's `app.config.ts` names it:
 * the key of the message that names it, and where it leads.
 */
export interface NavigationLink {
  label: AppProsaryMessage;
  to: string;
}

/**
 * A link of the header's navigation as it renders: named in the reader's
 * language, and marked while its page, or a page under it, is read.
 */
export interface NavigationItem {
  label: string;
  to: string;
  active: boolean;
}

/**
 * The header, as an app's `app.config.ts` sets it: the line under the
 * church's name, and the links of its navigation, in order.
 */
export interface HeaderConfig {
  tagline: AppProsaryMessage;
  links: NavigationLink[];
}

/**
 * A link of a page's header, named, with an icon before its name when it
 * has one: the way back to the page above, or a tab to one page of the
 * record.
 */
export interface PageLink {
  label: string;
  to: string;
  icon?: IconAlias;
}
