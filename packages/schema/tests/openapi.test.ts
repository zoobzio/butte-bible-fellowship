import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createDocument } from "zod-openapi";

import {
  BLOCK_TYPES,
  BLOCKS,
  blockAnswer,
  blockQuery,
  drawnPage,
  aboutArticle,
  aboutBody,
  aboutRecord,
  appearance,
  appearanceBody,
  appearanceRecord,
  churchEvent,
  churchEvents,
  connectArticle,
  connectBody,
  connectDocument,
  connectPage,
  connectRecord,
  contentBody,
  contentEntry,
  contentPatch,
  contentQuery,
  contentRecord,
  contentResource,
  contentViewBody,
  eventBody,
  eventId,
  eventListing,
  eventRecords,
  eventViewBody,
  sermonViewBody,
  eventWindow,
  eventPath,
  eventQuery,
  eventRecord,
  eventsQuery,
  folderBody,
  folderRecord,
  page,
  pageDocument,
  sermon,
  sermonBody,
  sermonPath,
  sermons,
  sermonsQuery,
  personBio,
  personBody,
  personId,
  personListing,
  staffMember,
  staffMembers,
  personQuery,
  personRecord,
  peopleViewBody,
  viewList,
  viewPath,
  viewRecord,
  viewRecords,
} from "../src";

const json = (schema: unknown) => ({
  description: "OK",
  content: { "application/json": { schema } },
});

/**
 * The path of the content an address names, as the address writes it: its
 * names between slashes, however many.
 */
const contentAddress = z.object({
  path: z.string().meta({
    description:
      "The names of the folders from the top down, and last, for a document, its slug, each a step of the address.",
    examples: ["Sermon%20notes/Romans"],
  }),
});

