import type { PictureStore } from "../types/pictures";

import { del, put } from "@vercel/blob";

import { BLOB_HOST } from "../constants/pictures";
import { PicturesContract } from "../contracts/pictures";
import { extension } from "../utils/pictures";

/**
 * Vercel Blob, as a deployment keeps the pictures: public, each under a
 * name Vercel makes unique, so a new picture never hides behind a cache of
 * the last. The store is the one `BLOB_READ_WRITE_TOKEN` names; the folder
 * sets one kind of record's pictures apart from another's.
 */
export default class BlobPictures implements PictureStore {
  static readonly contract = PicturesContract;

  async put(folder: string, id: number, file: File) {
    const blob = await put(`${folder}/${id}.${extension(file)}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
    });
    return blob.url;
  }

  async remove(url: string) {
    if (URL.canParse(url) && new URL(url).hostname.endsWith(BLOB_HOST)) {
      await del(url);
    }
  }
}
