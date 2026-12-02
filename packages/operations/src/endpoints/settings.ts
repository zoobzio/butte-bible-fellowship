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
  .withSpec({
    summary: "Get how the site looks",
    description:
      "How the site looks over what its theme says, as the admin reads it: the color each ramp of the palette is set to, and the modifiers a visitor starts with.",
  });

/** How the site looks over what its theme says, replaced. */
export const putSettingsAppearance = apiary
  .PUT("/settings/appearance", { body: appearanceBody }, appearanceRecord)
  .handle((ctx, input) => ctx.resolve(AppearanceContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("settings:write")
  .withTags("settings")
  .withSpec({
    summary: "Set how the site looks",
    description:
      "Replaces how the site looks. A ramp or a modifier left out of the body goes back to what the theme says.",
  });
