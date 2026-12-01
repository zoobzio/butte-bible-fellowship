import { apiary } from "open-apiary";

/** A path of the content names nothing: no folder, and no document. */
export class ContentNotFound extends apiary.error("content_not_found", 404) {}

/**
 * What a write names is already something's name: a page's slug anywhere,
 * or a folder or a page beside it. A form marks its name by the code.
 */
export class NameTaken extends apiary.error("name_taken", 409) {}

/** The folder a write was to land in is not there any longer. */
export class FolderGone extends apiary.error("folder_gone", 409) {}

/** A folder with something still in it is not removed. */
export class FolderNotEmpty extends apiary.error("folder_not_empty", 409) {}

/** A folder is never moved into itself, nor under a folder of its own. */
export class MoveRefused extends apiary.error("move_refused", 409) {}

/** Nothing is written on a folder: what a path names is not a document. */
export class NotADocument extends apiary.error("not_a_document", 409) {}
