/** The constraint that keeps a folder's name its own among those beside it. */
export const FOLDER_NAME_TAKEN = "folders_parent_id_name_key";

/** What refuses a folder the name of a document beside it, whose path it would share. */
export const FOLDER_PATH_TAKEN = "folders_path_taken";

/** The constraint that keeps a folder inside a folder that is there. */
export const FOLDER_PARENT_MISSING = "folders_parent_id_fkey";

/** The constraint that keeps a page filed in a folder that is there. */
export const CONTENT_FOLDER_MISSING = "content_folder_id_fkey";

/** The index that keeps an article's slug its own among all the articles. */
export const CONTENT_SLUG_TAKEN = "content_article_slug";

/** The index that keeps a document's slug its own among the documents beside it. */
export const CONTENT_NAME_TAKEN = "content_folder_slug";

/** What refuses a page the name of a folder beside it, whose path it would share. */
export const CONTENT_PATH_TAKEN = "content_path_taken";

/**
 * What a write of a document is refused over, each constraint under the
 * word for it: a slug already `taken`, by an article anywhere or by a
 * document or a folder beside it, or the folder it was to be in `gone`.
 */
export const CONTENT_REFUSALS = {
  [CONTENT_SLUG_TAKEN]: "taken",
  [CONTENT_NAME_TAKEN]: "taken",
  [CONTENT_PATH_TAKEN]: "taken",
  [CONTENT_FOLDER_MISSING]: "gone",
} as const;

/**
 * What a write of a folder is refused over, each constraint under the word
 * for it: a name already `taken` among the folders and pages beside it, or
 * the folder it was to be inside `gone`.
 */
export const FOLDER_REFUSALS = {
  [FOLDER_NAME_TAKEN]: "taken",
  [FOLDER_PATH_TAKEN]: "taken",
  [FOLDER_PARENT_MISSING]: "gone",
} as const;
