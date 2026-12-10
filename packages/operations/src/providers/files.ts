import type { FileStore } from "../types/files";

import { toFileMime } from "@bbf/utils";
import { del, put } from "@vercel/blob";

import { CONTENT_FOLDER } from "../constants/files";
import { BLOB_HOST } from "../constants/pictures";
import { FilesContract } from "../contracts/files";

/**
 * Vercel Blob, as a deployment keeps the content's files: public, each
 * under its own name and a suffix Vercel makes unique, in the store
 * `BLOB_READ_WRITE_TOKEN` names, which is the pictures' too. The folder
 * sets the content's files apart from them.
 */
export default class BlobFiles implements FileStore {
  static readonly contract = FilesContract;

  async put(name: string, file: File) {
    const blob = await put(`${CONTENT_FOLDER}/${name}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: toFileMime(file.type),
    });
    return blob.url;
  }

  async remove(url: string) {
    if (URL.canParse(url) && new URL(url).hostname.endsWith(BLOB_HOST)) {
      await del(url);
    }
  }
}