const document = createDocument(
  {
    openapi: "3.1.0",
    info: { title: "Butte Bible Fellowship", version: "0.0.0" },
    paths: {
      "/api/events": {
        get: {
          requestParams: { query: eventsQuery },
          responses: { 200: json(churchEvents) },
        },
        post: {
          requestBody: {
            content: { "application/json": { schema: eventBody } },
          },
          responses: { 201: json(churchEvent) },
        },
      },
      "/api/events/{slug}": {
        get: {
          requestParams: { path: eventPath },
          responses: { 200: json(churchEvent) },
        },
      },
      "/api/sermons": {
        get: {
          requestParams: { query: sermonsQuery },
          responses: { 200: json(sermons) },
        },
        post: {
          requestBody: {
            content: { "application/json": { schema: sermonBody } },
          },
          responses: { 201: json(sermon) },
        },
      },
      "/api/sermons/{slug}": {
        get: {
          requestParams: { path: sermonPath },
          responses: { 200: json(sermon) },
        },
      },
      "/api/people": {
        get: { responses: { 200: json(staffMembers) } },
        post: {
          requestBody: {
            content: { "application/json": { schema: personBody } },
          },
          responses: { 201: json(staffMember) },
        },
      },
      "/api/pages/{slug}": {
        get: { responses: { 200: json(page) } },
      },
      "/api/web/content/{slug}": {
        get: { responses: { 200: json(pageDocument) } },
      },
      "/api/web/page": {
        get: { responses: { 200: json(drawnPage) } },
      },
      "/api/web/blocks": {
        post: {
          requestBody: {
            content: { "application/json": { schema: blockQuery } },
          },
          responses: { 200: json(blockAnswer) },
        },
      },
      // What each block is written as, and what its renderer draws of it.
      ...Object.fromEntries(
        BLOCK_TYPES.map((type) => [
          `/api/web/blocks/${type}`,
          {
            post: {
              requestBody: {
                content: {
                  "application/json": { schema: BLOCKS[type].payload },
                },
              },
              responses: { 200: json(BLOCKS[type].props) },
            },
          },
        ]),
      ),
      "/api/web/site/connect": {
        get: { responses: { 200: json(connectDocument) } },
      },
      "/admin/api/people": {
        get: {
          requestParams: { query: personQuery },
          responses: { 200: json(personListing) },
        },
      },
      "/admin/api/people/{id}": {
        get: {
          requestParams: { path: personId },
          responses: { 200: json(personRecord) },
        },
        put: {
          requestParams: { path: personId },
          requestBody: {
            content: { "application/json": { schema: personBody } },
          },
          responses: { 200: json(personRecord) },
        },
      },
      "/admin/api/people/{id}/bio": {
        patch: {
          requestParams: { path: personId },
          requestBody: {
            content: { "application/json": { schema: personBio } },
          },
          responses: { 200: json(personRecord) },
        },
      },
      "/admin/api/content": {
        get: {
          requestParams: { query: contentQuery },
          responses: { 200: json(contentResource) },
        },
        post: {
          requestBody: {
            content: { "application/json": { schema: contentEntry } },
          },
          responses: { 201: json(z.union([contentRecord, folderRecord])) },
        },
      },
      "/admin/api/content/{path}": {
        get: {
          requestParams: { path: contentAddress, query: contentQuery },
          responses: { 200: json(contentResource) },
        },
        post: {
          requestParams: { path: contentAddress },
          requestBody: {
            content: { "application/json": { schema: contentEntry } },
          },
          responses: { 201: json(z.union([contentRecord, folderRecord])) },
        },
        put: {
          requestParams: { path: contentAddress },
          requestBody: {
            content: {
              "application/json": {
                schema: z.union([contentBody, folderBody]),
              },
            },
          },
          responses: { 200: json(z.union([contentRecord, folderRecord])) },
        },
        patch: {
          requestParams: { path: contentAddress },
          requestBody: {
            content: { "application/json": { schema: contentPatch } },
          },
          responses: { 200: json(z.union([contentRecord, folderRecord])) },
        },
      },
      "/admin/api/views/{surface}": {
        get: {
          requestParams: { path: viewList },
          responses: { 200: json(viewRecords) },
        },
      },
      "/admin/api/views/{surface}/{id}": {
        put: {
          requestParams: { path: viewPath },
          requestBody: {
            content: {
              "application/json": {
                schema: z.union([
                  peopleViewBody,
                  contentViewBody,
                  eventViewBody,
                  sermonViewBody,
                ]),
              },
            },
          },
          responses: { 200: json(viewRecord) },
        },
      },
      "/admin/api/site/about": {
        get: { responses: { 200: json(aboutRecord) } },
        put: {
          requestBody: {
            content: { "application/json": { schema: aboutBody } },
          },
          responses: { 200: json(aboutRecord) },
        },
      },
      "/admin/api/site/about/body": {
        patch: {
          requestBody: {
            content: { "application/json": { schema: aboutArticle } },
          },
          responses: { 200: json(aboutRecord) },
        },
      },
      "/api/pages/connect": {
        get: { responses: { 200: json(connectPage) } },
      },
      "/admin/api/site/connect": {
        get: { responses: { 200: json(connectRecord) } },
        put: {
          requestBody: {
            content: { "application/json": { schema: connectBody } },
          },
          responses: { 200: json(connectRecord) },
        },
      },
      "/admin/api/site/connect/body": {
        patch: {
          requestBody: {
            content: { "application/json": { schema: connectArticle } },
          },
          responses: { 200: json(connectRecord) },
        },
      },
      "/api/appearance": {
        get: { responses: { 200: json(appearance) } },
      },
      "/admin/api/settings/appearance": {
        get: { responses: { 200: json(appearanceRecord) } },
        put: {
          requestBody: {
            content: { "application/json": { schema: appearanceBody } },
          },
          responses: { 200: json(appearanceRecord) },
        },
      },
      "/admin/api/events": {
        get: {
          requestParams: { query: eventQuery },
          responses: { 200: json(eventListing) },
        },
      },
      "/admin/api/events/held": {
        get: {
          requestParams: { query: eventWindow },
          responses: { 200: json(eventRecords) },
        },
      },
      "/admin/api/events/{id}": {
        get: {
          requestParams: { path: eventId },
          responses: { 200: json(eventRecord) },
        },
      },
    },
  },
  {
    // Zod closes an object it has parsed (unknown keys are stripped), so an
    // object schema a request and a response share would render twice, once
    // closed. Rich text is one: render it once, open, as a request takes it.
    override: ({ jsonSchema, zodSchema, io }) => {
      if (io === "output" && zodSchema._zod.def.type === "object") {
        delete jsonSchema.additionalProperties;
      }
    },
  },
);

const schemas = document.components?.schemas ?? {};

