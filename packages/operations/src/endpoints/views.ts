// The endpoints over the saved views of the admin's lists, in place of the
// preset's: the admin names its lists, holds a view's payload to the
// schema of its list, and asks a scope of whoever reads or saves one. Each
// saves through the provider of the preset, which reaches the views of the
// caller and no one else's.
import type { ViewSurface } from "@bbf/schema/types";
import type { ViewsProvider } from "@zoobzio/operations/types";

import {
  VIEW_BODIES,
  viewBody,
  viewList,
  viewPath,
  viewRecord,
  viewRecords,
} from "@bbf/schema";
import { ViewsContract } from "@zoobzio/operations/contracts";
import { BadRequestException, NotFoundException, apiary } from "open-apiary";
import { z } from "zod";

/** A saved view, as the preset answers with it. */
type View = Awaited<ReturnType<ViewsProvider["list"]>>[number];

/**
 * A saved view as the admin reads it: as the preset answers with it, and
 * the list it is of, which it was read by.
 */
const toRecord = (view: View, surface: ViewSurface) => ({ ...view, surface });

/** The views whoever is signed in has saved of one list. */
export const getViewsBySurface = apiary
  .GET("/views/{surface}", { path: viewList }, viewRecords)
  .withScopes("views:read")
  .handle(async (ctx, input) => {
    const { surface } = input.path;
    const views = await ctx.resolve(ViewsContract).list(surface);
    return views.map((view) => toRecord(view, surface));
  })
  .withTags("views")
  .withSpec({
    summary: "List the caller's views of a list",
    description:
      "The views the caller has saved of one of the admin's lists, in the order they were saved. A caller reads their own views and no one else's.",
  });

/**
 * A view, saved under the id its maker gave it: written when it is new,
 * and replaced, its name and its payload, when it is theirs already. The
 * payload is held to the schema of the list the view is of, whichever of
 * the lists that is.
 */
export const putViewsBySurfaceById = apiary
  .PUT(
    "/views/{surface}/{id}",
    { path: viewPath, body: viewBody(z.unknown()) },
    viewRecord,
  )
  .withScopes("views:write")
  .handle(async (ctx, input) => {
    const { surface } = input.path;
    const body = VIEW_BODIES[surface].safeParse(input.body);
    if (!body.success) {
      throw new BadRequestException(z.prettifyError(body.error));
    }
    const view = await ctx.resolve(ViewsContract).save(input.path, body.data);
    return toRecord(view, surface);
  })
  .withExceptions(BadRequestException)
  .withTags("views")
  .withSpec({
    summary: "Save a view of the caller's",
    description:
      "Saves a view under the id its maker gave it: it is written when the id is new, and its name and payload replaced when the view is the caller's already. The payload is checked against the list the view is of, and one that does not fit is a 400.",
  });

/** A view of whoever is signed in, removed. */
export const deleteViewsBySurfaceById = apiary
  .DELETE("/views/{surface}/{id}", { path: viewPath }, z.undefined())
  .withScopes("views:write")
  .handle(async (ctx, input) => {
    await ctx.resolve(ViewsContract).remove(input.path);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withTags("views")
  .withSpec({
    summary: "Delete a view of the caller's",
    description: "Removes one of the caller's own views.",
  });
