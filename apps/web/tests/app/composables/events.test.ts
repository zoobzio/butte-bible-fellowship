import { afterEach, describe, expect, it, vi } from "vitest";

import { nextTick, ref } from "vue";

import type { PageItem } from "~/types/page";

import type { ChurchEvent } from "@bbf/schema/types";

import {
  requestedDocuments,
  setAppConfig,
  setLocale,
  setRoutePath,
} from "#imports";
import {
  useEventDate,
  useEventDays,
  useEventDetails,
  useEventLink,
  useEventListing,
  useEvent,
  useEventArticle,
  useEvents,
  useEventsHeldOn,
  useEventTime,
} from "~/composables/events";
import { document } from "#test/support/content";
import { withSetup } from "@bbf/nuxt/testing/mount";

const WORSHIP: ChurchEvent = {
  title: "Worship Service",
  slug: "worship-service",
  day: "sunday",
  start: "10:00",
  end: "11:30",
};

const SCHOOL: ChurchEvent = {
  title: "Sunday School",
  slug: "sunday-school",
  day: "sunday",
  start: "08:45",
  end: "09:30",
};

const DINNER: ChurchEvent = {
  title: "Harvest Dinner",
  slug: "harvest-dinner",
  date: "2026-10-24",
  start: "17:30",
};

const OPEN_HOUSE: ChurchEvent = {
  title: "Open House",
  slug: "open-house",
  start: "all day",
};

afterEach(() => {
  vi.useRealTimers();
});

describe("useEventTime", () => {
  const said = (start: string, end?: string) =>
    withSetup(useEventTime).result({ title: "Event", start, end });

  it("says when an event starts, on the reader's clock", () => {
    expect(said("17:30")).toBe("5:30 PM");
  });

  it("says an event's start and end as one range", () => {
    expect(said("10:00", "11:30")).toBe("10:00 – 11:30 AM");
  });

  it("says only the start when the end cannot be read", () => {
    expect(said("10:00", "late")).toBe("10:00 AM");
  });

  it("has nothing to say when the start cannot be read", () => {
    expect(said("all day")).toBeUndefined();
  });

  it("says the time as the reader's language writes it", () => {
    setLocale("es");
    expect(said("17:30")).toBe(
      new Intl.DateTimeFormat("es", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
      })
        .format(new Date(17.5 * 60 * 60 * 1000))
        .replace(/\s/g, " "),
    );
  });

  it("spaces a time with plain spaces only, wherever it is rendered", () => {
    expect(said("10:00", "11:30")).not.toMatch(/[^\S ]/);
    expect(said("17:30")).not.toMatch(/[^\S ]/);
  });
});

describe("useEventDays", () => {
  const said = (event: Partial<ChurchEvent>) =>
    withSetup(useEventDays).result({
      title: "Event",
      start: "10:00",
      ...event,
    });

  it("says the one date of an event held once", () => {
    expect(said({ date: "2026-10-14" })).toBe("Wednesday, October 14");
  });

  it("says the day of the week an event repeats on", () => {
    expect(said({ day: "sunday" })).toBe("Every Sunday");
    expect(said({ day: "saturday" })).toBe("Every Saturday");
  });

  it("says which of the month's weeks an event is held in, in their order", () => {
    expect(said({ day: "tuesday", weeks: [3, 1] })).toBe(
      "Every first and third Tuesday",
    );
    expect(said({ day: "friday", weeks: [2] })).toBe("Every second Friday");
  });

  it("says an event with no weeks named is held every week", () => {
    expect(said({ day: "thursday", weeks: [] })).toBe("Every Thursday");
  });

  it("says the date of an event that has a day as well", () => {
    expect(said({ date: "2026-10-14", day: "sunday" })).toBe(
      "Wednesday, October 14",
    );
  });

  it("has nothing to say of an event with neither a date nor a day", () => {
    expect(said({})).toBeUndefined();
  });

  it("names the date and the day as the reader's language does", () => {
    setLocale("es");
    expect(said({ date: "2026-10-14" })).toBe(
      new Intl.DateTimeFormat("es", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date("2026-10-14T00:00:00Z")),
    );
    expect(said({ day: "sunday" })).toContain("domingo");
  });
});

