import type { PageForm } from "@bbf/schema/types";
import type { Node, Service } from "@zoobzio/pages";

import { pageForm } from "@bbf/schema";
import { createForm, ref, useNuxtApp, useRequest, useRouter } from "#imports";
import { BACK } from "~/composables/site/routes";
import { failure } from "~/utils/errors";

/**
 * An optional field once cleared: the control writes an empty string, the
 * page wants nothing.
 */
const blank = (value: string | undefined): string | undefined =>
  value?.trim() === "" ? undefined : value;

/** A page as the parent field offers it: by its title, with its address. */
const toParent = (node: Node) => ({
  value: node.id,
  label: `${node.title} (${node.path})`,
});

/**
 * The form of a new page of the site: what it is known by, and the page
 * it is made under, picked from the tree as the pages service holds it,
 * the home page unless another is picked. The form's store is shared
 * under its id, so each opening starts blank.
 *
 * The page is made through the service, so the tree holds it at once: a
 * draft of the kind the site makes a page as, with nothing on it yet. Once
 * made it opens on its own page, where it is built and published. A save
 * that fails reports through `error`, which the next submit clears.
 */
export const usePageEditor = (pages: Service) => {
  const router = useRouter();
  const { $t } = useNuxtApp();

  const useForm = createForm<PageForm>("page", {
    fields: [
      {
        type: "text",
        key: "title",
        label: $t.admin.page.title(),
        required: true,
      },
      {
        type: "text",
        key: "slug",
        label: $t.admin.editor.slug(),
        hint: $t.admin.editor.slugHint(),
        required: true,
      },
      {
        type: "select",
        key: "parentId",
        label: $t.admin.pages.parent(),
        hint: $t.admin.pages.parentHint(),
        required: true,
        placeholder: "",
        options: pages.nodes.map(toParent),
      },
      {
        type: "textarea",
        key: "description",
        label: $t.admin.page.description(),
        rows: 3,
      },
    ],
    schema: pageForm,
    middleware: { description: blank },
    submit: async (form) => {
      const { description, ...page } = pageForm.parse(form.payload);
      const made = await pages.create({
        ...page,
        description: description ?? null,
      });
      await router.push(`${BACK}/${made.id}`);
    },
  });

  const form = useForm();
  const error = ref<string | null>(null);

  form.reset();
  if (pages.tree !== null) form.update({ parentId: pages.tree.id });

  form.on("submitted", () => {
    error.value = null;
  });
  form.on("rejected", () => {
    error.value = null;
  });
  form.on("failed", ({ cause }) => {
    error.value = failure(cause) ?? $t.admin.editor.failed();
  });

  return { form, error };
};

/**
 * Reads the tree for the form of a new page, whose parent is picked from
 * it. Every visit reads it again: the service's state outlives the page,
 * and the pages may have changed since.
 */
export const usePageTreeRequest = (pages: Service) =>
  useRequest(`pages:${pages.id}:tree`, async () => {
    await pages.load();
    return true;
  });
