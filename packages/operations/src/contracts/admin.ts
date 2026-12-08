import type { ChangesProvider } from "../types/changes";
import type {
  ContentProvider,
  DocumentsProvider,
  FoldersProvider,
} from "../types/content";
import type { EventsProvider } from "../types/events";
import type { PageBranchesProvider } from "../types/pages";
import type { PeopleProvider } from "../types/people";
import type { SermonsProvider, YoutubeProvider } from "../types/sermons";
import type {
  AboutProvider,
  AppearanceProvider,
  ConnectProvider,
  HomeProvider,
} from "../types/site";

import { apiary } from "open-apiary";

/** The contract of the count the database keeps of each list's writes. */
export const ChangesContract = apiary.contract<ChangesProvider>("bbf.changes");

/** The contract of the people of the church, as the admin keeps them. */
export const PeopleContract = apiary.contract<PeopleProvider>("bbf.people");

/** The contract of the events, as the admin keeps them. */
export const EventsContract = apiary.contract<EventsProvider>("bbf.events");

/** The contract of the sermons, as the admin keeps them. */
export const SermonsContract = apiary.contract<SermonsProvider>("bbf.sermons");

/** The contract of the church's YouTube channel: what the sermons sync from. */
export const YoutubeContract = apiary.contract<YoutubeProvider>("bbf.youtube");

/** The contract of the content, as its paths name it: what the API speaks. */
export const ContentContract = apiary.contract<ContentProvider>("bbf.content");

/** The contract of the pages of the content, each by its id. */
export const DocumentsContract =
  apiary.contract<DocumentsProvider>("bbf.documents");

/** The contract of the folders of the content, each by its id. */
export const FoldersContract = apiary.contract<FoldersProvider>("bbf.folders");

/** The contract of the site's pages as the admin lists them, a branch at a time. */
export const PageBranchesContract =
  apiary.contract<PageBranchesProvider>("bbf.pages");

/** The contract of the site's home page. */
export const HomeContract = apiary.contract<HomeProvider>("bbf.home");

/** The contract of the site's About Us page. */
export const AboutContract = apiary.contract<AboutProvider>("bbf.about");

/** The contract of the site's connect page. */
export const ConnectContract = apiary.contract<ConnectProvider>("bbf.connect");

/** The contract of how the site looks over what its theme says. */
export const AppearanceContract =
  apiary.contract<AppearanceProvider>("bbf.appearance");
