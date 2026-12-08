// The endpoints over the site's own pages, each one row: About Us and
// the connect page, read and changed, and neither added nor removed.
import {
  aboutArticle,
  aboutBody,
  aboutRecord,
  connectArticle,
  connectBody,
  connectRecord,
} from "@bbf/schema";
import { NotFoundException, apiary } from "open-apiary";

import { AboutContract, ConnectContract } from "../contracts/admin";

/** About Us, as the admin reads it. */
export const getSiteAbout = apiary
  .GET("/site/about", {}, aboutRecord)
  .handle((ctx) => ctx.resolve(AboutContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("site:read")
  .withTags("site")
  .withSpec({
    summary: "Get About Us",
    description:
      "About Us as the admin reads it: its title, its description and what is written on it.",
  });

/** About Us's metadata, replaced. */
export const putSiteAbout = apiary
  .PUT("/site/about", { body: aboutBody }, aboutRecord)
  .handle((ctx, input) => ctx.resolve(AboutContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({
    summary: "Write About Us's metadata",
    description:
      "Replaces the title and the description of About Us. What is written on the page is left as it is.",
  });

/** What is written on About Us, on its own. */
export const patchSiteAboutBody = apiary
  .PATCH("/site/about/body", { body: aboutArticle }, aboutRecord)
  .handle((ctx, input) => ctx.resolve(AboutContract).setBody(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({
    summary: "Write what is written on About Us",
    description:
      "Replaces what is written on About Us, and nothing else of it.",
  });

/** The connect page, as the admin reads it. */
export const getSiteConnect = apiary
  .GET("/site/connect", {}, connectRecord)
  .handle((ctx) => ctx.resolve(ConnectContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("site:read")
  .withTags("site")
  .withSpec({
    summary: "Get the connect page",
    description:
      "The connect page as the admin reads it: its title and description, how to find and reach the church, and what is written on it.",
  });

/** The connect page's metadata, replaced. */
export const putSiteConnect = apiary
  .PUT("/site/connect", { body: connectBody }, connectRecord)
  .handle((ctx, input) => ctx.resolve(ConnectContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({
    summary: "Write the connect page's metadata",
    description:
      "Replaces the connect page's title and description, and how to find and reach the church. What is written on the page is left as it is.",
  });

/** What is written on the connect page, on its own. */
export const patchSiteConnectBody = apiary
  .PATCH("/site/connect/body", { body: connectArticle }, connectRecord)
  .handle((ctx, input) => ctx.resolve(ConnectContract).setBody(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({
    summary: "Write what is written on the connect page",
    description:
      "Replaces what is written on the connect page, and nothing else of it.",
  });
