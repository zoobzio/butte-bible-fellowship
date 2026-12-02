import type {
  PersonBio,
  PersonBody,
  PersonListing,
  PersonQuery,
  PersonRecord,
} from "@bbf/schema/types";

/**
 * The people of the church, as the admin keeps them. A person comes back
 * as the API answers with them, and one who is not there is a
 * `PersonNotFound`, so an endpoint returns what a method does.
 */
export interface PeopleProvider {
  /**
   * One page of the search, and how many people the whole search holds,
   * with the mark the people stand at as its `since`. Asked with that mark
   * again, and no one added, changed or removed since, nothing: the page
   * the asker holds still stands, and is not read again.
   */
  list(query: PersonQuery): Promise<PersonListing | null>;

  /** @throws PersonNotFound when no person has the id. */
  fetch(id: number): Promise<PersonRecord>;

  create(body: PersonBody): Promise<PersonRecord>;

  /** @throws PersonNotFound when no person has the id. */
  update(id: number, body: PersonBody): Promise<PersonRecord>;

  /**
   * A person's bio, written on its own: the tree, or none when the body
   * leaves it out. Their details and their photo stay as they are.
   *
   * @throws PersonNotFound when no person has the id.
   */
  setBio(id: number, body: PersonBio): Promise<PersonRecord>;

  /**
   * A person's photo, kept in the store and the person pointed at it. The
   * photo they had is dropped once nothing shows it.
   *
   * @throws PersonNotFound when no person has the id.
   */
  setAvatar(id: number, file: File): Promise<PersonRecord>;

  /** @throws PersonNotFound when no person has the id. */
  clearAvatar(id: number): Promise<PersonRecord>;

  /**
   * Removes a person, and drops the photo they had from the store.
   *
   * @throws PersonNotFound when no person has the id.
   */
  remove(id: number): Promise<void>;
}
