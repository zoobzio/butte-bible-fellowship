import type { ContentRecord } from "@bbf/schema/types";

import { ARTICLE_MIME } from "@bbf/schema";
import { ref, useNuxtApp, useRouter } from "#imports";
import { useApi } from "~/composables/api";
import { browse } from "~/constants/content";
import { failure } from "~/utils/errors";
import { toPathQuery } from "~/utils/folders";

/**
 * The deletion of a document, from its page's menu: asked by title first,
 * and back to the folder it was filed in, at `folder`, once done. What fails reports through
 * `error`, which the next try clears.
 */
export const useContentRemoval = (
  record: ContentRecord,
  folder: readonly string[],
) => {
  const api = useApi();
  const router = useRouter();
  const { $t } = useNuxtApp();

  const removing = ref(false);
  const error = ref<string | null>(null);

  const destroy = async () => {
    if (removing.value) return;
    if (
      !globalThis.confirm(
        $t.admin.editor.confirm({
          name: record.mime === ARTICLE_MIME ? record.title : record.slug,
        }),
      )
    ) {
      return;
    }
    error.value = null;
    removing.value = true;
    try {
      await api.content.remove({
        query: toPathQuery([...folder, record.slug]),
      });
      await router.push(browse(folder));
    } catch (caught) {
      error.value = failure(caught) ?? $t.admin.editor.failed();
    } finally {
      removing.value = false;
    }
  };

  return { removing, error, destroy };
};