describe("useEventDate", () => {
  it("says a date as the options ask, in the reader's language", () => {
    const { result } = withSetup(() =>
      useEventDate({ weekday: "long", month: "long", day: "numeric" }),
    );
    expect(result("2026-10-14")).toBe("Wednesday, October 14");
    setLocale("es");
    expect(result("2026-10-14")).toBe("miércoles, 14 de octubre");
  });

  it("reads a date where it was written, whatever the clock's zone", () => {
    const { result } = withSetup(() => useEventDate({ day: "numeric" }));
    expect(result("2026-10-01")).toBe("1");
    expect(result("2026-10-31")).toBe("31");
  });
});

describe("useEventLink", () => {
  const linked = (event: ChurchEvent) => withSetup(useEventLink).result(event);

  it("is the way to the event's page, by its slug or its title", () => {
    expect(linked(WORSHIP)).toBe("/events/worship-service");
    expect(linked({ title: "Men’s Breakfast & Bible Study", start: "x" })).toBe(
      "/events/mens-breakfast-bible-study",
    );
  });
});

describe("useEventListing", () => {
  it("sets each event as a list does, in the order handed", () => {
    const { result } = withSetup(() =>
      useEventListing([WORSHIP, DINNER, OPEN_HOUSE]),
    );
    expect(result.value).toEqual([
      {
        title: "Worship Service",
        time: "10:00 – 11:30 AM",
        to: "/events/worship-service",
      },
      {
        title: "Harvest Dinner",
        time: "5:30 PM",
        to: "/events/harvest-dinner",
      },
      {
        title: "Open House",
        time: undefined,
        to: "/events/open-house",
      },
    ]);
  });

  it("follows the events it was handed", async () => {
    const events = ref<ChurchEvent[]>([]);
    const { result } = withSetup(() => useEventListing(events));
    expect(result.value).toEqual([]);
    events.value = [DINNER];
    await nextTick();
    expect(result.value.map((event) => event.title)).toEqual([
      "Harvest Dinner",
    ]);
  });

  it("writes the time in the reader's language", () => {
    setLocale("es");
    const { result } = withSetup(() => useEventListing([DINNER]));
    expect(result.value[0]!.time).toBe("17:30");
    expect(result.value[0]!.to).toBe("/events/harvest-dinner");
  });
});

describe("useEventDetails", () => {
  const CONTACT = {
    address: "1 Test Street, Testville",
    phone: "555-010-0199",
    email: "office@example.org",
  };

  const details = (event: ChurchEvent) => {
    setAppConfig({ contact: CONTACT });
    const { result } = withSetup(() => useEventDetails(event));
    return {
      when: result.when.value,
      where: result.where.value,
      questions: result.questions.value,
    };
  };

  it("says when the event is held, its days and then its time", () => {
    expect(details(WORSHIP).when).toEqual(["Every Sunday", "10:00 – 11:30 AM"]);
  });

  it("says only as much of when as the event does", () => {
    expect(details({ ...OPEN_HOUSE, day: "saturday" }).when).toEqual([
      "Every Saturday",
    ]);
    expect(details(OPEN_HOUSE).when).toEqual([]);
  });

  it("holds the event at the church", () => {
    expect(details(WORSHIP).where).toBe("1 Test Street, Testville");
    expect(details(DINNER).where).toBe("1 Test Street, Testville");
  });

  it("gives the office's phone to call and email to write to", () => {
    expect(details(WORSHIP).questions).toEqual([
      { text: "555-010-0199", href: "tel:5550100199" },
      { text: "office@example.org", href: "mailto:office@example.org" },
    ]);
  });

  it("follows the event it was handed", async () => {
    setAppConfig({ contact: CONTACT });
    const event = ref<ChurchEvent>(WORSHIP);
    const { result } = withSetup(() => useEventDetails(event));
    event.value = DINNER;
    await nextTick();
    expect(result.when.value[0]).toBe("Saturday, October 24");
  });
});

/** The API listing the events given, or away when there are none to give. */
const listEvents = (events?: unknown) => {
  const fetch = vi.fn(async () => {
    if (events === undefined) throw new Error("The server is away.");
    return events;
  });
  vi.stubGlobal("$fetch", fetch);
  return fetch;
};

describe("useEvents", () => {
  it("reads the events from the API, whichever page asks, and no page of content", async () => {
    const fetch = listEvents([WORSHIP]);
    setRoutePath("/connect");
    const events = await useEvents();
    expect(events.value).toEqual([WORSHIP]);
    expect(fetch).toHaveBeenCalledWith("/api/web/events", {});
    expect(requestedDocuments).toEqual([]);
  });

  it("has none when the events cannot be read, the API lists none, or what it lists is no event", async () => {
    setRoutePath("/");
    listEvents();
    expect((await useEvents()).value).toEqual([]);
    listEvents([]);
    expect((await useEvents()).value).toEqual([]);
    listEvents([{ title: "No slug, no start" }]);
    expect((await useEvents()).value).toEqual([]);
  });
});

