import { describe, expect, it } from "vitest";

import {
  connectDocument,
  homeDocument,
  pageDocument,
} from "../../src/models/document";

const CHILDREN = [
  {
    type: "element",
    tagName: "h2",
    properties: { id: "our-vision" },
    children: [{ type: "text", value: "Our Vision" }],
  },
];

const document = (matter: object, children: unknown[] = []) => ({
  type: "root",
  data: { matter },
  children,
});

const HERO = {
  heading: "Discover God’s **Love, Grace & Truth**",
  description: "Join us.",
  action: "Learn More",
  link: "/about-us",
};

describe("pageDocument", () => {
  it("is the tree of what is written, under a title and a description", () => {
    const about = document(
      { title: "About Us", description: "Who we are." },
      CHILDREN,
    );
    expect(pageDocument.parse(about)).toEqual(about);
  });

  it("stands with nothing written on it", () => {
    const bare = document({ title: "Membership" });
    expect(pageDocument.parse(bare)).toEqual(bare);
  });

  it("is not a tree alone: a page has a title", () => {
    expect(
      pageDocument.safeParse({ type: "root", children: CHILDREN }).success,
    ).toBe(false);
    expect(pageDocument.safeParse(document({})).success).toBe(false);
  });

  it("carries no more front matter than a page's own", () => {
    expect(pageDocument.parse(document({ title: "Home", hero: HERO }))).toEqual(
      document({ title: "Home" }),
    );
  });
});

describe("homeDocument", () => {
  it("carries the hero the home page opens with", () => {
    const home = document({ title: "Home", hero: HERO }, CHILDREN);
    expect(homeDocument.parse(home)).toEqual(home);
  });

  it("is not the home page's without a hero", () => {
    expect(homeDocument.safeParse(document({ title: "Home" })).success).toBe(
      false,
    );
  });
});

describe("connectDocument", () => {
  it("carries how to find and reach the church", () => {
    const connect = document({
      title: "Connect",
      address: "2255 Pillsbury Road, Chico, California 95926",
      phone: "530-892-0521",
    });
    expect(connectDocument.parse(connect)).toEqual(connect);
  });

  it("is not the connect page's without an address", () => {
    expect(
      connectDocument.safeParse(document({ title: "Connect" })).success,
    ).toBe(false);
  });
});
