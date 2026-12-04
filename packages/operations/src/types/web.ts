import type {
  Appearance,
  ChurchEvent,
  ConnectDocument,
  HomeDocument,
  PageDocument,
  Sermon,
  StaffMember,
} from "@bbf/schema/types";

/**
 * What the site reads of the church's records: what is published, and of
 * each record what the site shows. Every read runs as the `web` role, so
 * the database holds it to that whatever is asked.
 */
export interface SiteProvider {
  /**
   * How the site looks over what its theme says: the overrides of the
   * theme's tokens and the modifiers a visitor starts with, as they were
   * stored. Nothing over the theme when the table holds no row.
   */
  appearance(): Promise<Appearance>;

  /** The events held from a day on: today, in the church's time zone, when none is given. */
  events(from?: string): Promise<ChurchEvent[]>;

  /** @throws EventNotFound when no event goes by the slug. */
  event(slug: string): Promise<ChurchEvent>;

  /** The latest sermons published, as many as asked for. */
  sermons(limit: number): Promise<Sermon[]>;

  /** @throws SermonNotFound when no published sermon goes by the slug. */
  sermon(slug: string): Promise<Sermon>;

  /** Those who serve the church, as the site lists them. */
  staff(): Promise<StaffMember[]>;

  /**
   * The home page as the document the site renders: its hero in its front
   * matter, over what is written under it.
   *
   * @throws NotFoundException when its row is missing.
   */
  home(): Promise<HomeDocument>;

  /**
   * About Us as the document the site renders.
   *
   * @throws NotFoundException when its row is missing.
   */
  about(): Promise<PageDocument>;

  /**
   * The connect page as the document the site renders: how to find and
   * reach the church in its front matter.
   *
   * @throws NotFoundException when its row is missing.
   */
  connect(): Promise<ConnectDocument>;

  /**
   * A page written in the admin, as the document the site renders.
   *
   * @throws ContentNotFound when no page goes by the slug.
   */
  page(slug: string): Promise<PageDocument>;
}
