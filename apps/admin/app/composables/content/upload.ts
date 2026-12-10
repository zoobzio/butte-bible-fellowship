import type { ContentRecord } from "@bbf/schema/types";
import type { UseBrowser } from "#imports";

import { contentFile } from "@bbf/schema";
import { ref, useNuxtApp } from "#imports";
import { useApi } from "~/composables/api";
import { failure } from "~/utils/errors";
import { toPathQuery } from "~/utils/folders";

/**
 * The upload of files to the folder that is open, for the browser given:
 * each file picked is sent on its own, to that folder's path, one after
 * another, and kept there as a document under its own name. A file the
 * schema would refuse, one too large or with nothing in it, is not sent.
 * One that fails keeps none of the rest from being kept: each that was not
 * is named through `error`, with what went wrong, which the next upload
 * clears. The folder is listed afresh once all are done, and `uploading`
 * holds while they are under way.
 */
export const useContentUpload = (
  browser: ReturnType<UseBrowser<ContentRecord>>,
) => {
  const api = useApi();
  const { $t } = useNuxtApp();

  const uploading = ref(false);
  const error = ref<string | null>(null);

  const upload = async (files: readonly File[]) => {
    if (uploading.value || files.length === 0) return;
    error.value = null;
    uploading.value = true;
    /* The folder open as the files were picked, wherever the browser goes. */
    const query = toPathQuery([...browser.pathKeys]);
    const failed: string[] = [];
    try {
      for (const file of files) {
        try {
          const checked = contentFile.safeParse(file);
          if (!checked.success) throw checked.error;
          await api.content.upload({ query, body: { file } });
        } catch (caught) {
          failed.push(
            $t.admin.content.uploadFailed({
              name: file.name,
              reason: failure(caught) ?? $t.admin.editor.failed(),
            }),
          );
        }
      }
      await browser.fetch().catch(() => {});
    } finally {
      uploading.value = false;
    }
    if (failed.length > 0) error.value = failed.join(" ");
  };

  return { uploading, error, upload };
};
