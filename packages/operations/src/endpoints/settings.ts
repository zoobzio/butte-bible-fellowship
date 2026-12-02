// The endpoints over the site's settings: how it looks.
import { appearanceBody, appearanceRecord } from "@bbf/schema";
import { NotFoundException, apiary } from "open-apiary";

import { AppearanceContract } from "../contracts/admin";

/** How the site looks over what its theme says, as the admin reads it. */
export const getSettingsAppearance = apiary
  .GET("/settings/appearance", {}, appearanceRecord)
  .handle((ctx) => ctx.resolve(AppearanceContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("settings:read")
  .withTags("settings")
  .withSpec({ summary: "Get how the site looks" });

/** How the site looks over what its theme says, replaced. */
export const putSettingsAppearance = apiary
  .PUT("/settings/appearance", { body: appearanceBody }, appearanceRecord)
  .handle((ctx, input) => ctx.resolve(AppearanceContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("settings:write")
  .withTags("settings")
  .withSpec({ summary: "Set how the site looks" });
