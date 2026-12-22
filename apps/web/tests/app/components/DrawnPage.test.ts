import { afterEach, describe, expect, it, vi } from "vitest";

import { Blocks } from "#components";
import { clearNuxtStateRegistry } from "#imports";
import PageStack from "#layers/bbf/app/components/PageStack.vue";
import DrawnPage from "~/components/DrawnPage.vue";
import { HOME, serve } from "#test/support/drawn";
import { mountSuspended } from "@bbf/nuxt/testing/mount";

/** The page drawn, over the API of the tests. */
const draw = async (page: Record<string, unknown> = HOME) => {
  clearNuxtStateRegistry();
  const fetch = vi.fn(serve());
  vi.stubGlobal("$fetch", fetch);
  const mounted = await mountSuspended(DrawnPage, { page });
  return { ...mounted, fetch };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DrawnPage", () => {
  it("draws the page in the layout of its kind, the blocks of each region in the region's slot", async () => {
    const { wrapper, error } = await draw();
    expect(error).toBeUndefined();
    const stack = wrapper.findComponent(PageStack);
    expect(stack.attributes("data-kind")).toBe("stack");
    expect(stack.props()).toEqual({ config: {}, regions: HOME.regions });
    const blocks = stack.findComponent(Blocks);
    expect(blocks.attributes("data-region")).toBe("main");
    expect(blocks.props("service").id).toBe(`page-${HOME.id}-main`);
    expect(blocks.props("service").blocks).toEqual(HOME.regions.main);
  });

  it("fetches each block through its adapter as the page is built, and draws what it answers", async () => {
    const { wrapper, fetch } = await draw();
    const hero = wrapper.find(".f-block-hero");
    expect(hero.find("h1").text()).toBe("Discover God’s Love, Grace & Truth");
    expect(hero.find("h1 em").text()).toBe("Love, Grace & Truth");
    expect(hero.find(".f-block-hero-action").text()).toBe("Learn More");
    expect(wrapper.find(".f-block-list").text()).toContain("This week");
    // What is written of the hero is all it draws: only the events ask.
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/api/web/events"]);
  });

  it("draws a block of the site's own with the site's renderer", async () => {
    const { wrapper } = await draw({
      ...HOME,
      regions: {
        main: [
          {
            id: "title",
            type: "header",
            payload: { title: "About Us", description: "A clean canvas." },
          },
        ],
      },
    });
    expect(wrapper.find(".block-header h1").text()).toBe("About Us");
    expect(wrapper.find(".block-header-description").text()).toBe(
      "A clean canvas.",
    );
  });

  it("leaves out a block that cannot be answered, and draws the rest", async () => {
    const { wrapper } = await draw({
      ...HOME,
      regions: {
        main: [
          HOME.regions.main[0],
          { id: "old", type: "carousel", payload: {} },
        ],
      },
    });
    expect(wrapper.find(".f-block-hero").exists()).toBe(true);
    expect(
      wrapper.findAll(".f-blocks-block[data-status='ready']"),
    ).toHaveLength(1);
  });

  it("draws nothing of a page of a kind the site has none of", async () => {
    const { wrapper } = await draw({ ...HOME, kind: "poster" });
    expect(wrapper.findComponent(PageStack).exists()).toBe(false);
    expect(wrapper.find(".page-stack").exists()).toBe(false);
  });
});