describe("useEventsHeldOn", () => {
  const PRAYER: ChurchEvent = {
    title: "Prayer Meeting",
    day: "thursday",
    start: "10:00",
  };
  const SUNDAY_DINNER: ChurchEvent = { ...DINNER, date: "2026-10-18" };

  it("is what repeats on a day of the week, from the earliest start", () => {
    const { result } = withSetup(() =>
      useEventsHeldOn([PRAYER, SUNDAY_DINNER, WORSHIP, SCHOOL], "sunday"),
    );
    expect(result.value).toEqual([SCHOOL, WORSHIP]);
  });

  it("follows the events and the day it was handed", async () => {
    const events = ref<ChurchEvent[]>([WORSHIP, PRAYER]);
    const day = ref<"sunday" | "thursday">("sunday");
    const { result } = withSetup(() => useEventsHeldOn(events, day));
    day.value = "thursday";
    await nextTick();
    expect(result.value).toEqual([PRAYER]);
    events.value = [];
    await nextTick();
    expect(result.value).toEqual([]);
  });
});

describe("useEvent", () => {
  const PRAYER: ChurchEvent = {
    title: "Reunión de Oración",
    slug: "prayer-meeting",
    day: "thursday",
    start: "10:00",
  };
  const EVENTS = [WORSHIP, PRAYER, DINNER];

  it("is the event the address names, by its title's slug or its own", async () => {
    listEvents(EVENTS);
    setRoutePath("/events/harvest-dinner");
    expect((await useEvent()).value).toEqual(DINNER);
    setRoutePath("/events/prayer-meeting");
    expect((await useEvent()).value).toEqual(PRAYER);
  });

  it("follows the route", async () => {
    listEvents(EVENTS);
    setRoutePath("/events/harvest-dinner");
    const event = await useEvent();
    setRoutePath("/events/worship-service");
    expect(event.value).toEqual(WORSHIP);
  });

  it("is none when no event has the slug, or the events cannot be read", async () => {
    listEvents(EVENTS);
    setRoutePath("/events/nope");
    expect((await useEvent()).value).toBeUndefined();
    listEvents();
    setRoutePath("/events/harvest-dinner");
    expect((await useEvent()).value).toBeUndefined();
  });
});

describe("useEventArticle", () => {
  const PAGE: PageItem = {
    title: "Worship Service",
    image: "/images/worship.jpg",
    body: document({ title: "Worship Service", image: "/images/worship.jpg" }),
  };

  const article = (event: ChurchEvent, page: PageItem | null = null) => {
    setAppConfig({ events: { image: "/images/church.jpg" } });
    const { result } = withSetup(() => useEventArticle(event, page));
    return {
      description: result.description.value,
      image: result.image.value,
    };
  };

  it("describes the event by its days and its time", () => {
    expect(article({ ...WORSHIP, weeks: [1, 3] }).description).toBe(
      "Every first and third Sunday · 10:00 – 11:30 AM",
    );
    expect(article(DINNER).description).toBe("Saturday, October 24 · 5:30 PM");
  });

  it("leaves out of the description what the event does not say", () => {
    expect(article({ ...OPEN_HOUSE, day: "saturday" }).description).toBe(
      "Every Saturday",
    );
    expect(article(OPEN_HOUSE).description).toBeUndefined();
  });

  it("shows the page's picture, and the church's until the page names one", () => {
    expect(article(WORSHIP, PAGE).image).toBe("/images/worship.jpg");
    expect(article(WORSHIP, { ...PAGE, image: undefined }).image).toBe(
      "/images/church.jpg",
    );
    expect(article(WORSHIP).image).toBe("/images/church.jpg");
  });

  it("follows the event and the page it was handed", async () => {
    setAppConfig({ events: { image: "/images/church.jpg" } });
    const event = ref<ChurchEvent>(WORSHIP);
    const page = ref<PageItem | null>(null);
    const { result } = withSetup(() => useEventArticle(event, page));
    event.value = DINNER;
    page.value = PAGE;
    await nextTick();
    expect(result.description.value).toContain("Saturday, October 24");
    expect(result.image.value).toBe("/images/worship.jpg");
  });
});
