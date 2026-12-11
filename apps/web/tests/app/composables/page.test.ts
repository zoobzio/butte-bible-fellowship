import { afterEach, describe, expect, it, vi } from "vitest";

import { requestedDocuments, setContentPages, setRoutePath } from "#imports";
import { useConnectPage, useEventPage } from "~/composables/page";
import { document, element } from "#test/support/content";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useConnectPage", () => {
  it("resolves the connect page, whatever the route: how to reach the church with its front matter, and its body", async () => {
    const matter = {
      title: "Connect",
      address: "1 Test Street, Testville",
      phone: "555-010-0100",
      hours: "Friday: 9am–noon",
    };
    const connect = document({ ...matter, image: "/no.jpg" });
    setContentPages({ "/connect": connect });
    setRoutePath("/");
    const { data } = await useConnectPage();
    expect(requestedDocuments).toEqual(["/api/web/site/connect"]);
    expect(data.value).toEqual({ ...matter, body: connect });
  });

  it("resolves to null when there is no such page", async () => {
    const { data } = await useConnectPage();
    expect(data.value).toBeNull();
  });

  it("refuses a connect page with no address", async () => {
    setContentPages({ "/connect": document({ title: "Connect" }) });
    await expect(useConnectPage()).rejects.toThrow();
  });
});

describe("useEventPage", () => {
  const BODY = { type: "root", children: [element("p", {}, "We gather.")] };

  const EVENT = {
    slug: "worship-service",
    title: "Worship Service",
    summary: "We gather on Sunday morning.",
    image: "https://cdn.example.com/events/worship-service.jpg",
    day: "sunday",
    start: "10:00",
    body: BODY,
  };

  /** The API with the one event, by its slug, and no other. */
  const serve = (event: object = EVENT) => {
    const fetch = vi.fn(async (address: string) => {
      if (address === "/api/web/events/worship-service") return event;
      throw Object.assign(new Error("Event not found"), { status: 404 });
    });
    vi.stubGlobal("$fetch", fetch);
    return fetch;
  };

  it("resolves the page of the event the route ends in: what is written about it, under its title, summary and picture", async () => {
    const fetch = serve();
    setRoutePath("/events/worship-service");
    const { data } = await useEventPage();
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/web/events/worship-service",
      {},
    );
    expect(data.value).toEqual({
      title: "Worship Service",
      description: "We gather on Sunday morning.",
      image: "https://cdn.example.com/events/worship-service.jpg",
      body: BODY,
    });
  });

  it("resolves the page of the event a component names, whatever the route", async () => {
    serve();
    setRoutePath("/");
    const { data } = await useEventPage("/events/worship-service");
    expect(data.value).toMatchObject({ title: "Worship Service" });
  });

  it("is a page with nothing written for an event nothing is written about", async () => {
    serve({
      slug: "worship-service",
      title: "Worship Service",
      day: "sunday",
      start: "10:00",
    });
    setRoutePath("/events/worship-service");
    const { data } = await useEventPage();
    expect(data.value).toEqual({
      title: "Worship Service",
      body: { type: "root", children: [] },
    });
  });

  it("resolves to null for a slug no event goes by", async () => {
    serve();
    setRoutePath("/events/nope");
    const { data } = await useEventPage();
    expect(data.value).toBeNull();
  });

  it("resolves a path that ends in no slug to null, and asks the API for nothing", async () => {
    const fetch = serve();
    setRoutePath("/events/Not_A_Slug");
    const { data } = await useEventPage();
    expect(data.value).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fails for an event that cannot be read: it is not one that is not there", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    setRoutePath("/events/worship-service");
    await expect(useEventPage()).rejects.toThrow();
  });
});