const parameters = (path: string, method: "get" | "post" | "put") => {
  const operation = document.paths?.[path]?.[method];
  const list = (operation?.parameters ?? []) as Array<{
    name: string;
    in: string;
    required?: boolean;
    description?: string;
    schema: Record<string, unknown>;
  }>;
  return Object.fromEntries(
    list.map((parameter) => [parameter.name, parameter]),
  );
};

describe("the components", () => {
  it("name every model and every body", () => {
    expect(Object.keys(schemas).sort()).toEqual([
      "AboutArticle",
      "AboutBody",
      "AboutRecord",
      "Appearance",
      "AppearanceBody",
      "AppearanceInput",
      "AppearanceRecord",
      "AppearanceSeeds",
      "BlockAnswer",
      "BlockEntry",
      "BlockQuery",
      "CardsProps",
      "ChurchEvent",
      "ConnectArticle",
      "ConnectBody",
      "ConnectDocument",
      "ConnectPage",
      "ConnectRecord",
      "ContentBody",
      "ContentEntry",
      "ContentLocation",
      "ContentMove",
      "ContentPatch",
      "ContentRecord",
      "ContentRecords",
      "ContentResource",
      "ContentStatus",
      "ContentView",
      "ContentViewBody",
      "DrawnPage",
      "EventBody",
      "EventDay",
      "EventListing",
      "EventRecord",
      "EventRecords",
      "EventTime",
      "EventView",
      "EventViewBody",
      "EventsBlock",
      "FolderBody",
      "FolderRecord",
      "FolderRecords",
      "Hast",
      "HastElement",
      "HastText",
      "HeroBlock",
      "HeroProps",
      "Json",
      "ListProps",
      "Mime",
      "Page",
      "PageDocument",
      "PeopleView",
      "PeopleViewBody",
      "PersonBio",
      "PersonBody",
      "PersonListing",
      "PersonRecord",
      "PersonRole",
      "ProseBlock",
      "ProseProps",
      "Sermon",
      "SermonBody",
      "SermonView",
      "SermonViewBody",
      "SermonsBlock",
      "StaffMember",
      "ViewRecord",
      "ViewRecords",
      "ViewSurface",
    ]);
  });

  it("carry each record's description, its Markdown as a string, and its listing", () => {
    expect(schemas.PersonRecord).toMatchObject({
      required: [
        "id",
        "firstName",
        "lastName",
        "name",
        "role",
        "createdAt",
        "updatedAt",
      ],
      properties: {
        id: { type: "integer" },
        role: { $ref: "#/components/schemas/PersonRole" },
        bio: { $ref: "#/components/schemas/Hast" },
        birthday: { format: "date" },
        createdAt: { format: "date-time" },
      },
    });
    expect(schemas.PersonRecord).not.toHaveProperty("properties.status");
    expect(schemas.EventRecord).not.toHaveProperty("properties.status");
    expect(schemas.EventRecord).toMatchObject({
      required: [
        "id",
        "slug",
        "title",
        "date",
        "day",
        "recurring",
        "start",
        "createdAt",
        "updatedAt",
      ],
      properties: {
        body: { $ref: "#/components/schemas/Hast" },
        day: { $ref: "#/components/schemas/EventDay" },
        start: { $ref: "#/components/schemas/EventTime" },
      },
    });
    expect(schemas.PersonListing).toMatchObject({
      required: ["items", "total"],
      properties: {
        items: {
          type: "array",
          items: { $ref: "#/components/schemas/PersonRecord" },
        },
        total: { type: "integer", minimum: 0 },
      },
    });
    expect(schemas.EventListing).toMatchObject({
      properties: {
        items: { items: { $ref: "#/components/schemas/EventRecord" } },
      },
    });
  });

  it("render a shared primitive once, the same in a request and a response", () => {
    expect(schemas.EventDay).toMatchObject({
      type: "string",
      enum: [
        "sunday",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
      ],
    });
    expect(schemas.EventTime).toMatchObject({
      type: "string",
      pattern: "^\\d{2}:\\d{2}$",
    });
    expect(Object.keys(schemas).filter((id) => id.endsWith("Output"))).toEqual(
      [],
    );
  });

  it("refer to a primitive from the models and bodies that use it", () => {
    for (const id of ["ChurchEvent", "EventBody"]) {
      const { properties } = schemas[id] as {
        properties: Record<string, unknown>;
      };
      // A body names no day: it is the day of the week of its date.
      if (id === "ChurchEvent") {
        expect(properties.day).toMatchObject({
          $ref: "#/components/schemas/EventDay",
        });
      } else {
        expect(properties.day).toBeUndefined();
      }
      expect(properties.start).toMatchObject({
        $ref: "#/components/schemas/EventTime",
      });
    }
  });

  it("carry each model's description and the formats of its fields", () => {
    expect(schemas.Sermon).toMatchObject({
      description:
        "A sermon preached at the church: the day it was preached, who preached it, and its recording on the church's YouTube channel.",
      required: ["slug", "title", "date"],
      properties: {
        date: { format: "date" },
        image: { format: "uri" },
        body: { $ref: "#/components/schemas/Hast" },
      },
    });
    expect(schemas.SermonBody).toMatchObject({
      required: ["slug", "title", "date"],
      properties: {
        body: { type: "string" },
        status: { $ref: "#/components/schemas/ContentStatus" },
      },
    });
    expect(schemas.ChurchEvent).toMatchObject({
      required: ["slug", "title", "start"],
      properties: {
        date: { format: "date" },
        image: { format: "uri" },
        body: { $ref: "#/components/schemas/Hast" },
      },
    });
    expect(schemas.EventBody).toMatchObject({
      properties: { date: { format: "date" }, recurring: { type: "boolean" } },
    });
    expect(schemas.EventBody).not.toHaveProperty("properties.status");
    expect(schemas.StaffMember).toMatchObject({
      required: ["id", "name", "role"],
      properties: {
        role: { $ref: "#/components/schemas/PersonRole" },
        email: { format: "email" },
        photo: { format: "uri" },
        bio: { $ref: "#/components/schemas/Hast" },
      },
    });
    expect(schemas.StaffMember).not.toHaveProperty("properties.address");
    expect(schemas.StaffMember).not.toHaveProperty("properties.birthday");
    expect(schemas.PersonBody).toMatchObject({
      required: ["firstName", "lastName", "role"],
      properties: {
        role: { $ref: "#/components/schemas/PersonRole" },
        birthday: { format: "date" },
      },
    });
    expect(schemas.PersonBody).not.toHaveProperty("properties.status");
    expect(schemas.PersonBody).not.toHaveProperty("properties.bio");
    expect(schemas.PersonBody).not.toHaveProperty("properties.photo");
    expect(schemas.PersonBio).toMatchObject({
      properties: { bio: { $ref: "#/components/schemas/Hast" } },
    });
  });

  it("carry a block as it is written and as its renderer draws it, and a page drawn of them", () => {
    expect(schemas.HeroBlock).toMatchObject({
      required: ["tagline"],
      properties: { tagline: { type: "string", minLength: 1 } },
    });
    expect(schemas.EventsBlock).toMatchObject({
      properties: { days: { type: "integer", default: 7 } },
    });
    expect(schemas.SermonsBlock).toMatchObject({
      properties: { limit: { type: "integer", default: 3 } },
    });
    expect(schemas.ProseProps).toMatchObject({
      required: ["tree"],
      properties: { tree: { $ref: "#/components/schemas/Hast" } },
    });
    expect(schemas.BlockQuery).toMatchObject({
      required: ["type", "payload"],
      properties: { payload: { $ref: "#/components/schemas/Json" } },
    });
    expect(schemas.DrawnPage).toMatchObject({
      properties: {
        entries: {
          additionalProperties: {
            additionalProperties: { $ref: "#/components/schemas/BlockEntry" },
          },
        },
      },
    });
    expect((schemas.DrawnPage as { required: string[] }).required).toContain(
      "entries",
    );
    expect(
      document.paths?.["/api/web/blocks"]?.post?.responses?.[200],
    ).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/BlockAnswer" },
        },
      },
    });
  });

  it("render rich text as a tree that refers to itself", () => {
    const items = {
      anyOf: [
        { $ref: "#/components/schemas/HastElement" },
        { $ref: "#/components/schemas/HastText" },
      ],
    };
    expect(schemas.Hast).toMatchObject({
      required: ["type", "children"],
      properties: { children: { type: "array", items } },
    });
    expect(schemas.HastElement).toMatchObject({
      required: ["type", "tagName", "properties", "children"],
      properties: { children: { type: "array", items } },
    });
  });

  it("carry a page's front matter, with neither a hero nor a calendar", () => {
    expect(schemas.Page).toMatchObject({
      properties: { title: { type: "string" } },
    });
    for (const key of ["hero", "events"]) {
      expect(schemas.Page, key).not.toMatchObject({
        properties: { [key]: expect.anything() },
      });
    }
  });
});

