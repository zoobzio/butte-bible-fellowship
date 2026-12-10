import type { FileStore } from "../types/files";

import { apiary } from "open-apiary";

/**
 * The contract of the store the content's files are kept in. The package
 * fills it with Vercel Blob, and a server with no Blob store to write to
 * registers one of its own.
 */
export const FilesContract = apiary.contract<FileStore>("bbf.files");
