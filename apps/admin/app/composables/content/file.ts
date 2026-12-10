import type { ContentRecord } from "@bbf/schema/types";
import type { Ref } from "#imports";

import { computed, onBeforeUnmount, ref, useNuxtApp } from "#imports";
import { TIME_ZONE } from "#layers/bbf/shared/constants/time";
import { toFileShown, toFileSize } from "~/utils/files";

/** How long the copy button says the link was copied, in milliseconds. */
const SAID = 2000;

/**
 * What a file's page shows of the file, for the record given, as it was
 * last saved: `shown`, how the browser shows one of its kind in place, or
 * null where it has no way to; `size`, how much it holds, as the content's
 * browser reads a size; and `updated`, when it was uploaded, in the
 * church's time zone. `copy` copies the address the file is kept at, to
 * link to it from elsewhere, and `copied` holds for a moment after. Where
 * the browser keeps no clipboard for the page, nothing is copied and
 * nothing said: the link beside the button is still there to copy by hand.
 */
export const useContentFile = (record: Ref<ContentRecord>) => {
  const { $prosary } = useNuxtApp();

  const shown = computed(() => toFileShown(record.value.mime));

  const size = computed(() => {
    const { value, unit } = toFileSize(record.value.size);
    return $prosary.number(value, {
      style: "unit",
      unit,
      unitDisplay: "short",
      maximumFractionDigits: 1,
    });
  });

  const updated = computed(() =>
    $prosary.date(new Date(record.value.updatedAt), {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: TIME_ZONE,
    }),
  );

  const copied = ref(false);
  let said: ReturnType<typeof setTimeout> | undefined;

  const copy = async () => {
    const url = record.value.url;
    if (url === undefined) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    copied.value = true;
    clearTimeout(said);
    said = setTimeout(() => {
      copied.value = false;
    }, SAID);
  };

  onBeforeUnmount(() => clearTimeout(said));

  return { shown, size, updated, copied, copy };
};