describe("the requests", () => {
  it("take a path parameter, required, with what it is", () => {
    const { slug } = parameters("/api/events/{slug}", "get");
    expect(slug).toMatchObject({
      in: "path",
      required: true,
      description: "What the event's own page is called in its address.",
      schema: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
    });
  });

  it("take a query parameter, optional, with its default", () => {
    const { limit } = parameters("/api/sermons", "get");
    expect(limit).toMatchObject({
      in: "query",
      schema: { type: "integer", minimum: 1, maximum: 50, default: 15 },
    });
    expect(limit?.required).toBeUndefined();
  });

  it("take a listing's page and size, optional, with their defaults", () => {
    const { page, size } = parameters("/admin/api/people", "get");
    expect(page).toMatchObject({
      in: "query",
      schema: { minimum: 1, default: 1 },
    });
    expect(page?.required).toBeUndefined();
    expect(size).toMatchObject({
      in: "query",
      schema: { minimum: 1, maximum: 100, default: 25 },
    });
  });

  it("take the people's sort as a column and a direction, each optional", () => {
    const { sort, direction } = parameters("/admin/api/people", "get");
    expect(sort).toMatchObject({
      in: "query",
      schema: {
        type: "string",
        enum: [
          "name",
          "role",
          "title",
          "email",
          "phone",
          "birthday",
          "createdAt",
          "updatedAt",
        ],
      },
    });
    expect(sort?.required).toBeUndefined();
    expect(direction).toMatchObject({
      in: "query",
      schema: { type: "string", enum: ["asc", "desc"] },
    });
    expect(direction?.required).toBeUndefined();
  });

  it("take a record's id in the path, required, as a number from one", () => {
    for (const [path, method] of [
      ["/admin/api/events/{id}", "get"],
      ["/admin/api/people/{id}", "put"],
    ] as const) {
      expect(parameters(path, method).id).toMatchObject({
        in: "path",
        required: true,
        schema: { type: "integer", exclusiveMinimum: 0 },
      });
    }
  });

  it("take a body by its name", () => {
    const post = document.paths?.["/api/events"]?.post;
    expect(post?.requestBody).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/EventBody" },
        },
      },
    });
    expect(schemas.EventBody).toMatchObject({
      required: ["slug", "title", "date", "start"],
    });
  });

  it("answer with a model by its name", () => {
    const get = document.paths?.["/api/sermons"]?.get;
    expect(get?.responses?.[200]).toMatchObject({
      content: {
        "application/json": {
          schema: {
            type: "array",
            items: { $ref: "#/components/schemas/Sermon" },
          },
        },
      },
    });
  });

  it("take a path of the content in the address, and what is made, moved or written there by its name", () => {
    const path = "/admin/api/content/{path}";
    expect(parameters(path, "get").path).toMatchObject({
      in: "path",
      required: true,
      schema: { type: "string" },
    });
    expect(parameters(path, "get")).toHaveProperty("sort");
    expect(parameters(path, "get")).not.toHaveProperty("folder");
    expect(parameters("/admin/api/content", "get")).not.toHaveProperty(
      "folder",
    );
    expect(document.paths?.[path]?.post?.requestBody).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ContentEntry" },
        },
      },
    });
    expect(document.paths?.[path]?.patch?.requestBody).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ContentPatch" },
        },
      },
    });
    expect(document.paths?.[path]?.get?.responses?.[200]).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ContentResource" },
        },
      },
    });
    expect(schemas.ContentMove).toMatchObject({
      required: ["parent"],
      properties: {
        parent: { $ref: "#/components/schemas/ContentLocation" },
      },
    });
    expect(schemas.ContentLocation).toMatchObject({
      type: "array",
      items: { type: "string" },
    });
  });
});
