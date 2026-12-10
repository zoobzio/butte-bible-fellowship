import { apiary } from "open-apiary";

/** A path of the content names nothing: no folder, and no document. */
export class ContentNotFound extends apiary.exception(
  "content_not_found",
  404,
) {}

/**
 * What a write names is already something's name: a page's slug anywhere,
 * or a folder or a page beside it. A form marks its name by the code.
 */
export class NameTaken extends apiary.exception("name_taken", 409) {}

/** The folder a write was to land in is not there any longer. */
export class FolderGone extends apiary.exception("folder_gone", 409) {}

/** A folder with something still in it is not removed. */
export class FolderNotEmpty extends apiary.exception("folder_not_empty", 409) {}

/** A folder is never moved into itself, nor under a folder of its own. */
export class MoveRefused extends apiary.exception("move_refused", 409) {}

/** Nothing is written on a folder: what a path names is not a document. */
export class NotADocument extends apiary.exception("not_a_document", 409) {}

/**
 * Nothing is written on a file: what a path names is a document, and not
 * an article.
 */
export class NotAnArticle extends apiary.exception("not_an_article", 409) {}

/**
 * What a write names is built in: one of the site's own assets that
 * nothing has been uploaded over, or a folder of them, which the content
 * shows and does not change.
 */
export class ContentLocked extends apiary.exception("content_locked", 403) {}
