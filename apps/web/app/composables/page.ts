import type { Root } from "hast";

import type { Sdk } from "@bbf/sdk";

import type { PageItem } from "~/types/page";

import {
  churchEvent,
  connectPage,
  contentPath,
  eventPath,
  homePage,
  page as plain,
} from "@bbf/schema";
import { NotFoundError } from "openapi-press/error";

import { useAsyncData, useRoute } from "#imports";
import { useApi } from "~/composables/api";

/** What reads a page's front matter: a schema of it. */
interface Reader<Matter> {
  parse: (matter: unknown) => Matter;
}

/**
 * What a read of the API answers with, or nothing where the API answers
 * that it is not there.
 */
const found = async <T>(ask: () => Promise<T>): Promise<T | null> => {
  try {
    return await ask();
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
};

/**
 * A page of the site, from the API: its front matter, read through the
 * schema given, beside the document of what is written on it. Nothing for
 * a page the API does not have.
 */
const read = <Matter>(
  path: string,
  ask: (api: Sdk) => Promise<unknown>,
  schema: Reader<Matter>,
) => {
  const api = useApi();

  return useAsyncData(
    `page:${path}`,
    async (): Promise<PageItem<Matter> | null> => {
      const body = (await found(() => ask(api))) as Root | null;
      if (body === null) return null;
      return { ...schema.parse(body.data?.matter ?? {}), body };
    },
  );
};

/**
 * A page the admin wrote, with no layout of its own: the route's, unless
 * one is named. Its path is its slug, and a path that is no slug is no
 * page: the API is not asked.
 */
export const usePage = (page?: string) => {
  const path = page ?? useRoute().path;
  const named = contentPath.safeParse({ slug: path.slice(1) });

  return read(
    path,
    async (api) =>
      named.success ? api.web.content.get(named.data.slug) : null,
    plain,
  );
};

/** The home page: its hero in its front matter, over what is written. */
export const useHomePage = () =>
  read("/", (api) => api.web.site.home(), homePage);

/** About Us: the title and description it opens with, over what is written. */
export const useAboutPage = () =>
  read("/about-us", (api) => api.web.site.about(), plain);

/**
 * The connect page: the title and description it opens with, and how to
 * find and reach the church, over what is written.
 */
export const useConnectPage = () =>
  read("/connect", (api) => api.web.site.connect(), connectPage);

/**
 * An event's own page, the route's unless one is named: what is written
 * about the event, under its title, its summary and its picture as a
 * page's front matter. The list of the events leaves out what is written,
 * so the event is asked for by the slug its path ends in. Nothing for a
 * path no event goes by.
 */
export const useEventPage = (page?: string) => {
  const api = useApi();
  const path = page ?? useRoute().path;
  const named = eventPath.safeParse({ slug: path.split("/").pop() });

  return useAsyncData(`page:${path}`, async (): Promise<PageItem | null> => {
    if (!named.success) return null;
    const read = await found(() => api.web.events.get(named.data.slug));
    if (read === null) return null;
    const event = churchEvent.parse(read);
    const body: Root = { type: "root", children: event.body?.children ?? [] };
    return {
      ...plain.parse({
        title: event.title,
        description: event.summary,
        image: event.image,
      }),
      body,
    };
  });
};
