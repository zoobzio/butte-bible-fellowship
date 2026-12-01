import type { PictureStore } from "../types/pictures";

import { apiary } from "open-apiary";

/**
 * The contract of the store the pictures are kept in. The package fills it
 * with Vercel Blob, and a server with no Blob store to write to registers
 * one of its own.
 */
export const PicturesContract = apiary.contract<PictureStore>("bbf.pictures");
