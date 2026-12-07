import type { Database } from "@zoobzio/operations/types";
import type { Resolver } from "open-apiary";

import { DatabaseContract } from "@zoobzio/operations/contracts";

import { ConnectionContract } from "../contracts/connection";

/**
 * The database of the preset: the users of the admin, how each signs in,
 * their saved views, and the pages of the site, read and written as the
 * `admin` role.
 */
export default class AdminUsers implements Database {
  static readonly contract = DatabaseContract;

  readonly users: Database["users"];
  readonly identities: Database["identities"];
  readonly views: Database["views"];
  readonly pages: Database["pages"];

  constructor(ctx: Resolver) {
    const { admin } = ctx.resolve(ConnectionContract);
    this.users = admin.users;
    this.identities = admin.identities;
    this.views = admin.views;
    this.pages = admin.pages;
  }
}
