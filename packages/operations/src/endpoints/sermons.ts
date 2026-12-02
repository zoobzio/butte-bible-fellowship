// The endpoints over the sermons, as the admin keeps them.
import {
  sermonBatch,
  sermonBatchQuery,
  sermonDetail,
  sermonId,
  sermonSync,
} from "@bbf/schema";
import { BadGatewayException, apiary } from "open-apiary";

import { SermonsContract } from "../contracts/admin";
import { SermonNotFound } from "../exceptions/records";

/**
 * A batch of the sermons the search finds, the latest preached first.
 * Asked with the mark the sermons were last read at, and nothing added,
 * changed or removed since, the answer is null: what the asker holds still
 * stands.
 */
export const getSermons = apiary
  .GET("/sermons", { query: sermonBatchQuery }, sermonBatch.nullable())
  .handle((ctx, input) => ctx.resolve(SermonsContract).batch(input.query))
  .withScopes("sermons:read")
  .withTags("sermons")
  .withSpec({ summary: "List sermons" });

export const getSermonsById = apiary
  .GET("/sermons/{id}", { path: sermonId }, sermonDetail)
  .handle((ctx, input) => ctx.resolve(SermonsContract).fetch(input.path.id))
  .withExceptions(SermonNotFound)
  .withScopes("sermons:read")
  .withTags("sermons")
  .withSpec({ summary: "Get a sermon" });

/**
 * The sermons, synced with the church's YouTube channel: one added for
 * each recording its feed lists that the sermons do not hold.
 */
export const postSermonsSync = apiary
  .POST("/sermons/sync", {}, sermonSync)
  .handle((ctx) => ctx.resolve(SermonsContract).sync())
  .withStatus(200)
  .withExceptions(BadGatewayException)
  .withScopes("sermons:write")
  .withTags("sermons")
  .withSpec({ summary: "Sync the sermons with the YouTube channel" });
