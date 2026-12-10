import { z } from "zod";

import { ARTICLE_MIME, fileName } from "../models/content";
import { hast } from "../models/hast";
import { contentLocation } from "../models/path";
import { slug } from "../models/slug";
import { folderBody } from "./folder";
import { dayColumn, listingQuery, since, sorting, textColumn } from "./listing";

export const contentPath = z.object({
  slug: slug.meta({
    description: "What the page is called in its address.",
    examples: ["about-us"],
  }),
});

export const fileAddress = z.object({
  path: z.string().meta({
    description:
      "The path of a file of the content: the names of the folders it is filed under from the top down, and last its own name, between slashes, each encoded as part of a URL.",
    examples: ["Bulletins/Bulletin%202026-12-06.pdf"],
  }),
});

export const CONTENT_SORT_KEYS = [
  "title",
  "slug",
  "mime",
  "size",
  "createdAt",
  "updatedAt",
] as const;

export const contentSort = z.enum(CONTENT_SORT_KEYS).meta({
  description: "A column of the pages the admin may sort them by.",
  examples: ["title"],
});

export const contentQuery = z.object({
  q: listingQuery.shape.q.meta({
    description:
      "Free text the folder is searched for: its pages in their title, slug, description and what is written on them, and the folders inside it in their name, without regard to case. Left out or empty, all the folder holds.",
    examples: ["beliefs"],
  }),
  ...sorting(contentSort),
  ...textColumn("title", "title", "about"),
  ...textColumn("slug", "slug", "about"),
  ...textColumn("mime", "media type", "image/"),
  ...dayColumn("updatedAt", "The day the pages listed were last changed"),
  since,
});

export const contentBody = z
  .object({
    slug: slug.meta({
      description: "What the page is called in its address: /<slug>.",
    }),
    title: z
      .string()
      .min(1)
      .meta({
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
  })
  .meta({
    id: "ContentBody",
    description:
      "A page's metadata as it is written, what its front matter carried: what creating one takes, and what updating one replaces. What is written on the page is written on its own.",
  });

export const fileBody = z
  .object({
    slug: fileName,
    description: contentBody.shape.description.meta({
      description: "What the file is, in a line, for whoever browses to it.",
      examples: ["The bulletin handed out on December 6."],
    }),
  })
  .meta({
    id: "FileBody",
    description:
      "A file's metadata as it is written: its name, which is all it is called by, and its description. It has no title of its own: its name is its title. The file itself is as it was uploaded.",
  });

/**
 * The most a file of the content may hold: 4 MB. A file is uploaded
 * through the API, and a request to the function that hosts it carries no
 * more than a little over this.
 */
export const CONTENT_FILE_SIZE = 4 * 1024 * 1024;

/** What is said of a file the content cannot keep. */
const CONTENT_FILE_ERROR =
  "That file can’t be uploaded. Choose a file of 4 MB or less.";

export const contentFile = z
  .file()
  .min(1, { error: "That file is empty." })
  .max(CONTENT_FILE_SIZE, { error: CONTENT_FILE_ERROR })
  .refine((file) => file.type !== ARTICLE_MIME, { error: CONTENT_FILE_ERROR })
  .meta({
    description:
      "A file to keep in the content, of any media type but an article's own: 4 MB at most, and not empty. It is kept under its own name, as its media type says it is.",
  });

export const contentEntry = z
  .discriminatedUnion("kind", [
    contentBody.extend({ kind: z.literal("document") }),
    folderBody.extend({ kind: z.literal("folder") }),
  ])
  .meta({
    id: "ContentEntry",
    description:
      "What is made in a folder, the one the address names: a new document, by its metadata, or a new folder, by its name.",
  });

export const contentMove = z
  .object({
    parent: contentLocation.meta({
      description:
        "The folder it is moved into, by its path. Empty, it is moved to the top.",
    }),
  })
  .meta({
    id: "ContentMove",
    description:
      "Where a document or a folder is, on its own: what moving it into another folder takes.",
  });

export const contentForm = z
  .object({
    slug: slug.meta({
      description: "What the page is called in its address.",
    }),
    title: z
      .string()
      .trim()
      .min(1)
      .meta({ examples: ["About Us – Butte Bible Fellowship"] }),
    description: z.string().optional().meta({
      description: "What search engines show for the page.",
    }),
  })
  .meta({
    description:
      "A page's metadata as the admin's form holds it: the body, with the title trimmed.",
  });

export const fileForm = z
  .object({
    slug: fileName,
    description: contentForm.shape.description,
  })
  .meta({
    description:
      "A file's metadata as the admin's form holds it: its name, and its description.",
  });

export const contentArticle = z
  .object({
    body: hast.optional().meta({
      description:
        "What is written on the page, as rich text: the tree the admin's editor wrote. Left out, it has none.",
    }),
  })
  .meta({
    id: "ContentArticle",
    description:
      "What is written on a page, on its own: what replaces what it has.",
  });

export const contentPatch = z
  .union([contentMove, contentArticle.strict()])
  .meta({
    id: "ContentPatch",
    description:
      "One part of what a path names, written on its own: where it is, a document's or a folder's, or what is written on an article.",
  });
