import type { Contract, User } from "@bbf/patents/config";
import type { GoogleClaims } from "@letters-patent/google";
import type { Bridge } from "letters-patent/sdk";
import type { H3Event } from "h3";

import { isRole, isScope } from "@bbf/patents";
import config from "@bbf/patents/config";
import { issuer as google } from "@bbf/patents/issuers/google";
import { createGoogleProvider } from "@letters-patent/google";
import { defineSchema } from "letters-patent";
import { defineState } from "letters-patent/sdk";
import { createError, getRequestURL } from "h3";
import { useRuntimeConfig } from "nitropack/runtime";

import { AUTH_PREFIX } from "~~/server/constants/auth";
import { requiredScope } from "~~/server/utils/auth";
import { useDatabase } from "#layers/bbf/server/composables/database";

export const schema = defineSchema<Contract>(config.contract);

/**
 * Who issues the identities the admin signs in with: Google, under the
 * name its discovery document gives itself.
 */
const ISSUER = google.issuer;

/**
 * The user Google's subject signs in as, with the roles they hold and the
 * scopes those come to. One added by their email is bound to the subject
 * the first time they sign in, by an email Google has verified, and is
 * then known by the name and the picture Google has for them. No one for
 * a stranger, and no one for a user who has been shut out.
 */
const signedIn = async (claims: GoogleClaims) => {
  const db = useDatabase();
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
 * Answers with the user as the database holds them now, and refuses whoever
 * Google vouches for and the database does not have: a stranger, or a user
 * shut out since. The id of the user's own row is the contract's `user_id`.
 */
export const bridge: Bridge<GoogleClaims, Contract> = async (claims) => {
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
    // What the database holds is the site's to say; the session carries
    // of it what the contract names.
    scopes: user.scopes.filter(isScope),
    roles: user.roles.filter(isRole),
    meta: { user_id: user.id },
  };
};

export const useAuthentication = () => {
  const provider = (event: H3Event) => {
    const { google, sessionSecret } = useRuntimeConfig(event);
    return createGoogleProvider(
      schema,
      {
        event,
        clientId: google.clientId,
        clientSecret: google.clientSecret,
        // The OAuth client must list this URI as a redirect URI.
        redirectUri: `${getRequestURL(event).origin}${AUTH_PREFIX}/callback`,
        secret: sessionSecret,
      },
      bridge,
    );
  };

  const user = async (event: H3Event): Promise<User | null> => {
    const state = defineState(schema);
    await provider(event).resolve(state, schema);
    return state.current;
  };

  const authorize = async (event: H3Event): Promise<void> => {
    const signedIn = await user(event);
    if (signedIn === null) {
      throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
    }
    const scope = requiredScope(getRequestURL(event).pathname, event.method);
    if (scope === undefined || !signedIn.scopes?.includes(scope)) {
      throw createError({ statusCode: 403, statusMessage: "Forbidden" });
    }
  };

  /**
   * Who is signed in, by the id of their user: what is a user's own, their
   * saved views, is kept under it. A request with no one signed in is
   * refused, as is one from whoever signed in and is no user.
   */
  const account = async (event: H3Event): Promise<string> => {
    const signedIn = await user(event);
    if (signedIn === null) {
      throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
    }
    const found = await useDatabase().identities.user.first({
      issuer: ISSUER,
      subject: signedIn.sub,
    });
    if (found === null || found.disabled_at !== null) {
      throw createError({ statusCode: 403, statusMessage: "Forbidden" });
    }
    return found.id;
  };

  return { provider, user, account, authorize };
};
