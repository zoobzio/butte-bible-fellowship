import { z } from "zod";

import { hast } from "./hast";
import { STEP_ERROR, isStep } from "./path";

/**
 * The media type of an article: the site's own, for the tree the admin's
 * editor writes. It is what a document is made as when nothing names
 * another, as the database has it.
 */
export const ARTICLE_MIME = "application/vnd.bbf.article+json";

export const mime = z
  .string()
  .regex(/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/)
  .meta({
    id: "Mime",
    description:
      "A media type (a MIME type), lowercase and without parameters, as a document would be served: what kind of document it is. An article is the site's own, application/vnd.bbf.article+json.",
    examples: [ARTICLE_MIME, "image/png", "application/pdf"],
  });

/**
 * The media type a file is kept as when whoever uploads it names none: one
 * of no kind in particular, which is only ever downloaded.
 */
export const FILE_MIME = "application/octet-stream";

/** The longest a file's name may be, as a file system would have it. */
export const FILE_NAME_LENGTH = 255;

export const fileName = z
  .string()
  .trim()
  .min(1)
  .max(FILE_NAME_LENGTH)
  .refine((name) => isStep(name), { error: STEP_ERROR })
  .meta({
    description:
      "What a file is called, its extension with it, and what names it in its path: its own among the folders and documents beside it, without a slash, a backslash, a question mark, a hash or a percent sign, and neither . nor ..",
    examples: ["Bulletin 2026-12-06.pdf"],
  });

/** What marks a document or a folder as built in, on its record. */
export const locked = z.literal(true).optional().meta({
  description:
    "Set, it is built in: one of the site's own assets that nothing was uploaded over, or a folder of them, which the content shows and nothing writes, moves or removes. Left out, it is the admin's to change.",
});

/** How much a document, or all that is under a folder, holds: its bytes. */
export const documentSize = z
  .int()
  .min(0)
  .meta({ examples: [2048] });

export const contentRecord = z
  .object({
    id: z.int().meta({
      description:
        "What names it to the admin: its row's number. Below zero, it is built in, and has no row.",
      examples: [1],
    }),
    folder: z
      .int()
      .optional()
      .meta({
        description:
          "The folder it is filed in, by its id. Left out, it is at the top, in no folder.",
        examples: [1],
      }),
    mime,
    slug: z
      .string()
      .refine((name) => isStep(name), { error: STEP_ERROR })
      .meta({
        description:
          "What names it in its path, its own among what is beside it. An article's is a slug, lowercase words joined by hyphens, which the site serves it at: /<slug>. A file's is its name, its extension with it.",
        examples: ["about-us", "Bulletin 2026-12-06.pdf"],
      }),
    title: z.string().meta({
      description: "What the browser's tab and search engines show.",
      examples: ["About Us – Butte Bible Fellowship"],
    }),
    description: z
      .string()
      .optional()
      .meta({
        description: "What search engines show for the page.",
        examples: ["Who we are, what we believe and how we gather."],
      }),
    body: hast.optional().meta({
      description:
        "What is written on the page, as rich text: the tree the app renders, as the admin's editor wrote it, the site's own blocks among its elements.",
    }),
    size: documentSize.meta({
      description:
        "How much it holds, in bytes: of an article, what is written on it, none when nothing is; of a file, the file.",
    }),
    url: z
      .union([z.url(), z.string().regex(/^\/[^/]/)])
      .optional()
      .meta({
        description:
          "Where a file is read: in the store it is kept in, or, for one that is built in, its path on the site itself, from the root. Left out, the document is an article, and what is written on it is its body.",
        examples: [
          "https://example.public.blob.vercel-storage.com/content/Bulletin-x7Yq.pdf",
          "/images/church.jpg",
        ],
      }),
    locked,
    createdAt: z.iso.datetime().meta({
      description: "When its row was written.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
    updatedAt: z.iso.datetime().meta({
      description: "When its row was last changed.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
  })
  .meta({
    id: "ContentRecord",
    description:
      "A document of the content, as the admin reads it: every column of its row. It is an article written in the admin, whose title and description are what a page's front matter carried, or a file uploaded to it, of whatever media type it has, or one of the site's own assets, which is built in.",
  });

export const contentRecords = z.array(contentRecord).meta({
  id: "ContentRecords",
  description:
    "The documents filed in one folder, or at the top, as the admin lists them: by title.",
});

export const storedFile = z
  .object({
    mime,
    size: documentSize.meta({
      description: "How much the file holds, in bytes.",
    }),
    url: z.url().meta({
      description:
        "Where the file is read in the store it is kept in. It is the store's own address of it, which changes when the file is replaced: whoever serves the file at its path reads it here.",
      examples: [
        "https://example.public.blob.vercel-storage.com/content/Bulletin-x7Yq.pdf",
      ],
    }),
    updatedAt: z.iso.datetime().meta({
      description: "When its row was last changed.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
  })
  .meta({
    id: "StoredFile",
    description:
      "A file of the content, as whoever serves it at its path reads it: what kind of file it is, how much it holds, and where its store keeps it.",
  });
