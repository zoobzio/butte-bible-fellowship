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
  .withSpec({
    summary: "List sermons",
    description:
      "A batch of the sermons the query finds, the latest preached first. Send the `cursor` of one batch to ask for the batch after it. Send the `since` of the last answer to ask whether it still stands: when nothing was added, changed or removed since, the answer is `null`.",
  });

export const getSermonsById = apiary
  .GET("/sermons/{id}", { path: sermonId }, sermonDetail)
  .handle((ctx, input) => ctx.resolve(SermonsContract).fetch(input.path.id))
  .withExceptions(SermonNotFound)
  .withScopes("sermons:read")
  .withTags("sermons")
  .withSpec({
    summary: "Get a sermon",
    description:
      "One sermon, with everything the admin keeps of it, what is written about it included.",
  });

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
  .withSpec({
    summary: "Sync the sermons with the YouTube channel",
    description:
      "Reads the feed of the church's YouTube channel and adds a sermon for each recording the sermons do not hold yet. A sermon already held is left as it is. The answer counts the recordings found and the sermons added. When YouTube cannot be read, the answer is a 502.",
  });
