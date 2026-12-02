import { z } from "zod";

const hastPropertyValue = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
  z.array(z.union([z.string(), z.number()])),
]);

export const hastText = z
  .object({
    type: z.literal("text").meta({ description: "What the node is: text." }),
    value: z.string().meta({
      description: "The text itself.",
      examples: ["Has served since 2010."],
    }),
  })
  .meta({
    id: "HastText",
    description: "A run of text.",
    examples: [{ type: "text", value: "Has served since 2010." }],
  });

export const hastElement = z
  .object({
    type: z
      .literal("element")
      .meta({ description: "What the node is: an element." }),
    tagName: z.string().meta({
      description: "The element's tag, in lowercase.",
      examples: ["p"],
    }),
    properties: z.record(z.string(), hastPropertyValue).meta({
      description:
        "Its attributes, named as hast names them: className for class, dataDirective for data-directive.",
      examples: [{ className: ["lead"] }],
    }),
    get children(): z.ZodArray<
      z.ZodUnion<[typeof hastElement, typeof hastText]>
    > {
      const children: z.ZodArray<
        z.ZodUnion<[typeof hastElement, typeof hastText]>
      > = z.array(z.union([hastElement, hastText]));
      return children.meta({
        description: "What it holds, in order: elements and runs of text.",
      });
    },
  })
  .meta({
    id: "HastElement",
    description: "An HTML element: its tag, its attributes, and what it holds.",
    examples: [
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value: "Has served since 2010." }],
      },
    ],
  });

export const hast = z
  .object({
    type: z
      .literal("root")
      .meta({ description: "What the node is: the root of the tree." }),
    children: z.array(z.union([hastElement, hastText])).meta({
      description: "What is written, in order: elements and runs of text.",
    }),
  })
  .meta({
    id: "Hast",
    description:
      "Rich text as an HTML syntax tree (hast): elements and text, as the app renders them.",
    examples: [
      {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [{ type: "text", value: "Has served since 2010." }],
          },
        ],
      },
    ],
  });
