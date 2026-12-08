import { describe, expect, it, vi } from "vitest";

import { useRouter } from "#imports";
import { ABOUT_PAGE } from "#test/support/records";
import { useAboutEditor } from "~/composables/site/about";

const FILLED = { title: "About Us", description: "A clean canvas." };

describe("useAboutEditor", () => {
  it("is the about form, on the page's metadata: its title and its description, and nothing more", () => {
    const editor = useAboutEditor(ABOUT_PAGE);
    expect(editor.form.id).toBe("about");
    expect(
      editor.form.config.fields.map((field) => [field.key, field.type]),
    ).toEqual([
      ["title", "text"],
      ["description", "textarea"],
    ]);
    expect(editor.form.payload).toEqual(FILLED);
  });

  it("names each field for the reader, and needs a title alone", () => {
    const { fields } = useAboutEditor(ABOUT_PAGE).form.config;
    expect(fields.map((field) => field.label)).toEqual([
      "Title",
      "Description",
    ]);
    expect(
      fields.filter((field) => field.required).map((field) => field.key),
    ).toEqual(["title"]);
  });

  it("is one column: no field is given a span or a hint, and what is written on the page is not one", () => {
    const { fields } = useAboutEditor(ABOUT_PAGE).form.config;
    expect(fields.every((field) => field.colspan === undefined)).toBe(true);
    expect(fields.every((field) => field.hint === undefined)).toBe(true);
    const { payload } = useAboutEditor(ABOUT_PAGE).form;
    for (const key of ["body", "slug", "id", "updatedAt"]) {
      expect(payload).not.toHaveProperty(key);
    }
  });

  it("starts over from the record, whatever the last visit left", () => {
    useAboutEditor(ABOUT_PAGE).form.set("title", "Something Else");
    expect(useAboutEditor(ABOUT_PAGE).form.payload.title).toBe("About Us");
  });

  it("replaces the page's metadata, and stays on what was kept", async () => {
    const changed = { ...ABOUT_PAGE, title: "Who We Are" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", " Who We Are ");
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/about", {
      method: "PUT",
      body: { ...FILLED, title: "Who We Are" },
    });
    expect(useRouter().push).not.toHaveBeenCalled();
    expect(editor.form.submitted).toBe(true);
    expect(editor.form.payload).toEqual({ ...FILLED, title: "Who We Are" });
    expect(editor.dirty.value).toBe(false);
    expect(editor.error.value).toBeNull();
  });

  it("writes no description once it is cleared", async () => {
    const fetch = vi.fn(async () => ABOUT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("description", "  ");
    expect(editor.form.payload.description).toBeUndefined();
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/about", {
      method: "PUT",
      body: { title: "About Us", description: undefined },
    });
  });

  it("keeps the form open on a title left blank", async () => {
    const fetch = vi.fn(async () => ABOUT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", " ");
    await editor.save();
    expect(fetch).not.toHaveBeenCalled();
    expect(editor.form.field("title").error).toBeDefined();
    expect(editor.error.value).toBeNull();
  });

  it("says what went wrong when the save fails, and stays, until the next try", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    const editor = useAboutEditor(ABOUT_PAGE);
    await expect(editor.form.submit()).rejects.toThrow("The server is away.");
    expect(editor.error.value).toBe("The server is away.");
    expect(editor.form.submitting).toBe(false);
    expect(editor.form.submitted).toBe(false);

    editor.form.set("title", " ");
    await editor.form.submit();
    expect(editor.error.value).toBeNull();
  });

  it("says something went wrong when the failure says nothing itself", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw { status: 500 };
      }),
    );
    const editor = useAboutEditor(ABOUT_PAGE);
    await editor.save();
    expect(editor.error.value).toBe("Something went wrong.");
  });

  it("is clean on the record as it was saved, and dirty from the first change", () => {
    const editor = useAboutEditor(ABOUT_PAGE);
    expect(editor.dirty.value).toBe(false);
    expect(editor.saving.value).toBe(false);
    editor.form.set("title", "Who We Are");
    expect(editor.dirty.value).toBe(true);
  });

  it("saves for the bar that saves the whole page, and is clean again", async () => {
    const changed = { ...ABOUT_PAGE, title: "Who We Are" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", "Who We Are");
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/about", {
      method: "PUT",
      body: expect.objectContaining({ title: "Who We Are" }),
    });
    expect(editor.dirty.value).toBe(false);
    expect(editor.error.value).toBeNull();
  });

  it("puts the fields back as they were last saved on a reset, with what was wrong", async () => {
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", " ");
    await editor.save();
    expect(editor.form.valid).toBe(false);
    expect(editor.dirty.value).toBe(true);
    editor.reset();
    expect(editor.form.payload.title).toBe("About Us");
    expect(editor.form.errors).toEqual({});
    expect(editor.dirty.value).toBe(false);

    const changed = { ...ABOUT_PAGE, title: "Who We Are" };
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => changed),
    );
    editor.form.set("title", "Who We Are");
    await editor.save();
    editor.form.set("title", "Another Slip");
    editor.reset();
    expect(editor.form.payload.title).toBe("Who We Are");
  });

  it("saves without throwing: what fails reports through the error, which a reset clears", async () => {
    vi.stubGlobal(
      "$fetch",
      vi.fn(async () => {
        throw new Error("The server is away.");
      }),
    );
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", "Who We Are");
    await editor.save();
    expect(editor.error.value).toBe("The server is away.");
    expect(editor.dirty.value).toBe(true);
    editor.reset();
    expect(editor.error.value).toBeNull();
  });

  it("is not reset under a save", async () => {
    let answer = (_: unknown) => {};
    vi.stubGlobal(
      "$fetch",
      vi.fn(() => new Promise<unknown>((resolve) => (answer = resolve))),
    );
    const editor = useAboutEditor(ABOUT_PAGE);
    editor.form.set("title", "Who We Are");
    const saving = editor.save();
    expect(editor.saving.value).toBe(true);
    editor.reset();
    expect(editor.form.payload.title).toBe("Who We Are");
    answer({ ...ABOUT_PAGE, title: "Who We Are" });
    await saving;
    expect(editor.saving.value).toBe(false);
  });
});
