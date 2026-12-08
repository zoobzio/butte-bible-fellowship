import type { ContentArticle, ContentRecord } from "@bbf/schema/types";

import type { BodyAddress } from "~/types/content";

import { contentArticle } from "@bbf/schema";
import { fromHtml, toHtml } from "@bbf/utils/vm";
import { html } from "@zoobzio/editor";
import { computed, createEditor, ref, useNuxtApp } from "#imports";
import { useApi } from "~/composables/api";
import { Block } from "~/utils/blocks";
import { toPageBody } from "~/utils/content";
import { failure } from "~/utils/errors";
import { toPathQuery } from "~/utils/folders";
import { Outline, outline as toOutline } from "~/utils/outline";

/**
 * The editor of what is written on a page: the document as HTML, in and
 * out, with the site's own blocks among its nodes, so a page's cards and
 * its map are kept as they are through an edit, and an id on each heading
 * for the page's table of contents to link to.
 */
const useBodyEditor = createEditor<string, string>("content-body", {
  ...html,
  extensions: [Block, Outline],
});

/** What of a page its body is written from: what is written on it. */
type Written = Pick<ContentRecord, "body">;

/** The HTML an editor holds for a record's body: nothing for none. */
const written = (record: Written): string =>
  record.body === undefined ? "" : toHtml(record.body);

/**
 * What is written on a page, on its own, apart from the form of its
 * metadata: a page written in the admin, or one of the site's own,
 * About Us or the connect page, each patched at the `address` given, which
 * answers with the page as it then is. It reads as the page it is until
 * it is clicked, which turns the editor on over it; `editing` says so.
 * `save` writes the document as the tree the site renders, or nothing once
 * the editor is emptied, and `cancel` puts back what was last saved.
 * Either one ends the edit: the document settles and `view` moves on,
 * which the editor is keyed by, so a fresh one draws the body as a page
 * again. A save that fails reports through `error` and leaves the editor
 * open on what was written. `outline` is the page's table of contents as
 * it is written now.
 */
export const useContentBody = (record: Written, address: BodyAddress) => {
  const api = useApi();

  /* The endpoint the address names: a page of the site's, or the content's. */
  const write = (body: ContentArticle): Promise<unknown> =>
    "site" in address
      ? api.site[address.site].writeBody({ body })
      : api.content.write({ query: toPathQuery(address.content), body });
  const { $t } = useNuxtApp();

  const editor = useBodyEditor();
  let saved = written(record);
  editor.load(saved);

  const view = ref(0);
  const dirty = ref(false);
  const saving = ref(false);
  const error = ref<string | null>(null);
  const editing = computed(() => editor.mounted);
  const outline = computed(() => toOutline(editor.json));

  editor.on("updated", () => {
    dirty.value = true;
  });

  const close = () => {
    editor.load(saved);
    dirty.value = false;
    view.value += 1;
  };

  const cancel = () => {
    if (saving.value) return;
    error.value = null;
    close();
  };

  const save = async () => {
    if (saving.value) return;
    error.value = null;
    saving.value = true;
    try {
      const body = contentArticle.parse({
        body: editor.empty ? undefined : toPageBody(fromHtml(editor.document)),
      });
      const answer = await write(body);
      saved = written(contentArticle.parse(answer));
      close();
    } catch (caught) {
      error.value = failure(caught) ?? $t.admin.editor.failed();
    } finally {
      saving.value = false;
    }
  };

  return {
    editor,
    view,
    editing,
    outline,
    dirty,
    saving,
    error,
    save,
    cancel,
  };
};
