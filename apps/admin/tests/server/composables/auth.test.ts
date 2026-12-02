import { afterEach, describe, expect, it, vi } from "vitest";

import { isRole, isScope, roles, scopes } from "@bbf/patents";
import { service } from "@bbf/nuxt/testing/bezoar";
import { bridge, schema } from "~~/server/composables/auth";
import { requiredScope } from "~~/server/utils/auth";

vi.mock("nitropack/runtime", () => ({ useRuntimeConfig: () => ({}) }));

const ISSUER = "https://accounts.google.com";

const SUB = "104958204857204857204";

const ID = "6f1d2c3b-4a59-4e68-9f70-8a1b2c3d4e5f";

const CLAIMS = {
  iss: ISSUER,
  aud: "client",
  iat: 1_790_000_000,
  exp: 1_790_003_600,
  sub: SUB,
  email: "pastor@example.com",
  email_verified: true,
  name: "Pastor Name",
  picture: "https://example.com/pastor.jpg",
};

/* What an editor holds, as the roles seed of the database grants it. */
const EDITOR = scopes.filter((scope) => !/^(users|roles):/.test(scope));

const USER = {
  id: ID,
  email: "pastor@example.com",
  name: "Pastor Name" as string | null,
  picture: null as string | null,
  meta: {} as unknown,
  disabled_at: null as Date | null,
  created_at: new Date("2026-10-17T18:00:00Z"),
  updated_at: new Date("2026-10-17T18:00:00Z"),
  roles: ["editor"],
  scopes: [...EDITOR] as string[],
};

const found = vi.fn(
  async (_: { issuer: string; subject: string }) => null as typeof USER | null,
);
const claim = vi.fn(async (_: object) => null as { user_id: string } | null);
const update = vi.fn(async (_: object) => null as typeof USER | null);

Object.assign(service, {
  identities: { user: { first: found }, claim: { first: claim } },
  users: { update: { first: update } },
});

afterEach(() => {
  found.mockReset().mockResolvedValue(null);
  claim.mockReset().mockResolvedValue(null);
  update.mockReset().mockResolvedValue(null);
});

describe("the contract", () => {
  it("names the two roles the database seeds, and the scopes they grant", () => {
    expect(roles).toEqual(["admin", "editor"]);
    expect(USER.roles.every(isRole)).toBe(true);
    expect(EDITOR.every(isScope)).toBe(true);
    expect(EDITOR).not.toContain("users:write");
    expect(EDITOR).not.toContain("roles:write");
    expect(EDITOR).toContain("views:read");
    expect(EDITOR).toContain("views:write");
  });
});

describe("bridge", () => {
  it("grants a bound user the roles and the scopes the database holds for them", async () => {
    found.mockResolvedValue(USER);
    const user = await bridge(CLAIMS);
    expect(found).toHaveBeenCalledWith({ issuer: ISSUER, subject: SUB });
    expect(claim).not.toHaveBeenCalled();
    expect(user).toMatchObject({
      sub: SUB,
      email: "pastor@example.com",
      roles: ["editor"],
      scopes: EDITOR,
    });
    expect(schema.check.user(user)).toBe(true);
  });

  it("carries no role and no scope the contract does not name", async () => {
    found.mockResolvedValue({
      ...USER,
      roles: ["editor", "treasurer"],
      scopes: ["people:read", "hymns:write"],
    });
    const user = await bridge(CLAIMS);
    expect(user).toMatchObject({ roles: ["editor"], scopes: ["people:read"] });
    expect(schema.check.user(user)).toBe(true);
  });

  it("binds a user added by email on their first sign-in, and names them as Google does", async () => {
    claim.mockResolvedValue({ user_id: ID });
    update.mockResolvedValue({
      ...USER,
      roles: ["admin"],
      scopes: [...scopes],
    });
    const user = await bridge(CLAIMS);
    expect(claim).toHaveBeenCalledWith({
      issuer: ISSUER,
      subject: SUB,
      email: "pastor@example.com",
      meta: {
        email: "pastor@example.com",
        name: "Pastor Name",
        picture: "https://example.com/pastor.jpg",
      },
    });
    expect(update).toHaveBeenCalledWith({
      id: ID,
      email: "pastor@example.com",
      name: "Pastor Name",
      picture: "https://example.com/pastor.jpg",
    });
    expect(user).toMatchObject({ roles: ["admin"], scopes });
  });

  it("binds no one by an email Google has not verified", async () => {
    const user = await bridge({ ...CLAIMS, email_verified: false });
    expect(claim).not.toHaveBeenCalled();
    expect(user).toMatchObject({ roles: [], scopes: [] });
  });

  it("signs a stranger in with no grants", async () => {
    const user = await bridge(CLAIMS);
    expect(update).not.toHaveBeenCalled();
    expect(user).toMatchObject({ sub: SUB, roles: [], scopes: [] });
    expect(schema.check.user(user)).toBe(true);
  });

  it("grants a user who has been shut out nothing", async () => {
    found.mockResolvedValue({ ...USER, disabled_at: new Date() });
    const user = await bridge(CLAIMS);
    expect(user).toMatchObject({ sub: SUB, roles: [], scopes: [] });
  });
});

describe("requiredScope", () => {
  it("reads with a GET and writes with anything else", () => {
    expect(requiredScope("/api/people", "GET")).toBe("people:read");
    expect(requiredScope("/api/people/3", "HEAD")).toBe("people:read");
    expect(requiredScope("/api/people", "POST")).toBe("people:write");
    expect(requiredScope("/api/events/3", "PUT")).toBe("events:write");
    expect(requiredScope("/api/events/3", "DELETE")).toBe("events:write");
    expect(requiredScope("/api/sermons", "GET")).toBe("sermons:read");
    expect(requiredScope("/api/sermons/sync", "POST")).toBe("sermons:write");
    expect(requiredScope("/api/sermons/3/status", "PATCH")).toBe(
      "sermons:write",
    );
    expect(requiredScope("/api/content", "GET")).toBe("content:read");
    expect(requiredScope("/api/content/3/body", "PATCH")).toBe("content:write");
    expect(requiredScope("/api/site/home", "GET")).toBe("site:read");
    expect(requiredScope("/api/site/about/body", "PATCH")).toBe("site:write");
    expect(requiredScope("/api/views/people", "GET")).toBe("views:read");
    expect(requiredScope("/api/views/people/0b1f4c4e", "PUT")).toBe(
      "views:write",
    );
  });

  it("needs a scope nobody holds for records the contract does not name", () => {
    expect(requiredScope("/api/hymns", "GET")).toBeUndefined();
    expect(requiredScope("/api", "GET")).toBeUndefined();
    expect(requiredScope("/people", "GET")).toBeUndefined();
  });
});
