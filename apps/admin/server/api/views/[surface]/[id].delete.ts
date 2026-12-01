import { viewPath } from "@bbf/schema";
import {
  createError,
  defineEventHandler,
  getValidatedRouterParams,
  setResponseStatus,
} from "h3";

import { useAuthentication } from "~~/server/composables/auth";
import { useViews } from "~~/server/composables/views";

/** A view of whoever is signed in, removed. */
export default defineEventHandler(async (event) => {
  const path = await getValidatedRouterParams(event, viewPath.parse);
  const user = await useAuthentication().account(event);
  if (!(await useViews().remove(user, path))) {
    throw createError({ statusCode: 404, message: "View not found" });
  }
  setResponseStatus(event, 204);
  return null;
});
