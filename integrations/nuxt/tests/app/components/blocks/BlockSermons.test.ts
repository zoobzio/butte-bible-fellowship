import type { Sermon } from "@bbf/schema/types";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildSeriesDataset } from "@zoobzio/dataset";
import { loadSeriesDataset, openOnce } from "@zoobzio/nuxt/utils/datasets";
import { openTimelineDataset } from "@zoobzio/timeline";

import BlockSermons from "#layers/bbf/app/components/blocks/BlockSermons";
import sermons from "#layers/bbf/datasets/sermons";

const LISTED: Sermon[] = [
  {
    slug: "grace",
    title: "Grace",
    video: "a_b-c123456",
    date: "2026-10-11",
  },
  {
    slug: "faith-and-works",
    title: "Faith & Works",
    speaker: "Pastor Name",
    image: "https://example.com/faith.jpg",
    video: "dQw4w9WgXcQ",
    date: "2026-10-04",
  },
  { slug: "hope", title: "Hope", date: "2026-09-27" },
];

/** The app's sermons as a timeline reads them: what Foundation's layer hands the block it registers. */
const load = openOnce(
  (name: string) => loadSeriesDataset<Sermon>(name),
  (dataset) => openTimelineDataset(dataset),
);

/**
 * The block over the sermons dataset as it is built from what the API
 * lists, served from where the app says its file is.
 */
const mountBlock = async () => {
  const answer = (body: unknown) => ({ ok: true, json: async () => body });
  const fetch = vi.fn(async () => answer(LISTED));
  vi.stubGlobal("fetch", fetch);
  const bundle = await buildSeriesDataset(sermons);
  fetch.mockImplementation(async () => answer(bundle));
  const wrapper = mount(BlockSermons, {
    props: { dataset: "sermons", load },
  });
  await vi.waitFor(() => {
    expect(wrapper.attributes("data-status")).toBe("ready");
  });
  await flushPromises();
  return wrapper;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("BlockSermons", () => {
  it("draws the dataset's sermons as the admin lists them: who preached each and the day, the latest first", async () => {
    const wrapper = await mountBlock();
    expect(
      wrapper
        .findAll(".f-data-timeline-record")
        .map((row) => [
          row.find(".f-data-timeline-record-label").text(),
          row.find(".sermon-speaker").exists()
            ? row.find(".sermon-speaker").text()
            : null,
          row.find("time").text(),
        ]),
    ).toEqual([
      ["Grace", null, "October 11, 2026"],
      ["Faith & Works", "Pastor Name", "October 4, 2026"],
      ["Hope", null, "September 27, 2026"],
    ]);
    // The site has no page of a sermon, so a title leads nowhere.
    expect(wrapper.find("a.f-data-timeline-record-label").exists()).toBe(false);
  });

  it("makes each sermon's picture the link to its recording", async () => {
    const wrapper = await mountBlock();
    expect(
      wrapper
        .findAll(".sermon-thumbnail")
        .map((frame) => [
          frame.element.tagName,
          frame.attributes("href"),
          frame.find("img").exists()
            ? frame.find("img").attributes("src")
            : null,
          frame.attributes("aria-label"),
        ]),
    ).toEqual([
      [
        "A",
        "https://www.youtube.com/watch?v=a_b-c123456",
        "https://i.ytimg.com/vi/a_b-c123456/mqdefault.jpg",
        "Watch “Grace” on YouTube",
      ],
      [
        "A",
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://example.com/faith.jpg",
        "Watch “Faith & Works” on YouTube",
      ],
      ["SPAN", undefined, null, undefined],
    ]);
    expect(wrapper.find("a.sermon-thumbnail").attributes()).toMatchObject({
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });
});
