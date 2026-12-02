import type { Scope } from "@bbf/patents";

/**
 * The scopes `withScopes` takes: those of `@bbf/patents`, and no other. The
 * `scopes` of `apiary.config.ts` hold the endpoints of the preset to the
 * same list, at the build.
 */
declare module "open-apiary" {
  interface Vocabulary {
    scope: Scope;
  }
}
