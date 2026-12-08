import type { DrawnPage } from "@bbf/schema/types";

/**
 * The pages of the site as the site draws them: a page with every block
 * of it answered, and one block answered on its own. Every read runs as
 * the `web` role, so a block answers with what the site shows and no
 * more, whoever asks.
 */
export interface DrawnPagesProvider {
  /**
   * The page on the site at a path, with what each of its blocks draws.
   * A block that cannot be answered, by a type the site no longer has or
   * a payload its type no longer reads, is marked as failed, and the rest
   * of the page is answered.
   *
   * @throws NotFoundException when no page is on the site at the path.
   */
  drawn(path: string): Promise<DrawnPage>;

  /**
   * One block, answered with what its renderer draws.
   *
   * @throws BadRequestException when the site has no block of the type,
   *   or the payload is not one the type reads.
   */
  answer(type: string, payload: unknown): Promise<unknown>;
}
