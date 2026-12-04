import { beforeEach, describe, expect, it, vi } from "vitest";

import { setAppConfig, setRoutePath, useHead } from "#imports";
import EventArticle from "~/components/EventArticle.vue";
import Page from "~/pages/events/[event].vue";
import { element } from "#test/support/content";
import { mountSuspended } from "@bbf/nuxt/testing/mount";

const WORSHIP = {
  title: "Worship Service",
  slug: "worship-service",
  day: "sunday",
  start: "10:00",
};
const PRAYER = {
  title: "Reunión de Oración",
  slug: "prayer-meeting",
  day: "thursday",
  start: "10:00",
};
const DINNER = {
  title: "Harvest Dinner",
  slug: "harvest-dinner",
  date: "2026-10-14",
  start: "17:30",
};

const EVENTS = [WORSHIP, PRAYER, DINNER];

const WRITTEN = {
  type: "root",
  children: [element("p", {}, "We gather to worship.")],
};

/** The events as the API serves each on its own: what is written, with it. */
const DETAILS: Record<string, object> = {
  "worship-service": {
    ...WORSHIP,
    summary: "We gather on Sunday morning.",
    body: WRITTEN,
  },
  "harvest-dinner": DINNER,
};

/** The API: the list of the events, and each of them by its slug. */
const serve = async (address: string) => {
  if (address === "/api/web/events") return EVENTS;
  const event = DETAILS[address.slice("/api/web/events/".length)];
  if (event === undefined) {
    throw Object.assign(new Error("Event not found"), { status: 404 });
  }
  return event;
};

const mountPage = async (path: string) => {
  vi.stubGlobal("$fetch", vi.fn(serve));
  setRoutePath(path);
  return mountSuspended(Page);
};

beforeEach(() => {
  setAppConfig({
    contact: { address: "1 Test Street", phone: "555", email: "o@e.org" },
    events: { image: "/images/church.jpg" },
  });
});

describe("event page", () => {
  it("hands the article the event its address names, and what is written about it", async () => {
    const { wrapper } = await mountPage("/events/worship-service");
    expect(wrapper.findComponent(EventArticle).props()).toEqual({
      event: WORSHIP,
      page: {
        title: "Worship Service",
        description: "We gather on Sunday morning.",
        body: WRITTEN,
      },
    });
  });

  it("finds an event the list has and the API no longer serves on its own, with no page", async () => {
    const { wrapper } = await mountPage("/events/prayer-meeting");
    expect(wrapper.findComponent(EventArticle).props()).toEqual({
      event: PRAYER,
      page: null,
    });
  });

  it("titles the document after the event, with a page of its own or none", async () => {
    await mountPage("/events/worship-service");
    expect(useHead.mock.calls[0]![0]()).toEqual({ title: "Worship Service" });

    useHead.mockClear();
    await mountPage("/events/harvest-dinner");
    expect(useHead.mock.calls[0]![0]()).toEqual({ title: "Harvest Dinner" });

    useHead.mockClear();
    await mountPage("/events/prayer-meeting");
    expect(useHead.mock.calls[0]![0]()).toEqual({
      title: "Reunión de Oración",
    });

    useHead.mockClear();
    await mountPage("/events/harvest-dinner");
    expect(useHead.mock.calls[0]![0]()).toEqual({ title: "Harvest Dinner" });
  });

  it("throws a 404 when no event has the slug", async () => {
    const { wrapper, error } = await mountPage("/events/nope");
    expect(error).toMatchObject({
      statusCode: 404,
      message: "Page not found",
    });
    expect(wrapper.findComponent(EventArticle).exists()).toBe(false);
  });

  it("throws a 404 when the events cannot be read", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    setRoutePath("/events/worship-service");
    const { error } = await mountSuspended(Page);
    expect(error).toMatchObject({ statusCode: 404 });
  });
});
