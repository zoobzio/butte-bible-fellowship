import type {
  AboutArticle,
  AboutBody,
  AboutRecord,
  AppearanceBody,
  AppearanceRecord,
  ConnectArticle,
  ConnectBody,
  ConnectRecord,
  HomeArticle,
  HomeBody,
  HomeRecord,
} from "@bbf/schema/types";

/**
 * The site's home page, which is one row: read and changed, and neither
 * added nor removed. Each write answers with the page as it then is.
 */
export interface HomeProvider {
  fetch(): Promise<HomeRecord>;

  /**
   * Its metadata: what is shown for it, and the words of its hero. Its
   * picture and its body stay.
   */
  update(body: HomeBody): Promise<HomeRecord>;

  /** What is written on it, on its own. Its metadata stays as it is. */
  setBody(article: HomeArticle): Promise<HomeRecord>;

  /**
   * The picture of its hero, kept in the store and the page pointed at
   * it.
   */
  setImage(file: File): Promise<HomeRecord>;

  /** Leaves the page without one, for the site's own picture to stand in. */
  clearImage(): Promise<HomeRecord>;
}

/** The site's About Us page, which is one row: read and changed. */
export interface AboutProvider {
  fetch(): Promise<AboutRecord>;

  /** Its metadata: the title and description it opens with. Its body stays. */
  update(body: AboutBody): Promise<AboutRecord>;

  /** What is written on it, on its own. Its metadata stays as it is. */
  setBody(article: AboutArticle): Promise<AboutRecord>;
}

/** The site's connect page, which is one row: read and changed. */
export interface ConnectProvider {
  fetch(): Promise<ConnectRecord>;

  /**
   * Its metadata: the title and description it opens with, and how to find
   * and reach the church. Its body stays.
   */
  update(body: ConnectBody): Promise<ConnectRecord>;

  /** What is written on it, on its own. Its metadata stays as it is. */
  setBody(article: ConnectArticle): Promise<ConnectRecord>;
}

/**
 * How the site looks over what its theme says, which is one row: read and
 * changed, and neither added nor removed.
 */
export interface AppearanceProvider {
  fetch(): Promise<AppearanceRecord>;

  /**
   * The seeds and the modifiers, replaced: what the body leaves out goes
   * back to the theme's own. The patch the site applies is made from the
   * seeds here, and written with them, so the two never part.
   */
  update(body: AppearanceBody): Promise<AppearanceRecord>;
}
