import type { ImageChange } from "~/types/editor";

/**
 * What a save owes a picture: the image picked, to upload; a removal, where
 * the form holds none and one is kept; nothing, where the picture stands.
 */
export const toImageChange = (
  image: File | string | undefined,
  kept: string | undefined,
): ImageChange | null => {
  if (image instanceof File) return { kind: "upload", file: image };
  if (image === undefined && kept !== undefined) return { kind: "remove" };
  return null;
};
