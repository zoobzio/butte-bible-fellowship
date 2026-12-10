import type { ContentBody } from "@bbf/schema/types";

import type {
  ContentArguments,
  ContentDraftArguments,
  ContentFileArguments,
} from "../types";

import { FILE_MIME, FILE_NAME_LENGTH, isStep, mime } from "@bbf/schema";

export const toContentArguments = (
  body: ContentBody,
): Omit<ContentArguments, "id"> => ({
  slug: body.slug,
  title: body.title,
  description: body.description ?? null,
});

/** A new page: its metadata, and the folder it is made in, null for none. */
export const toContentDraftArguments = (
  body: ContentBody,
  folder?: number,
): ContentDraftArguments => ({
  ...toContentArguments(body),
  folder_id: folder ?? null,
});

/** What a file is called when its own name leaves nothing to call it by. */
const UNNAMED = "file";

/**
 * The name a file is kept under, of the name it was uploaded with: one
 * step of a path. What an address reads as something else, the slash, the
 * backslash, the question mark, the hash and the percent sign, is a hyphen
 * each, and a name too long is cut short of its extension, which is kept.
 */
export const toFileName = (name: string): string => {
  const written = name.replace(/[/\\?#%]/g, "-").trim();
  const dot = written.lastIndexOf(".");
  const extension =
    dot > 0 && written.length - dot <= 16 ? written.slice(dot) : "";
  const cut =
    written.length > FILE_NAME_LENGTH
      ? written
          .slice(0, FILE_NAME_LENGTH - extension.length)
          .trimEnd()
          .concat(extension)
      : written;
  return isStep(cut) ? cut : UNNAMED;
};

/**
 * The media type a file is kept as: the one it was uploaded as, lowercase
 * and without its parameters, or that of no kind in particular where it
 * names none that reads as one.
 */
export const toFileMime = (type: string): string => {
  const written = type.split(";")[0]!.trim().toLowerCase();
  return mime.safeParse(written).success ? written : FILE_MIME;
};

/**
 * A file, as it is kept: named by the name it was uploaded with, which
 * is its title too, a file being called by nothing else, of its own media type and size, read at the URL the store put it
 * at, and filed in the folder it was uploaded to, null for none.
 */
export const toContentFileArguments = (
  file: File,
  url: string,
  folder?: number,
): ContentFileArguments => {
  const slug = toFileName(file.name);
  return {
    slug,
    title: slug,
    description: null,
    folder_id: folder ?? null,
    mime: toFileMime(file.type),
    size: file.size,
    url,
  };
};
