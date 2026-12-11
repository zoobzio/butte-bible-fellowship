import { afterEach, describe, expect, it, vi } from "vitest";

import { BLOCKS, BLOCK_TYPES } from "@bbf/schema";

import { useNuxtApp } from "#imports";
import BlockHeader from "#layers/bbf/app/components/blocks/BlockHeader.vue";
import {
  SITE_RENDERERS,
  useSiteAdapters,
} from "#layers/bbf/app/composables/blocks";

const { $t } = useNuxtApp();

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SITE_RENDERERS", () => {
  it("holds the component of each renderer the site has of its own", () => {
    expect(SITE_RENDERERS).toEqual({ header: { component: BlockHeader } });
  });

  it("draws every block whose renderer is not one of Foundation's", () => {
    const foundation = ["prose", "hero", "cards", "list", "embed"];
    const own = BLOCK_TYPES.map((type) => BLOCKS[type].renderer).filter(
      (renderer) => !foundation.includes(renderer),
    );
    expect(Object.keys(SITE_RENDERERS)).toEqual(own);
  });
});

describe("useSiteAdapters", () => {
  it("has an adapter for each block the site has, tied to the block's renderer and read by its schema", () => {
    const adapters = useSiteAdapters();
    expect(Object.keys(adapters)).toEqual([...BLOCK_TYPES]);
    for (const type of BLOCK_TYPES) {
      expect(adapters[type]!.renderer, type).toBe(BLOCKS[type].renderer);
      expect(adapters[type]!.schema, type).toBe(BLOCKS[type].payload);
    }
  });

  it("names and describes each block by a message of the prose", () => {
    const adapters = useSiteAdapters();
    const blocks = $t.admin.blocks as unknown as Record<string, () => string>;
    for (const type of BLOCK_TYPES) {
      expect(adapters[type]!.label, type).toBe(`admin.blocks.${type}`);
      expect(blocks[type]!(), type).toEqual(expect.any(String));
      expect(adapters[type]!.description, type).toBe(
        `admin.blocks.${type}Description`,
      );
      expect(blocks[`${type}Description`]!(), type).toEqual(expect.any(String));
    }
  });

  it("draws the hero with its picture after its words, the events in the church's own time, and the sermons three across", () => {
    const adapters = useSiteAdapters();
    expect(adapters.hero!.draw).toEqual({ media: "end" });
    expect(adapters.events!.draw).toEqual({
      time: { zone: "UTC", date: "full", time: "short" },
    });
    expect(adapters.sermons!.draw).toEqual({ columns: "3" });
    expect(adapters.prose!.draw).toBeUndefined();
    expect(adapters.header!.draw).toBeUndefined();
  });

  it("asks the API what a block draws, by its type and what is written of it", async () => {
    const props = { heading: "Recent", items: [{ title: "Faith & Works" }] };
    const fetch = vi.fn(async () => ({ props }));
    vi.stubGlobal("$fetch", fetch);
    const payload = { heading: "Recent", limit: 3 };
    const drawn = await useSiteAdapters().sermons!.fetch(
      payload,
      undefined as never,
    );
    expect(fetch).toHaveBeenCalledWith("/api/web/blocks", {
      method: "POST",
      body: { type: "sermons", payload },
    });
    expect(drawn).toEqual(props);
  });

  it("asks for each type under its own name", async () => {
    const answers: Record<string, unknown> = {
      hero: { tagline: "Discover" },
      header: { title: "About Us" },
      prose: { tree: { type: "root", children: [] } },
      events: { items: [] },
      sermons: { items: [] },
    };
    const fetch = vi.fn(
      async (_url: string, request: { body: { type: string } }) => ({
        props: answers[request.body.type],
      }),
    );
    vi.stubGlobal("$fetch", fetch);
    const adapters = useSiteAdapters();
    for (const type of BLOCK_TYPES) {
      expect(
        await adapters[type]!.fetch({} as never, undefined as never),
        type,
      ).toEqual(answers[type]);
    }
    expect(fetch.mock.calls.map(([, request]) => request.body.type)).toEqual([
      ...BLOCK_TYPES,
    ]);
  });

  it("refuses an answer that is not what the block's renderer draws", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => ({ props: { items: "none" } })),
    );
    await expect(
      useSiteAdapters().events!.fetch({} as never, undefined as never),
    ).rejects.toThrow();
  });
});
