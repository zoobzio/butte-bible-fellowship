// The endpoints over the site's own pages, each one row: the home page,
// About Us and the connect page, read and changed, and neither added nor
// removed.
import {
  aboutArticle,
  aboutBody,
  aboutRecord,
  connectArticle,
  connectBody,
  connectRecord,
  homeArticle,
  homeBody,
  homeImage,
  homeRecord,
} from "@bbf/schema";
import { NotFoundException, apiary } from "open-apiary";

import {
  AboutContract,
  ConnectContract,
  HomeContract,
} from "../contracts/admin";
import { UPLOAD, upload } from "../utils/uploads";

/** The home page, as the admin reads it. */
export const getSiteHome = apiary
  .GET("/site/home", {}, homeRecord)
  .handle((ctx) => ctx.resolve(HomeContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("site:read")
  .withTags("site")
  .withSpec({ summary: "Get the home page" });

/** The home page's metadata, replaced. */
export const putSiteHome = apiary
  .PUT("/site/home", { body: homeBody }, homeRecord)
  .handle((ctx, input) => ctx.resolve(HomeContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write the home page's metadata" });

/** What is written on the home page, on its own. */
export const patchSiteHomeBody = apiary
  .PATCH("/site/home/body", { body: homeArticle }, homeRecord)
  .handle((ctx, input) => ctx.resolve(HomeContract).setBody(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write what is written on the home page" });

/**
 * The picture of the home page's hero, uploaded: a form with the image as
 * its `file`. The image is kept in the store and the page pointed at it,
 * and the record is the answer.
 */
export const patchSiteHomeImage = apiary
  .PATCH("/site/home/image", { body: upload(homeImage) }, homeRecord)
  .handle((ctx, input) => ctx.resolve(HomeContract).setImage(input.body.file))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site", UPLOAD)
  .withSpec({ summary: "Upload the picture of the home page's hero" });

/**
 * The picture of the home page's hero, removed: the record without one is
 * the answer, and the site shows its own in its place.
 */
export const deleteSiteHomeImage = apiary
  .DELETE("/site/home/image", {}, homeRecord)
  .handle((ctx) => ctx.resolve(HomeContract).clearImage())
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Remove the picture of the home page's hero" });

/** About Us, as the admin reads it. */
export const getSiteAbout = apiary
  .GET("/site/about", {}, aboutRecord)
  .handle((ctx) => ctx.resolve(AboutContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("site:read")
  .withTags("site")
  .withSpec({ summary: "Get About Us" });

/** About Us's metadata, replaced. */
export const putSiteAbout = apiary
  .PUT("/site/about", { body: aboutBody }, aboutRecord)
  .handle((ctx, input) => ctx.resolve(AboutContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write About Us's metadata" });

/** What is written on About Us, on its own. */
export const patchSiteAboutBody = apiary
  .PATCH("/site/about/body", { body: aboutArticle }, aboutRecord)
  .handle((ctx, input) => ctx.resolve(AboutContract).setBody(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write what is written on About Us" });

/** The connect page, as the admin reads it. */
export const getSiteConnect = apiary
  .GET("/site/connect", {}, connectRecord)
  .handle((ctx) => ctx.resolve(ConnectContract).fetch())
  .withExceptions(NotFoundException)
  .withScopes("site:read")
  .withTags("site")
  .withSpec({ summary: "Get the connect page" });

/** The connect page's metadata, replaced. */
export const putSiteConnect = apiary
  .PUT("/site/connect", { body: connectBody }, connectRecord)
  .handle((ctx, input) => ctx.resolve(ConnectContract).update(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write the connect page's metadata" });

/** What is written on the connect page, on its own. */
export const patchSiteConnectBody = apiary
  .PATCH("/site/connect/body", { body: connectArticle }, connectRecord)
  .handle((ctx, input) => ctx.resolve(ConnectContract).setBody(input.body))
  .withExceptions(NotFoundException)
  .withScopes("site:write")
  .withTags("site")
  .withSpec({ summary: "Write what is written on the connect page" });
