import { describe, expect, it, vi } from "vitest";

import { useRouter } from "#imports";
import { CONNECT_PAGE } from "#test/support/records";
import { useConnectEditor } from "~/composables/site/connect";

const { body: _, updatedAt: __, ...FILLED } = CONNECT_PAGE;

describe("useConnectEditor", () => {
  it("is the connect form, on the page's metadata: its header, then how to find and reach the church", () => {
    const editor = useConnectEditor(CONNECT_PAGE);
    expect(editor.form.id).toBe("connect");
    expect(
      editor.form.config.fields.map((field) => [field.key, field.type]),
    ).toEqual([
      ["title", "text"],
      ["description", "textarea"],
      ["address", "text"],
      ["phone", "text"],
      ["fax", "text"],
      ["email", "text"],
      ["hours", "textarea"],
    ]);
    expect(editor.form.payload).toEqual(FILLED);
  });

  it("names each field for the reader, says how the address and the hours are written, and needs a title and an address alone", () => {
    const { fields } = useConnectEditor(CONNECT_PAGE).form.config;
    expect(fields.map((field) => field.label)).toEqual([
      "Title",
      "Description",
      "Address",
      "Phone",
      "Fax",
      "Email",
      "Office hours",
    ]);
    expect(
      fields.filter((field) => field.hint).map((field) => field.key),
    ).toEqual(["address", "hours"]);
    expect(
      fields.filter((field) => field.required).map((field) => field.key),
    ).toEqual(["title", "address"]);
  });

  it("replaces the page's metadata, and stays on what was kept", async () => {
    const changed = { ...CONNECT_PAGE, phone: "530-555-0100" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("phone", " 530-555-0100 ");
    expect(editor.dirty.value).toBe(true);
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {
      method: "PUT",
      body: { ...FILLED, phone: "530-555-0100" },
    });
    expect(editor.form.payload.phone).toBe("530-555-0100");
    expect(editor.dirty.value).toBe(false);
  });

  it("writes nothing of a line once it is cleared, and keeps the lines of the hours", async () => {
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("fax", "  ");
    editor.form.set("email", "");
    expect(editor.form.payload.fax).toBeUndefined();
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {
      method: "PUT",
      body: { ...FILLED, fax: undefined, email: undefined },
    });
    expect(FILLED.hours.split("\n")).toHaveLength(2);
  });

  it("keeps the form open on a title or an address left blank", async () => {
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("address", " ");
    await editor.save();
    expect(fetch).not.toHaveBeenCalled();
    expect(editor.form.field("address").error).toBeDefined();
    expect(editor.error.value).toBeNull();
  });

  it("puts back what was last saved", () => {
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("title", "Find Us");
    editor.reset();
    expect(editor.form.payload).toEqual(FILLED);
    expect(editor.dirty.value).toBe(false);
  });

  it("starts over from the record, whatever the last visit left", () => {
    useConnectEditor(CONNECT_PAGE).form.set("title", "Something Else");
    expect(useConnectEditor(CONNECT_PAGE).form.payload.title).toBe("Connect");
  });

  it("trims what is typed, and stays on the page it saved", async () => {
    const changed = { ...CONNECT_PAGE, title: "Who We Are" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("title", " Who We Are ");
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {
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
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("description", "  ");
    expect(editor.form.payload.description).toBeUndefined();
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {
      method: "PUT",
      body: { ...FILLED, description: undefined },
    });
  });

  it("keeps the form open on a title left blank", async () => {
    const fetch = vi.fn(async () => CONNECT_PAGE);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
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
    const editor = useConnectEditor(CONNECT_PAGE);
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
    const editor = useConnectEditor(CONNECT_PAGE);
    await editor.save();
    expect(editor.error.value).toBe("Something went wrong.");
  });

  it("is clean on the record as it was saved, and dirty from the first change", () => {
    const editor = useConnectEditor(CONNECT_PAGE);
    expect(editor.dirty.value).toBe(false);
    expect(editor.saving.value).toBe(false);
    editor.form.set("title", "Who We Are");
    expect(editor.dirty.value).toBe(true);
  });

  it("saves for the bar that saves the whole page, and is clean again", async () => {
    const changed = { ...CONNECT_PAGE, title: "Who We Are" };
    const fetch = vi.fn(async () => changed);
    vi.stubGlobal("$fetch", fetch);
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("title", "Who We Are");
    await editor.save();
    expect(fetch).toHaveBeenCalledWith("/api/site/connect", {
      method: "PUT",
      body: expect.objectContaining({ title: "Who We Are" }),
    });
    expect(editor.dirty.value).toBe(false);
    expect(editor.error.value).toBeNull();
  });

  it("puts the fields back as they were last saved on a reset, with what was wrong", async () => {
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("title", " ");
    await editor.save();
    expect(editor.form.valid).toBe(false);
    expect(editor.dirty.value).toBe(true);
    editor.reset();
    expect(editor.form.payload.title).toBe("Connect");
    expect(editor.form.errors).toEqual({});
    expect(editor.dirty.value).toBe(false);

    const changed = { ...CONNECT_PAGE, title: "Who We Are" };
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
    const editor = useConnectEditor(CONNECT_PAGE);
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
    const editor = useConnectEditor(CONNECT_PAGE);
    editor.form.set("title", "Who We Are");
    const saving = editor.save();
    expect(editor.saving.value).toBe(true);
    editor.reset();
    expect(editor.form.payload.title).toBe("Who We Are");
    answer({ ...CONNECT_PAGE, title: "Who We Are" });
    await saving;
    expect(editor.saving.value).toBe(false);
  });
});
