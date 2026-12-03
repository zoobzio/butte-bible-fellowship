import type { AdminDatabase } from "@bbf/operations/types";
import type { Contract } from "@bbf/patents/config";
import type { GoogleClaims } from "@letters-patent/google";
import type { EventHandler, H3Event } from "h3";
import type { Provider } from "letters-patent/sdk";
import type { Caller } from "open-apiary";
import type { Config } from "./config";

import { isRole, isScope } from "@bbf/patents";
import config from "@bbf/patents/config";
import { issuer as google } from "@bbf/patents/issuers/google";
import { DEFAULT_COOKIE, createGoogleProvider } from "@letters-patent/google";
import { defineAuthHandlers, defineSession } from "@letters-patent/h3";
import { getCookie, getRequestURL } from "h3";
import { defineSchema } from "letters-patent";

export const schema = defineSchema<Contract>(config.contract);

/**
 * Who issues the identities the admin signs in with: Google, under the
 * name its discovery document gives itself.
 */
const ISSUER = google.issuer;

/** A user of the admin, as the database holds them with what they may do. */
type SignedIn = NonNullable<
  Awaited<ReturnType<AdminDatabase["identities"]["user"]["first"]>>
>;

/** What the server's sign-in is made over. */
export interface AuthOptions {
  /** The database, as the `admin` role: the users, and how each signs in. */
  db: AdminDatabase;

  /** The path the sign-in is served under, such as `/api/auth`. */
  prefix: string;

  config: Pick<Config, "google" | "sessionSecret" | "origin">;
}

/**
 * The sign-in of the admin, which the server owns: it runs before there is
 * a caller to authorize, so no endpoint of the API holds it. `handler`
 * serves the session, the login, Google's callback and the logout, under
 * its prefix; `caller` says who a request to the API is from.
 */
export interface Auth {
  provider: (event: H3Event) => Provider<Contract>;
  handler: EventHandler;
  caller: (event: H3Event) => Promise<Caller | undefined>;
}

export const makeAuth = ({ db, prefix, config }: AuthOptions): Auth => {
  /**
   * The user Google's subject signs in as, with the roles they hold and the
   * scopes those come to. One added by their email is bound to the subject
   * the first time they sign in, by an email Google has verified, and is
   * then known by the name and the picture Google has for them. No one for
   * a stranger, and no one for a user who has been shut out.
   */
  const signedIn = async (claims: GoogleClaims): Promise<SignedIn | null> => {
    const identity = { issuer: ISSUER, subject: claims.sub };
    let user = await db.identities.user.first(identity);
    if (user === null && claims.email !== undefined && claims.email_verified) {
      const claimed = await db.identities.claim.first({
        ...identity,
        email: claims.email,
        meta: {
          email: claims.email,
          ...(claims.name === undefined ? {} : { name: claims.name }),
          ...(claims.picture === undefined ? {} : { picture: claims.picture }),
        },
      });
      if (claimed !== null) {
        user = await db.users.update.first({
          id: claimed.user_id,
          email: claims.email,
          name: claims.name ?? null,
          picture: claims.picture ?? null,
        });
      }
    }
    return user === null || user.disabled_at !== null ? null : user;
  };

  /**
   * The provider of a request. Its bridge answers with the user as the
   * database holds them now, and refuses whoever Google vouches for and
   * the database does not have: a stranger, or a user shut out since. The
   * id of the user's own row travels as the `user_id` of the contract.
   */
  const provider = (event: H3Event): Provider<Contract> => {
    const origin = config.origin ?? getRequestURL(event).origin;
    return createGoogleProvider(
      schema,
      {
        event,
        clientId: config.google.clientId,
        clientSecret: config.google.clientSecret,
        // The OAuth client must list this URI as a redirect URI.
        redirectUri: `${origin}${prefix}/callback`,
        secret: config.sessionSecret,
      },
      async (claims) => {
        const user = await signedIn(claims);
        if (user === null) return null;
        return {
          sub: claims.sub,
          ...(claims.email === undefined ? {} : { email: claims.email }),
          ...(claims.email_verified === undefined
            ? {}
            : { email_verified: claims.email_verified }),
          ...(claims.name === undefined ? {} : { name: claims.name }),
          ...(claims.picture === undefined ? {} : { picture: claims.picture }),
          // What the database holds is the site's to say; the session
          // carries of it what the contract names.
          scopes: user.scopes.filter(isScope),
          roles: user.roles.filter(isRole),
          meta: { user_id: user.id },
        };
      },
    );
  };

  const session = defineSession(schema, provider);

  /**
   * Who a request is from: the user of its session, by the id of their
   * row, with the scopes the database holds for them now. A request with
   * no session, or with the session of one refused since, has no caller:
   * an endpoint that requires one answers 401. A request that carries no
   * session is not looked into: the site's reads, which ask for no caller,
   * cost no read of the users.
   */
  const caller = async (event: H3Event): Promise<Caller | undefined> => {
    if (getCookie(event, DEFAULT_COOKIE) === undefined) return undefined;
    const user = await session(event);
    return user === null
      ? undefined
      : { scopes: user.scopes ?? [], user: user.meta.user_id };
  };

  return { provider, caller, handler: defineAuthHandlers(schema, provider) };
};
